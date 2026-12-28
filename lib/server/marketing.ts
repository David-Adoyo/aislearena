import "server-only";
import type { PoolClient } from "pg";
import { asService, dbConfigured, many, one } from "./db";
import { sendNotification } from "./notify";
import { appUrl } from "./payments";
import { eventPath } from "@/lib/urls";

/**
 * Email automations (docs/marketing-automation.md, step 1), run once a day by the cron sweep.
 *
 * Marketing emails (welcome series, win-back) go only to people on the consent list
 * (marketing_contacts with no unsubscribe date). Each carries a one-click unsubscribe link and
 * List-Unsubscribe headers.
 *
 * Service emails (an unfinished checkout, thanks after an event, business onboarding, an
 * unanswered enquiry) are about something the person started, and follow their notification
 * settings. Every email is recorded in reminders_sent before it is sent, so a rerun never sends
 * it twice. Sample (demo) records and reserved test addresses never receive anything.
 *
 * Until migration 0027 is applied, everything here is a no-op.
 */

const deliverable = (email: string | null | undefined) => !!email && /@[^@]+\.[a-z]{2,}$/i.test(email) && !/\.(test|example|invalid|localhost)$/i.test(email);
const when = (iso: string, tz: string) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).format(new Date(iso));
const shortDate = (iso: string, tz: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: tz }).format(new Date(iso));
const first = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] || "there";

let ready = false;
let checkedAt = 0;
export async function automationsReady(c: PoolClient): Promise<boolean> {
  if (ready || Date.now() - checkedAt < 60_000) return ready;
  const r = await c.query<{ ok: boolean }>("select to_regclass('public.marketing_contacts') is not null and exists (select 1 from public.notification_templates where key = 'welcome_1.email') as ok");
  ready = Boolean(r.rows[0]?.ok);
  checkedAt = Date.now();
  return ready;
}

/** Whether the consent list exists yet (migration 0027). */
export async function listReady() {
  return dbConfigured ? asService((c) => automationsReady(c)) : false;
}

