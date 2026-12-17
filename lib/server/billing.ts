import "server-only";
import { asService, many, one } from "./db";

/**
 * Plans (monthly, paid up front — there is no stored card, so nothing renews without the
 * owner paying) and sponsored placements. Payment goes through payment intents like
 * everything else; private.apply_* functions run only after a confirmed payment.
 */

type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };

export type Placement = "category_top" | "events_featured" | "home_featured";
export const placementInfo: Record<Placement, { name: string; where: string; audience: "vendor" | "organiser" | "both" }> = {
  category_top: { name: "Top of category", where: "The first cards on your category's search page in your city, marked “Sponsored”.", audience: "vendor" },
  events_featured: { name: "Featured event", where: "A highlighted slot at the top of the events listings for your city, marked “Sponsored”.", audience: "organiser" },
  home_featured: { name: "Home page feature", where: "A slot in the home page rows, marked “Sponsored”.", audience: "both" },
};

export type Plan = { key: string; audience: string; name: string; price: number | null; currency: string; entitlements: Record<string, unknown> };

export async function plansFor(audience: "vendor" | "organiser", currency: string): Promise<Plan[]> {
  const rows = await asService((c) => many<{ key: string; audience: string; name: string; price_monthly: Record<string, number> }>(c,
    "select key, audience, name, price_monthly from public.plans where audience = $1 and active order by key like '%_free' desc, key", [audience]));
  const ents = await asService((c) => many<{ plan_key: string; key: string; value: unknown }>(c, "select plan_key, key, value from public.entitlements"));
  return rows.map((r) => ({
    key: r.key, audience: r.audience, name: r.name, currency,
    price: r.key.endsWith("_free") ? 0 : (r.price_monthly[currency] ?? null),
    entitlements: Object.fromEntries(ents.filter((e) => e.plan_key === r.key).map((e) => [e.key, e.value])),
  }));
}

async function ownerOrAdmin(uid: string, orgId: string) {
  return asService((c) => one(c, "select 1 from public.memberships where organisation_id = $1 and user_id = $2 and role in ('owner', 'admin')", [orgId, uid]));
}

export async function orgBilling(orgId: string) {
  return asService(async (c) => {
    const sub = await one<{ plan_key: string; status: string; current_period_end: Date | null; cancel_at_period_end: boolean }>(c,
      `select plan_key, status, current_period_end, cancel_at_period_end from public.subscriptions
        where organisation_id = $1 and status in ('trialing', 'active', 'past_due') and (current_period_end is null or current_period_end > now())`, [orgId]);
    const invoices = await many<{ id: string; plan_key: string; amount: number; currency: string; status: string; period_end: Date | null; paid_at: Date | null; created_at: Date }>(c,
      "select id, plan_key, amount, currency, status, period_end, paid_at, created_at from public.subscription_invoices where organisation_id = $1 order by created_at desc limit 24", [orgId]);
    const discount = Number((await one<{ v: unknown }>(c, "select public.entitlement($1, 'promotion_discount_pct') #>> '{}' as v", [orgId]))?.v ?? 0);
    return { sub, invoices, promotionDiscountPct: discount };
  });
}

/** Open an invoice for one month of a paid plan (renewals extend the current period). */
export async function createPlanInvoice(uid: string, orgId: string, planKey: string): Promise<Result<string>> {
  if (!(await ownerOrAdmin(uid, orgId))) return { ok: false, message: "Only owners and admins can change the plan." };
  return asService(async (c) => {
    const o = await one<{ currency: string; caps: string[] }>(c, "select currency, coalesce((select array_agg(capability::text) from public.organisation_capabilities where organisation_id = o.id), '{}') as caps from public.organisations o where id = $1", [orgId]);
    const plan = await one<{ audience: string; price_monthly: Record<string, number> }>(c, "select audience, price_monthly from public.plans where key = $1 and active", [planKey]);
    if (!o || !plan) return { ok: false as const, message: "That plan isn't available." };
    if (!o.caps.includes(plan.audience)) return { ok: false as const, message: "That plan is for a different kind of account." };
    const price = plan.price_monthly[o.currency];
    if (!price) return { ok: false as const, message: `This plan isn't priced in ${o.currency} yet. Contact us and we'll set it up.` };
    await c.query("update public.subscription_invoices set status = 'void' where organisation_id = $1 and status = 'open'", [orgId]);
    const inv = await one<{ id: string }>(c, "insert into public.subscription_invoices (organisation_id, plan_key, amount, currency, created_by) values ($1, $2, $3, $4, $5) returning id", [orgId, planKey, price, o.currency, uid]);
    return { ok: true as const, data: inv!.id };
  });
}

