import "server-only";
import { formatMoney } from "@/lib/money";
import { asService, dbConfigured, many } from "./db";
import { sendNotification } from "./notify";
import { appUrl } from "./payments";
import { syncAccountConsent } from "./marketing";

/**
 * Scheduled reminders (masterplan §11), run once a day by the cron sweep.
 * - Ticket buyers: the day before their event.
 * - Customers: 3 days before and on the day a booking payment is due.
 * - Customers and the business team: 2 days before a booked service date.
 * Each reminder is recorded in reminders_sent before it is sent, so a rerun never sends it twice.
 * Sample (demo) records never receive reminders. Preferences are respected; essential
 * messages (codes, receipts, tickets) are not reminders and are not affected.
 */

export type Prefs = { email: boolean; sms: boolean; event_reminders: boolean; payment_reminders: boolean; booking_reminders: boolean; marketing_email: boolean };
export const DEFAULT_PREFS: Prefs = { email: true, sms: true, event_reminders: true, payment_reminders: true, booking_reminders: true, marketing_email: false };

const TZ = "Africa/Nairobi";
const smsReady = () => !!(process.env.AT_USERNAME && process.env.AT_API_KEY);
/** A reachable address: never send to reserved test domains used by sample accounts. */
const deliverable = (email: string | null | undefined) => !!email && /@[^@]+\.[a-z]{2,}$/i.test(email) && !/\.(test|example|invalid|localhost)$/i.test(email);

const longDate = (d: string) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
const when = (iso: string, tz: string) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).format(new Date(iso));

type Claim = { kind: string; ref: string; to: string };
async function claim(c: Claim) {
  const r = await asService((db) => db.query("insert into public.reminders_sent (kind, ref_id, recipient) values ($1, $2, $3) on conflict do nothing", [c.kind, c.ref, c.to]));
  return (r.rowCount ?? 0) > 0;
}

type Result = { eventReminders: number; paymentReminders: number; bookingReminders: number; skipped: number };

export async function runReminders(now = new Date()): Promise<Result> {
  const out: Result = { eventReminders: 0, paymentReminders: 0, bookingReminders: 0, skipped: 0 };
  if (!dbConfigured) return out;
  const base = appUrl();

  // 1. Events tomorrow (in each event's own time zone): one email per paid order.
  const orders = await asService((c) => many<{ id: string; reference: string; buyer_id: string | null; buyer_email: string; buyer_name: string; buyer_phone: string | null; title: string; starts_at: string; timezone: string; venue_name: string; tickets: string } & Partial<Prefs>>(c, `
    select o.id, o.reference, o.buyer_id, o.buyer_email, o.buyer_name, o.buyer_phone, e.title, e.starts_at, e.timezone, e.venue_name,
           (select count(*) from public.tickets t where t.order_id = o.id and t.status = 'valid') as tickets,
           p.email, p.sms, p.event_reminders
      from public.ticket_orders o
      join public.public_events e on e.id = o.event_id
      left join public.notification_preferences p on p.user_id = o.buyer_id
     where o.status in ('paid', 'fulfilled', 'partially_refunded') and not o.is_demo and not e.is_demo
       and e.status = 'published'
       and (e.starts_at at time zone e.timezone)::date = (($1::timestamptz at time zone e.timezone)::date + 1)`, [now.toISOString()]));
  for (const o of orders) {
    if (Number(o.tickets) === 0 || o.event_reminders === false) { out.skipped++; continue; }
    const vars = { name: o.buyer_name.split(" ")[0], event: o.title, when: when(o.starts_at, o.timezone), venue: o.venue_name, count: o.tickets, reference: o.reference, url: `${base}/account/tickets` };
    let sent = false;
    if (o.email !== false && deliverable(o.buyer_email) && (await claim({ kind: "event_reminder", ref: o.id, to: o.buyer_email }))) {
      await sendNotification({ to: o.buyer_email, userId: o.buyer_id, templateKey: "event_reminder.email", vars });
      sent = true;
    }
    if (smsReady() && o.sms !== false && o.buyer_phone && (await claim({ kind: "event_reminder_sms", ref: o.id, to: o.buyer_phone }))) {
      await sendNotification({ to: o.buyer_phone, userId: o.buyer_id, templateKey: "event_reminder.sms", vars });
      sent = true;
    }
    if (sent) out.eventReminders++;
  }

  // 2. Booking payments due in 3 days, and due today (Nairobi dates).
  const items = await asService((c) => many<{ id: string; label: string; amount: string; due_date: string; booking_id: string; reference: string; currency: string; customer_id: string; vendor: string; email: string | null; phone: string | null; name: string | null; days: number; pref_email: boolean | null; sms: boolean | null; payment_reminders: boolean | null }>(c, `
    select i.id, i.label, i.amount, to_char(i.due_date, 'YYYY-MM-DD') as due_date, b.id as booking_id, b.reference, b.currency, b.customer_id, o.name as vendor,
           pr.email, pr.phone, pr.display_name as name, (i.due_date - ($1::timestamptz at time zone '${TZ}')::date) as days,
           p.email as pref_email, p.sms, p.payment_reminders
      from public.payment_schedule_items i
      join public.bookings b on b.id = i.booking_id
      join public.organisations o on o.id = b.organisation_id
      join public.profiles pr on pr.id = b.customer_id
      left join public.notification_preferences p on p.user_id = b.customer_id
     where i.paid_at is null and i.amount > 0 and not b.is_demo
       and b.status in ('confirmed', 'in_service')
       and i.due_date - ($1::timestamptz at time zone '${TZ}')::date in (0, 3)`, [now.toISOString()]));
  for (const i of items) {
    if (i.payment_reminders === false) { out.skipped++; continue; }
    const kind = i.days === 0 ? "payment_due_today" : "payment_due_3d";
    const vars = { name: (i.name ?? "there").split(" ")[0], reference: i.reference, vendor: i.vendor, label: i.label, amount: formatMoney({ amount: Number(i.amount), currency: i.currency }, "en"), due: i.days === 0 ? "today" : `on ${longDate(i.due_date)}`, url: `${base}/account/bookings/${i.booking_id}` };
    let sent = false;
    if (i.pref_email !== false && deliverable(i.email) && (await claim({ kind, ref: i.id, to: i.email! }))) {
      await sendNotification({ to: i.email!, userId: i.customer_id, templateKey: "payment_due.email", vars });
      sent = true;
    }
    if (smsReady() && i.sms !== false && i.phone && (await claim({ kind: `${kind}_sms`, ref: i.id, to: i.phone }))) {
      await sendNotification({ to: i.phone, userId: i.customer_id, templateKey: "payment_due.sms", vars });
      sent = true;
    }
    if (sent) out.paymentReminders++;
  }

  // 3. Services booked for two days from now: remind the customer and the business's owners and admins.
  const bookings = await asService((c) => many<{ id: string; reference: string; service_date: string; customer_id: string; email: string | null; name: string | null; vendor: string; org_slug: string; org_id: string; pref_email: boolean | null; booking_reminders: boolean | null }>(c, `
    select b.id, b.reference, to_char(b.service_date, 'YYYY-MM-DD') as service_date, b.customer_id, pr.email, pr.display_name as name,
           o.name as vendor, o.slug as org_slug, o.id as org_id, p.email as pref_email, p.booking_reminders
      from public.bookings b
      join public.organisations o on o.id = b.organisation_id
      join public.profiles pr on pr.id = b.customer_id
      left join public.notification_preferences p on p.user_id = b.customer_id
     where b.status = 'confirmed' and not b.is_demo and not o.is_demo
       and b.service_date - ($1::timestamptz at time zone '${TZ}')::date = 2`, [now.toISOString()]));
  for (const b of bookings) {
    const date = longDate(b.service_date);
    if (b.booking_reminders !== false && b.pref_email !== false && deliverable(b.email) && (await claim({ kind: "booking_upcoming", ref: b.id, to: b.email! }))) {
      await sendNotification({ to: b.email!, userId: b.customer_id, templateKey: "booking_upcoming.email", vars: { name: (b.name ?? "there").split(" ")[0], vendor: b.vendor, date, reference: b.reference, url: `${base}/account/bookings/${b.id}` } });
      out.bookingReminders++;
    } else out.skipped++;
    const team = await asService((c) => many<{ user_id: string; email: string | null; booking_reminders: boolean | null; pref_email: boolean | null }>(c, `
      select m.user_id, pr.email, p.booking_reminders, p.email as pref_email
        from public.memberships m join public.profiles pr on pr.id = m.user_id
        left join public.notification_preferences p on p.user_id = m.user_id
       where m.organisation_id = $1 and m.role in ('owner', 'admin')`, [b.org_id]));
    for (const m of team) {
      if (m.booking_reminders === false || m.pref_email === false || !deliverable(m.email)) continue;
      if (!(await claim({ kind: "booking_upcoming_vendor", ref: b.id, to: m.email! }))) continue;
      await sendNotification({ to: m.email!, userId: m.user_id, templateKey: "booking_upcoming_vendor.email", vars: { business: b.vendor, customer: b.name ?? "your client", date, reference: b.reference, url: `${base}/business/${b.org_slug}/bookings/${b.id}` } });
      out.bookingReminders++;
    }
  }
  return out;
}