export const unsubscribeUrl = (token: string) => `${appUrl()}/unsubscribe?t=${token}`;
const oneClickUrl = (token: string) => `${appUrl()}/api/unsubscribe?t=${token}`;
const listHeaders = (token: string) => ({ "List-Unsubscribe": `<${oneClickUrl(token)}>, <mailto:support@aislearena.co.ke?subject=unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" });

async function claim(c: PoolClient, kind: string, ref: string, to: string) {
  const r = await c.query("insert into public.reminders_sent (kind, ref_id, recipient) values ($1, $2, $3) on conflict do nothing", [kind, ref, to]);
  return (r.rowCount ?? 0) > 0;
}

type Source = "newsletter" | "checkout" | "account";

/**
 * Adds someone to the consent list, or re-subscribes them if they had left. Records the consent.
 * Returns the contact's token when they are newly (re)subscribed, so the caller can send the
 * first welcome email straight away; null if they were already subscribed or the list isn't ready.
 */
export async function subscribe(p: { email: string; userId?: string | null; source: Source; isDemo?: boolean; recordConsent?: boolean }): Promise<string | null> {
  if (!dbConfigured) return null;
  return asService(async (c) => {
    if (!(await automationsReady(c))) return null;
    const email = p.email.trim().toLowerCase();
    // "fresh" = not on the list before, or had left it: compared against the row as it was before this upsert.
    const r = await one<{ token: string; fresh: boolean }>(c, `
      with prev as (select unsubscribed_at from public.marketing_contacts where email = $1),
      up as (
        insert into public.marketing_contacts (email, user_id, source, is_demo) values ($1, $2, $3, $4)
        on conflict (email) do update set
          user_id = coalesce(public.marketing_contacts.user_id, excluded.user_id),
          subscribed_at = case when public.marketing_contacts.unsubscribed_at is not null then now() else public.marketing_contacts.subscribed_at end,
          source = case when public.marketing_contacts.unsubscribed_at is not null then excluded.source else public.marketing_contacts.source end,
          unsubscribed_at = null, updated_at = now()
        returning token::text)
      select up.token, (not exists (select 1 from prev) or exists (select 1 from prev where unsubscribed_at is not null)) as fresh from up`, [email, p.userId ?? null, p.source, p.isDemo ?? false]);
    // Account settings record their own consent change (savePrefs); everything else records it here.
    if (p.recordConsent !== false) await c.query("insert into public.consents (user_id, email, purpose, granted, source) values ($1, $2, 'marketing_email', true, $3)", [p.userId ?? null, email, p.source]);
    if (p.userId) await c.query("insert into public.notification_preferences (user_id, marketing_email) values ($1, true) on conflict (user_id) do update set marketing_email = true, updated_at = now()", [p.userId]);
    return r?.fresh ? r.token : null;
  });
}

/** Sends welcome email 1 to a freshly subscribed contact (once), outside the daily run. */
export async function sendWelcome(email: string, token: string) {
  if (!deliverable(email)) return;
  const go = await asService((c) => claim(c, "welcome_1", token, email.toLowerCase()));
  if (!go) return;
  await sendNotification({ to: email, templateKey: "welcome_1.email", vars: { url: appUrl(), unsubscribe: unsubscribeUrl(token) }, headers: listHeaders(token) });
}

/** One-click unsubscribe by token. Returns the email it applied to, or null for an unknown token. */
export async function unsubscribeByToken(token: string): Promise<string | null> {
  if (!dbConfigured || !/^[0-9a-f-]{36}$/i.test(token)) return null;
  return asService(async (c) => {
    if (!(await automationsReady(c))) return null;
    const r = await one<{ email: string; user_id: string | null }>(c, "update public.marketing_contacts set unsubscribed_at = now(), updated_at = now() where token = $1 and unsubscribed_at is null returning email, user_id", [token]);
    if (!r) return (await one<{ email: string }>(c, "select email from public.marketing_contacts where token = $1", [token]))?.email ?? null; // already left: nothing to record
    await c.query("insert into public.consents (user_id, email, purpose, granted, source) values ($1, $2, 'marketing_email', false, 'unsubscribe_link')", [r.user_id, r.email]);
    if (r.user_id) await c.query("update public.notification_preferences set marketing_email = false, updated_at = now() where user_id = $1", [r.user_id]);
    return r.email;
  });
}

/** Keeps the consent list in step with the "news and offers" switch in account settings. */
export async function syncAccountConsent(uid: string, on: boolean) {
  if (!dbConfigured) return;
  const prof = await asService((c) => one<{ email: string | null; is_demo: boolean }>(c, "select email, is_demo from public.profiles where id = $1", [uid]));
  if (!prof?.email) return;
  if (on) {
    const token = await subscribe({ email: prof.email, userId: uid, source: "account", isDemo: prof.is_demo, recordConsent: false });
    if (token && !prof.is_demo) await sendWelcome(prof.email, token);
  } else {
    await asService(async (c) => {
      if (!(await automationsReady(c))) return;
      await c.query("update public.marketing_contacts set unsubscribed_at = coalesce(unsubscribed_at, now()), updated_at = now() where email = $1 or user_id = $2", [prof.email, uid]);
    });
  }
}

/** Up to three real upcoming events, as plain lines for an email. */
async function upcomingLines(c: PoolClient, base: string) {
  const rows = await many<{ title: string; slug: string; city: string; starts_at: string; timezone: string; venue_name: string }>(c, `
    select title, slug, city, starts_at, timezone, venue_name from public.public_events
     where status = 'published' and not is_demo and starts_at > now() order by starts_at limit 3`);
  return rows.length ? `Coming up:\n${rows.map((e) => `• ${e.title}: ${shortDate(e.starts_at, e.timezone)}, ${e.venue_name}. ${base}${eventPath(e)}`).join("\n")}` : "";
}

type Result = Record<"welcome" | "winback" | "checkoutAbandoned" | "eventFollowup" | "organiserOnboarding" | "vendorOnboarding" | "enquiryNudge" | "skipped", number>;

export async function runAutomations(now = new Date()): Promise<Result | { skipped: "migration 0027 not applied" }> {
  const out: Result = { welcome: 0, winback: 0, checkoutAbandoned: 0, eventFollowup: 0, organiserOnboarding: 0, vendorOnboarding: 0, enquiryNudge: 0, skipped: 0 };
  if (!dbConfigured) return out;
  if (!(await asService((c) => automationsReady(c)))) return { skipped: "migration 0027 not applied" };
  const base = appUrl();
  const at = now.toISOString();

  // 1. Welcome series: email 2 two days after subscribing, email 3 after six (email 1 is sent on sign-up;
  //    if that failed, the daily run sends it). Windows stop old contacts getting the series late.
  const contacts = await asService((c) => many<{ email: string; token: string; days: number }>(c, `
    select email, token::text, extract(epoch from ($1::timestamptz - subscribed_at)) / 86400 as days
      from public.marketing_contacts
     where unsubscribed_at is null and not is_demo and subscribed_at > $1::timestamptz - interval '30 days'`, [at]));
  const events = await asService((c) => upcomingLines(c, base));
  for (const k of contacts) {
    if (!deliverable(k.email)) continue;
    const step = k.days >= 6 && k.days < 30 ? 3 : k.days >= 2 && k.days < 6 ? 2 : k.days < 2 ? 1 : 0;
    if (!step) continue;
    if (!(await asService((c) => claim(c, `welcome_${step}`, k.token, k.email)))) continue;
    const url = step === 1 ? base : step === 2 ? `${base}/plan` : `${base}/events`;
    await sendNotification({ to: k.email, templateKey: `welcome_${step}.email`, vars: { url, unsubscribe: unsubscribeUrl(k.token), events: events || "New events are added every week." }, headers: listHeaders(k.token) });
    out.welcome++;
  }

  // 2. Win-back: subscribed for 90+ days with no order, enquiry or booking in the last 90 days. Once.
  const quiet = await asService((c) => many<{ email: string; token: string }>(c, `
    select k.email, k.token::text from public.marketing_contacts k
     where k.unsubscribed_at is null and not k.is_demo and k.subscribed_at < $1::timestamptz - interval '90 days'
       and not exists (select 1 from public.ticket_orders o where (o.buyer_email = k.email or o.buyer_id = k.user_id) and o.created_at > $1::timestamptz - interval '90 days')
       and not exists (select 1 from public.enquiries q where q.customer_id = k.user_id and q.created_at > $1::timestamptz - interval '90 days')
       and not exists (select 1 from public.bookings b where b.customer_id = k.user_id and b.created_at > $1::timestamptz - interval '90 days')
     limit 500`, [at]));
  for (const k of quiet) {
    if (!deliverable(k.email) || !events) { out.skipped++; continue; } // only worth sending when there is something on
    if (!(await asService((c) => claim(c, "winback", k.token, k.email)))) continue;
    await sendNotification({ to: k.email, templateKey: "winback.email", vars: { url: `${base}/events`, unsubscribe: unsubscribeUrl(k.token), events }, headers: listHeaders(k.token) });
    out.winback++;
  }

  // 3. Unfinished checkout: an order that expired unpaid 1–48 hours ago, for an event still on sale,
  //    where the buyer hasn't since bought. One email per buyer per event.
  const lapsed = await asService((c) => many<{ event_id: string; email: string; buyer_id: string | null; name: string; title: string; slug: string; city: string; starts_at: string; timezone: string; venue_name: string; pref_email: boolean | null; payment_reminders: boolean | null }>(c, `
    select distinct on (o.event_id, lower(o.buyer_email)) o.event_id, lower(o.buyer_email) as email, o.buyer_id, o.buyer_name as name,
           e.title, e.slug, e.city, e.starts_at, e.timezone, e.venue_name, p.email as pref_email, p.payment_reminders
      from public.ticket_orders o
      join public.public_events e on e.id = o.event_id
      left join public.notification_preferences p on p.user_id = o.buyer_id
     where o.status in ('expired', 'cancelled') and o.paid_at is null and o.total > 0 and not o.is_demo and not e.is_demo
       and o.created_at between $1::timestamptz - interval '48 hours' and $1::timestamptz - interval '1 hour'
       and e.status = 'published' and e.starts_at > $1::timestamptz and not e.sales_paused
       and not exists (select 1 from public.ticket_orders o2 where o2.event_id = o.event_id and lower(o2.buyer_email) = lower(o.buyer_email)
                         and (o2.status in ('pending', 'awaiting_payment', 'paid', 'fulfilled', 'partially_refunded') or o2.paid_at is not null))
     order by o.event_id, lower(o.buyer_email), o.created_at desc`, [at]));
  for (const o of lapsed) {
    if (o.pref_email === false || o.payment_reminders === false || !deliverable(o.email)) { out.skipped++; continue; }
    if (!(await asService((c) => claim(c, "checkout_abandoned", o.event_id, o.email)))) continue;
    await sendNotification({ to: o.email, userId: o.buyer_id, templateKey: "checkout_abandoned.email", vars: { name: first(o.name), event: o.title, when: when(o.starts_at, o.timezone), venue: o.venue_name, url: `${base}${eventPath(o)}` } });
    out.checkoutAbandoned++;
  }

  // 4. The day after an event: thank paid ticket holders; ask checked-in account holders for a review.
  const attended = await asService((c) => many<{ id: string; email: string; buyer_id: string | null; name: string; title: string; slug: string; city: string; checked_in: boolean; reviewed: boolean; pref_email: boolean | null; event_reminders: boolean | null }>(c, `
    select o.id, o.buyer_email as email, o.buyer_id, o.buyer_name as name, e.title, e.slug, e.city,
           exists (select 1 from public.tickets t where t.order_id = o.id and t.status = 'checked_in') as checked_in,
           exists (select 1 from public.reviews r where r.ticket_order_id = o.id) as reviewed,
           p.email as pref_email, p.event_reminders
      from public.ticket_orders o
      join public.public_events e on e.id = o.event_id
      left join public.notification_preferences p on p.user_id = o.buyer_id
     where o.status in ('paid', 'fulfilled', 'partially_refunded') and o.total > 0 and not o.is_demo and not e.is_demo
       and e.status in ('published', 'ended', 'settled')
       and (coalesce(e.ends_at, e.starts_at) at time zone e.timezone)::date = (($1::timestamptz at time zone e.timezone)::date - 1)`, [at]));
  for (const o of attended) {
    if (o.pref_email === false || o.event_reminders === false || !deliverable(o.email)) { out.skipped++; continue; }
    if (!(await asService((c) => claim(c, "event_followup", o.id, o.email)))) continue;
    const canReview = o.checked_in && o.buyer_id && !o.reviewed;
    await sendNotification({ to: o.email, userId: o.buyer_id, templateKey: "event_followup.email", vars: {
      name: first(o.name), event: o.title, url: `${base}${eventPath(o)}`,
      review_line: canReview ? `How was it? Rate the event from your tickets page (${base}/account/tickets): it takes a minute and helps the organiser and other guests.` : "Photos from the event appear on the event page once the organiser adds them.",
    } });
    out.eventFollowup++;
  }

  // Owners and admins of a business, with their settings.
  const team = (orgId: string) => asService((c) => many<{ user_id: string; email: string | null; pref_email: boolean | null; booking_reminders: boolean | null }>(c, `
    select m.user_id, pr.email, p.email as pref_email, p.booking_reminders
      from public.memberships m join public.profiles pr on pr.id = m.user_id
      left join public.notification_preferences p on p.user_id = m.user_id
     where m.organisation_id = $1 and m.role in ('owner', 'admin')`, [orgId]));

  // 5 and 6. Onboarding: organisers with no event yet, and businesses with no live profile yet,
  //          on day 1 and day 5 after joining (accounts up to 14 days old).
  const orgs = await asService((c) => many<{ id: string; slug: string; name: string; days: number; organiser: boolean; vendor: boolean; has_event: boolean; has_live: boolean }>(c, `
    select o.id, o.slug, o.name, extract(epoch from ($1::timestamptz - o.created_at)) / 86400 as days,
           exists (select 1 from public.organisation_capabilities x where x.organisation_id = o.id and x.capability = 'organiser') as organiser,
           exists (select 1 from public.organisation_capabilities x where x.organisation_id = o.id and x.capability = 'vendor') as vendor,
           exists (select 1 from public.public_events e where e.organisation_id = o.id and e.status <> 'draft') as has_event,
           exists (select 1 from public.listings l where l.organisation_id = o.id and l.status = 'live') as has_live
      from public.organisations o
     where not o.is_demo and o.status = 'active' and o.created_at between $1::timestamptz - interval '14 days' and $1::timestamptz - interval '1 day'`, [at]));
  for (const o of orgs) {
    const step = o.days >= 5 ? 2 : 1;
    const jobs: [string, string, keyof Result][] = [];
    if (o.organiser && !o.has_event) jobs.push([`organiser_onboarding_${step}`, `${base}/organiser/${o.slug}/events/new`, "organiserOnboarding"]);
    if (o.vendor && !o.has_live) jobs.push([`vendor_onboarding_${step}`, `${base}/business/${o.slug}/setup`, "vendorOnboarding"]);
    if (!jobs.length) continue;
    for (const m of await team(o.id)) {
      if (m.pref_email === false || !deliverable(m.email)) { out.skipped++; continue; }
      for (const [kind, url, counter] of jobs) {
        if (!(await asService((c) => claim(c, kind, o.id, m.email!)))) continue;
        await sendNotification({ to: m.email!, userId: m.user_id, templateKey: `${kind}.email`, vars: { business: o.name, url } });
        out[counter]++;
      }
    }
  }

  // 7. An enquiry still unanswered after 24 hours (up to 7 days old): nudge the business once.
  const waiting = await asService((c) => many<{ id: string; org_id: string; slug: string; business: string; customer: string | null; event_date: string | null }>(c, `
    select q.id, o.id as org_id, o.slug, o.name as business, pr.display_name as customer, to_char(q.event_date, 'FMDD Mon YYYY') as event_date
      from public.enquiries q
      join public.organisations o on o.id = q.organisation_id
      left join public.profiles pr on pr.id = q.customer_id
     where q.status = 'open' and not q.is_demo and not o.is_demo
       and q.created_at between $1::timestamptz - interval '7 days' and $1::timestamptz - interval '24 hours'`, [at]));
  for (const q of waiting) {
    for (const m of await team(q.org_id)) {
      if (m.pref_email === false || m.booking_reminders === false || !deliverable(m.email)) { out.skipped++; continue; }
      if (!(await asService((c) => claim(c, "enquiry_nudge", q.id, m.email!)))) continue;
      await sendNotification({ to: m.email!, userId: m.user_id, templateKey: "enquiry_nudge.email", vars: {
        customer: first(q.customer) === "there" ? "A customer" : first(q.customer), business: q.business,
        event_date: q.event_date ? ` for ${q.event_date}` : "", url: `${base}/business/${q.slug}/enquiries/${q.id}`,
      } });
      out.enquiryNudge++;
    }
  }
  return out;
}