/** Stop at the end of the paid period. Nothing is charged automatically either way. */
export async function cancelPlan(uid: string, orgId: string): Promise<Result> {
  if (!(await ownerOrAdmin(uid, orgId))) return { ok: false, message: "Only owners and admins can change the plan." };
  await asService(async (c) => {
    await c.query("update public.subscriptions set cancel_at_period_end = true where organisation_id = $1 and status in ('trialing', 'active', 'past_due')", [orgId]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, organisation_id) values ($1, 'subscription.cancel_requested', 'organisation', $2, $3)", [uid, orgId, orgId]);
  });
  return { ok: true, data: undefined };
}

/* ---------- Sponsored placements ---------- */

export async function promotionPrices(currency: string) {
  return asService((c) => many<{ placement: Placement; price_per_week: number; max_concurrent: number }>(c,
    "select placement, price_per_week, max_concurrent from public.promotion_prices where currency = $1", [currency]));
}

export const promotionTotal = (perWeek: number, weeks: number, discountPct: number) => Math.round((perWeek * weeks * (100 - discountPct)) / 100);

export async function bookPromotion(uid: string, orgId: string, p: { listingId?: string; eventId?: string; placement: Placement; startsOn: string; weeks: number }): Promise<Result<string>> {
  if (!(await ownerOrAdmin(uid, orgId))) return { ok: false, message: "Only owners and admins can buy placements." };
  if (!Number.isInteger(p.weeks) || p.weeks < 1 || p.weeks > 12) return { ok: false, message: "Choose between 1 and 12 weeks." };
  const start = new Date(`${p.startsOn}T00:00:00Z`);
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  if (Number.isNaN(start.getTime()) || start < today || start.getTime() > today.getTime() + 90 * 864e5) return { ok: false, message: "Choose a start date from today up to 90 days ahead." };
  const startsAt = start.getTime() === today.getTime() ? new Date() : start;
  const endsAt = new Date(start.getTime() + p.weeks * 7 * 864e5);
  return asService(async (c) => {
    const org = await one<{ currency: string; is_demo: boolean }>(c, "select currency, is_demo from public.organisations where id = $1", [orgId]);
    let scope: string | null = null;
    if (p.listingId) {
      const l = await one<{ category: string; city: string; status: string }>(c, "select category, city, status from public.listings where id = $1 and organisation_id = $2", [p.listingId, orgId]);
      if (!l) return { ok: false as const, message: "Listing not found." };
      if (l.status !== "live") return { ok: false as const, message: "Only live listings can be promoted." };
      if (p.placement === "events_featured") return { ok: false as const, message: "Featured event slots are for events." };
      scope = p.placement === "category_top" ? `${l.category}:${l.city}` : null;
    } else if (p.eventId) {
      const e = await one<{ city: string; status: string; ends_at: Date }>(c, "select city, status::text, ends_at from public.public_events where id = $1 and organisation_id = $2", [p.eventId, orgId]);
      if (!e) return { ok: false as const, message: "Event not found." };
      if (e.status !== "published") return { ok: false as const, message: "Only published events can be promoted." };
      if (p.placement === "category_top") return { ok: false as const, message: "Category slots are for listings." };
      if (e.ends_at < endsAt) return { ok: false as const, message: "The placement would run past the event. Choose fewer weeks." };
      scope = p.placement === "events_featured" ? e.city : null;
    } else return { ok: false as const, message: "Choose what to promote." };

    const price = await one<{ price_per_week: number; max_concurrent: number }>(c, "select price_per_week, max_concurrent from public.promotion_prices where placement = $1 and currency = $2", [p.placement, org!.currency]);
    if (!price) return { ok: false as const, message: `Placements aren't priced in ${org!.currency} yet.` };
    // Serialise bookings of the same slot so two buyers can't both take the last one.
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [`promo:${p.placement}:${scope ?? ""}`]);
    const taken = await one<{ n: number }>(c, `select count(*)::int as n from public.promotions
      where placement = $1 and coalesce(scope_value, '') = $2 and tstzrange(starts_at, ends_at) && tstzrange($3, $4)
        and (status in ('scheduled', 'active') or (status = 'pending_payment' and created_at > now() - interval '1 day'))`, [p.placement, scope ?? "", startsAt, endsAt]);
    if (taken!.n >= price.max_concurrent) return { ok: false as const, message: "All slots for those dates are taken. Try a later start date." };
    const discount = Number((await one<{ v: unknown }>(c, "select public.entitlement($1, 'promotion_discount_pct') #>> '{}' as v", [orgId]))?.v ?? 0);
    const amount = promotionTotal(price.price_per_week, p.weeks, discount);
    const promo = await one<{ id: string }>(c, `insert into public.promotions (organisation_id, listing_id, event_id, placement, scope_value, starts_at, ends_at, status, created_by)
      values ($1, $2, $3, $4, $5, $6, $7, 'pending_payment', $8) returning id`, [orgId, p.listingId ?? null, p.eventId ?? null, p.placement, scope, startsAt, endsAt, uid]);
    const order = await one<{ id: string }>(c, "insert into public.promotion_orders (promotion_id, organisation_id, amount, currency) values ($1, $2, $3, $4) returning id", [promo!.id, orgId, amount, org!.currency]);
    return { ok: true as const, data: order!.id };
  });
}