export async function getPrefs(uid: string): Promise<Prefs> {
  const r = await asService((c) => many<Prefs>(c, "select email, sms, event_reminders, payment_reminders, booking_reminders, marketing_email from public.notification_preferences where user_id = $1", [uid]));
  return r[0] ?? DEFAULT_PREFS;
}

export async function savePrefs(uid: string, p: Prefs) {
  const before = await getPrefs(uid);
  await asService((c) => c.query(
    `insert into public.notification_preferences (user_id, email, sms, event_reminders, payment_reminders, booking_reminders, marketing_email, updated_at)
     values ($1, $2, $3, $4, $5, $6, $7, now())
     on conflict (user_id) do update set email = excluded.email, sms = excluded.sms, event_reminders = excluded.event_reminders,
       payment_reminders = excluded.payment_reminders, booking_reminders = excluded.booking_reminders, marketing_email = excluded.marketing_email, updated_at = now()`,
    [uid, p.email, p.sms, p.event_reminders, p.payment_reminders, p.booking_reminders, p.marketing_email]));
  // Marketing consent changes are kept as a record (Data Protection Act): when, and from where.
  if (before.marketing_email !== p.marketing_email) {
    await asService((c) => c.query("insert into public.consents (user_id, purpose, granted, source) values ($1, 'marketing_email', $2, 'notification_settings')", [uid, p.marketing_email]));
    // Keep the mailing list in step (joins with a welcome email, or leaves it).
    await syncAccountConsent(uid, p.marketing_email).catch(() => undefined);
  }
}

/** The person's own recent messages (their delivery log), newest first. */
export async function recentMessages(uid: string) {
  return asService((c) => many<{ id: string; subject: string; channel: string; status: string; created_at: string; template_key: string }>(c, `
    select id, case when channel = 'sms' then left(body, 90) else subject end as subject, channel, status, created_at, template_key
      from public.notifications where user_id = $1 and template_key not like 'sign_in_code%' and template_key not like 'email_confirmation%'
     order by created_at desc limit 20`, [uid]));
}
