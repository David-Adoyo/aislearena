import "server-only";
import { asService, asUser, dbErrorMessage, many, one } from "./db";

type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };
async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, message: dbErrorMessage(e) };
  }
}

export async function overview() {
  return asService(async (c) => {
    const q = (sql: string) => one<{ n: number }>(c, sql).then((r) => r?.n ?? 0);
    return {
      verification: await q("select count(*)::int as n from public.verification_cases where status in ('submitted', 'in_review')"),
      eventReview: await q("select count(*)::int as n from public.public_events where status = 'in_review'"),
      payouts: await q("select count(*)::int as n from public.payouts where status = 'pending_approval'"),
      refunds: await q("select count(*)::int as n from public.refunds where status in ('requested', 'awaiting_approval', 'approved')"),
      disputes: await q("select count(*)::int as n from public.disputes where status in ('open', 'under_review')"),
      reports: await q("select count(*)::int as n from public.reports where status = 'open'"),
      recon: await q("select count(*)::int as n from public.reconciliation_exceptions where resolved_at is null"),
      completedBookings: await q("select count(*)::int as n from public.bookings where status in ('completed', 'closed')"),
      undisputedCompleted: await q("select count(*)::int as n from public.bookings b where b.status in ('completed', 'closed') and not exists (select 1 from public.disputes d where d.booking_id = b.id)"),
      ticketsIssued: await q("select count(*)::int as n from public.tickets where status in ('valid', 'checked_in')"),
      checkedIn: await q("select count(*)::int as n from public.tickets where status = 'checked_in'"),
      users: await q("select count(*)::int as n from auth.users"),
      orgs: await q("select count(*)::int as n from public.organisations"),
    };
  });
}

export const verificationQueue = () =>
  asService((c) => many<{ id: string; org: string; level: string; status: string; notes: string; created_at: Date }>(c,
    "select v.id, o.name as org, v.level::text, v.status::text, v.notes, v.created_at from public.verification_cases v join public.organisations o on o.id = v.organisation_id where v.status in ('submitted', 'in_review', 'more_info') order by v.created_at"));

export const decideVerification = (uid: string, id: string, approve: boolean, reason: string) =>
  attempt(() => asUser(uid, (c) => c.query("select public.decide_verification($1, $2, $3)", [id, approve, reason]).then(() => undefined)));

export const eventReviewQueue = () =>
  asService((c) => many<{ id: string; title: string; org: string; capacity: number; starts_at: Date; events_published: number; min_price: number | null; max_price: number | null; currency: string; risk: string[] }>(c,
    `select e.id, e.title, o.name as org, e.capacity, e.starts_at, coalesce(op.events_published, 0) as events_published, e.currency,
            (select min(price) from public.ticket_types where event_id = e.id) as min_price, (select max(price) from public.ticket_types where event_id = e.id) as max_price,
            array_remove(array[case when coalesce(op.events_published, 0) = 0 then 'First event from this organiser' end,
              case when e.capacity >= 2000 and coalesce(op.events_published, 0) < 3 then 'Large capacity from a new organiser' end,
              case when op.verification_level in ('registered', 'profile_complete') then 'Organiser not yet identity-verified' end], null) as risk
       from public.public_events e join public.organisations o on o.id = e.organisation_id left join public.organiser_profiles op on op.organisation_id = o.id
      where e.status = 'in_review' order by e.created_at`));

export const reviewEvent = (uid: string, id: string, approve: boolean, note: string) =>
  attempt(() => asUser(uid, (c) => c.query("select public.review_event($1, $2, $3)", [id, approve, note]).then(() => undefined)));

export const disputeQueue = () =>
  asService((c) => many<{ id: string; reason: string; status: string; org: string; reference: string | null; booking_id: string | null; created_at: Date; total: number | null; currency: string | null }>(c,
    `select d.id, d.reason, d.status, o.name as org, b.reference, d.booking_id, d.created_at, b.total, b.currency from public.disputes d join public.organisations o on o.id = d.organisation_id
       left join public.bookings b on b.id = d.booking_id where d.status in ('open', 'under_review') order by d.created_at`));

/** Resolve a dispute. Booking returns to the flow: customer win → cancelled with refund; vendor win → completed. */
export function resolveDispute(uid: string, id: string, outcome: "resolved_customer" | "resolved_vendor", note: string) {
  return attempt(() => asService(async (c) => {
    const staff = await one(c, "select 1 from public.platform_staff where user_id = $1 and role in ('trust_safety', 'super_admin', 'finance')", [uid]);
    if (!staff) throw new Error("Trust & safety staff only.");
    const d = await one<{ booking_id: string | null }>(c, "update public.disputes set status = $2, resolution_note = $3, resolved_by = $4, resolved_at = now() where id = $1 and status in ('open', 'under_review') returning booking_id", [id, outcome, note, uid]);
    if (!d) throw new Error("Dispute is not open.");
    if (d.booking_id) {
      await c.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
      await c.query("update public.bookings set status = 'resolved' where id = $1", [d.booking_id]);
      if (outcome === "resolved_customer") {
        const p = await one<{ id: string; amount_paid: number; currency: string }>(c, "select p.id, b.amount_paid, b.currency from public.bookings b join public.payment_intents i on i.booking_id = b.id join public.payments p on p.intent_id = i.id where b.id = $1 limit 1", [d.booking_id]);
        if (p && p.amount_paid > 0) await c.query("insert into public.refunds (payment_id, booking_id, amount, currency, reason, status, requested_by) values ($1, $2, $3, $4, 'Dispute resolved for customer', 'awaiting_approval', $5)", [p.id, d.booking_id, p.amount_paid, p.currency, uid]);
      }
    }
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, detail) values ($1, 'dispute.resolved', 'dispute', $2, $3)", [uid, id, JSON.stringify({ outcome })]);
  }));
}