export async function orgPromotions(orgId: string) {
  return asService((c) => many<{ id: string; placement: Placement; status: string; starts_at: Date; ends_at: Date; target: string; amount: number | null; currency: string | null; order_id: string | null; order_status: string | null }>(c,
    `select p.id, p.placement, p.status, p.starts_at, p.ends_at, coalesce(l.title, e.title) as target, po.amount, po.currency, po.id as order_id, po.status as order_status
       from public.promotions p left join public.listings l on l.id = p.listing_id left join public.public_events e on e.id = p.event_id
       left join public.promotion_orders po on po.promotion_id = p.id
      where p.organisation_id = $1 and p.status <> 'cancelled' order by p.starts_at desc limit 50`, [orgId]));
}

export async function cancelUnpaidPromotion(uid: string, orgId: string, promotionId: string): Promise<Result> {
  if (!(await ownerOrAdmin(uid, orgId))) return { ok: false, message: "Only owners and admins can change placements." };
  const r = await asService((c) => c.query("update public.promotions set status = 'cancelled' where id = $1 and organisation_id = $2 and status = 'pending_payment'", [promotionId, orgId]));
  return r.rowCount ? { ok: true, data: undefined } : { ok: false, message: "Only unpaid placements can be removed." };
}

/** Sponsored items running now, for public pages. Keys are org slugs (listings) or event slugs. */
export async function activeSponsored(): Promise<{ category: Map<string, Set<string>>; events: Map<string, Set<string>>; home: { vendors: Set<string>; events: Set<string> } }> {
  const rows = await asService((c) => many<{ placement: Placement; scope_value: string | null; org_slug: string | null; event_slug: string | null }>(c,
    `select p.placement, p.scope_value, case when p.listing_id is not null then o.slug end as org_slug, e.slug as event_slug
       from public.promotions p join public.organisations o on o.id = p.organisation_id left join public.public_events e on e.id = p.event_id
      where p.status = 'active' and now() >= p.starts_at and now() < p.ends_at`));
  const category = new Map<string, Set<string>>(), events = new Map<string, Set<string>>();
  const home = { vendors: new Set<string>(), events: new Set<string>() };
  const add = (m: Map<string, Set<string>>, k: string, v: string) => { if (!m.has(k)) m.set(k, new Set()); m.get(k)!.add(v); };
  for (const r of rows) {
    if (r.placement === "category_top" && r.org_slug && r.scope_value) add(category, r.scope_value, r.org_slug);
    if (r.placement === "events_featured" && r.event_slug && r.scope_value) add(events, r.scope_value, r.event_slug);
    if (r.placement === "home_featured") { if (r.org_slug) home.vendors.add(r.org_slug); if (r.event_slug) home.events.add(r.event_slug); }
  }
  return { category, events, home };
}

export async function adminPromotions() {
  return asService((c) => many<{ id: string; org: string; placement: Placement; status: string; starts_at: Date; ends_at: Date; target: string; amount: number | null; currency: string | null }>(c,
    `select p.id, o.name as org, p.placement, p.status, p.starts_at, p.ends_at, coalesce(l.title, e.title) as target, po.amount, po.currency
       from public.promotions p join public.organisations o on o.id = p.organisation_id left join public.listings l on l.id = p.listing_id
       left join public.public_events e on e.id = p.event_id left join public.promotion_orders po on po.promotion_id = p.id
      where p.status in ('scheduled', 'active', 'pending_payment') order by p.starts_at limit 100`));
}

/** Trust & safety can pull a placement (no automatic refund; finance decides). */
export async function adminCancelPromotion(uid: string, promotionId: string, reason: string): Promise<Result> {
  await asService(async (c) => {
    await c.query("update public.promotions set status = 'cancelled' where id = $1", [promotionId]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, detail) values ($1, 'promotion.pulled', 'promotion', $2, $3)", [uid, promotionId, JSON.stringify({ reason })]);
  });
  return { ok: true, data: undefined };
}