export const reportQueue = () =>
  asService((c) => many<{ id: string; entity_type: string; entity_id: string; reason: string; detail: string; created_at: Date }>(c, "select id, entity_type, entity_id, reason, detail, created_at from public.reports where status = 'open' order by created_at"));

export const handleReport = (uid: string, id: string, status: "actioned" | "dismissed") =>
  attempt(() => asService(async (c) => {
    if (!(await one(c, "select 1 from public.platform_staff where user_id = $1", [uid]))) throw new Error("Staff only.");
    await c.query("update public.reports set status = $2, handled_by = $3, handled_at = now() where id = $1", [id, status, uid]);
  }));

export const fileReport = (uid: string, entityType: string, entityId: string, reason: string, detail: string) =>
  attempt(() => asUser(uid, (c) => c.query("insert into public.reports (reporter_id, entity_type, entity_id, reason, detail) values ($1, $2, $3, $4, $5)", [uid, entityType, entityId, reason, detail]).then(() => undefined)));

export const auditLog = () =>
  asService((c) => many<{ id: number; at: Date; actor: string | null; action: string; entity_type: string; entity_id: string | null; detail: unknown }>(c,
    "select a.id, a.at, p.email as actor, a.action, a.entity_type, a.entity_id, a.detail from public.audit_logs a left join public.profiles p on p.id = a.actor_id order by a.id desc limit 200"));

export const feeRules = () =>
  asService((c) => many<{ id: string; kind: string; scope: string; scope_value: string | null; pct_bps: number; fixed_amount: number; effective_from: Date; effective_to: Date | null; approved_by: string | null }>(c,
    "select id, kind, scope, scope_value, pct_bps, fixed_amount, effective_from, effective_to, approved_by from public.fee_rules order by kind, scope, effective_from desc"));

/** Fee-rule change (maker-checker): a new rule is created pending; a different staff member activates it. */
export function proposeFeeRule(uid: string, p: { kind: string; scope: string; scopeValue: string | null; pctBps: number; fixedAmount: number }) {
  return attempt(() => asService(async (c) => {
    if (!(await one(c, "select 1 from public.platform_staff where user_id = $1 and role in ('finance', 'super_admin')", [uid]))) throw new Error("Finance staff only.");
    await c.query("insert into public.fee_rules (kind, scope, scope_value, pct_bps, fixed_amount, effective_from, created_by) values ($1, $2, $3, $4, $5, 'infinity', $6)", [p.kind, p.scope, p.scopeValue, p.pctBps, p.fixedAmount, uid]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, detail) values ($1, 'fee_rule.proposed', 'fee_rule', $2)", [uid, JSON.stringify(p)]);
  }));
}

export function approveFeeRule(uid: string, id: string) {
  return attempt(() => asService(async (c) => {
    if (!(await one(c, "select 1 from public.platform_staff where user_id = $1 and role in ('finance', 'super_admin')", [uid]))) throw new Error("Finance staff only.");
    const r = await one(c, "update public.fee_rules set effective_from = now(), approved_by = $2 where id = $1 and approved_by is null and created_by is distinct from $2 and effective_from = 'infinity' returning id", [id, uid]);
    if (!r) throw new Error("A different staff member must approve a pending rule.");
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id) values ($1, 'fee_rule.approved', 'fee_rule', $2)", [uid, id]);
  }));
}

export const templates = () => asService((c) => many<{ key: string; channel: string; subject: string; body: string }>(c, "select key, channel, subject, body from public.notification_templates order by key"));

export function saveTemplate(uid: string, key: string, subject: string, body: string) {
  return attempt(() => asService(async (c) => {
    if (!(await one(c, "select 1 from public.platform_staff where user_id = $1 and role in ('content', 'operations', 'super_admin')", [uid]))) throw new Error("Content or operations staff only.");
    await c.query("update public.notification_templates set subject = $2, body = $3, updated_at = now(), updated_by = $4 where key = $1", [key, subject, body, uid]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id) values ($1, 'template.updated', 'notification_template', $2)", [uid, key]);
  }));
}

export const notificationLog = () => asService((c) => many<{ id: string; template_key: string; channel: string; status: string; to_address: string | null; created_at: Date; error: string | null }>(c,
  "select id, template_key, channel, status, regexp_replace(to_address, '(.).+(@.+)', '\\1***\\2') as to_address, created_at, error from public.notifications order by created_at desc limit 100"));
