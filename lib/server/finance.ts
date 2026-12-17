import "server-only";
import type { PoolClient } from "pg";
import * as J from "@/modules/ledger/postings";
import { canApprove, needsDualApproval, payoutBlock, blockMessages } from "@/modules/payouts/engine";
import { parseStatementCsv, reconcile } from "@/modules/reconciliation/matcher";
import { activeRule, withholding, type TaxRule } from "@/modules/tax/engine";
import { asService, asUser, dbErrorMessage, many, one } from "./db";
import { providerById } from "./payments";

type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };
async function attempt<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, message: dbErrorMessage(e) };
  }
}

async function post(c: PoolClient, j: J.Journal) {
  await c.query("select public.post_journal($1, $2, $3, $4, $5::jsonb)", [j.sourceType, j.sourceId, j.kind, j.memo, JSON.stringify(j.entries)]);
}

async function requireStaff(c: PoolClient, uid: string, roles: string[]) {
  const s = await one<{ role: string }>(c, "select role::text from public.platform_staff where user_id = $1", [uid]);
  if (!s || !(roles.includes(s.role) || s.role === "super_admin")) throw new Error("Finance staff only.");
  return s.role;
}

// Ledger reports ------------------------------------------------------------
export const trialBalance = () =>
  asService((c) => many<{ account: string; currency: string; debits: number; credits: number; balance: number }>(c, "select account, currency, debits::bigint, credits::bigint, balance::bigint from public.ledger_trial_balance order by account, currency"));

export const trialBalanceTotals = () =>
  asService((c) => many<{ currency: string; debits: number; credits: number }>(c, "select currency, sum(debit)::bigint as debits, sum(credit)::bigint as credits from public.ledger_entries group by currency"));

/** Revenue by stream — platform fees only, never gross transaction value. */
export const revenueByStream = () =>
  asService((c) => many<{ account: string; currency: string; amount: number }>(c, "select account, currency, (sum(credit) - sum(debit))::bigint as amount from public.ledger_entries where account like 'platform_revenue:%' group by 1, 2 order by 1"));

export const gmvByEngine = () =>
  asService((c) => many<{ engine: string; currency: string; amount: number; count: number }>(c, `
    select case when i.ticket_order_id is not null then 'ticketing' else 'services' end as engine, p.currency, sum(p.amount)::bigint as amount, count(*)::int as count
      from public.payments p join public.payment_intents i on i.id = p.intent_id group by 1, 2 order by 1`));

export async function orgBalances(orgId: string) {
  return asService(async (c) => {
    const rows = await many<{ account: string; currency: string; balance: number }>(c,
      "select account, currency, (sum(credit) - sum(debit))::bigint as balance from public.ledger_entries where organisation_id = $1 group by 1, 2", [orgId]);
    const pending = await many<{ currency: string; amount: number }>(c,
      "select currency, sum(net)::bigint as amount from public.payouts where organisation_id = $1 and status in ('pending_approval', 'approved', 'processing') group by 1", [orgId]);
    return { rows, pending };
  });
}

export async function orgPayouts(uid: string, orgId: string) {
  return asUser(uid, (c) => many<{ id: string; currency: string; gross: number; fees: number; tax_withheld: number; refunds: number; net: number; status: string; created_at: Date; provider_reference: string | null }>(c,
    "select id, currency, gross, fees, tax_withheld, refunds, net, status, created_at, provider_reference from public.payouts where organisation_id = $1 order by created_at desc", [orgId]));
}

export async function payoutAccount(uid: string, orgId: string) {
  return asUser(uid, (c) => one<{ method: string; account_name: string; account_number: string; usable_from: Date; verified_at: Date | null }>(c,
    "select method, account_name, account_number, usable_from, verified_at from public.payout_accounts where organisation_id = $1 and active", [orgId]));
}

export function setPayoutAccount(uid: string, orgId: string, p: { method: "mpesa" | "bank"; name: string; number: string; bank?: string }) {
  return attempt(() => asUser(uid, async (c) => (await one<{ id: string }>(c, "select public.set_payout_account($1, $2, $3, $4, $5) as id", [orgId, p.method, p.name, p.number, p.bank ?? null]))!.id));
}

/**
 * Request a payout of the organisation's available payable balance. Blocks: no account,
 * cool-off after detail changes, verification, nothing due, open disputes.
 */
export function requestPayout(uid: string, orgId: string, currency: string) {
  return attempt(() => asService(async (c) => {
    const member = await one(c, "select 1 from public.memberships where organisation_id = $1 and user_id = $2 and role in ('owner', 'finance')", [orgId, uid]);
    if (!member) throw new Error("Only owners or finance members can request payouts.");
    const acct = await one<{ id: string; usable_from: Date }>(c, "select id, usable_from from public.payout_accounts where organisation_id = $1 and active", [orgId]);
    const verified = !!(await one(c, `select 1 from public.organisations o left join public.vendor_profiles v on v.organisation_id = o.id left join public.organiser_profiles op on op.organisation_id = o.id
        where o.id = $1 and (coalesce(v.verification_level::text, 'registered') not in ('registered', 'profile_complete') or coalesce(op.settlement_enabled, false) or o.is_demo)`, [orgId]));
    const disputes = await one(c, "select 1 from public.disputes where organisation_id = $1 and status in ('open', 'under_review')", [orgId]);
    if (disputes) throw new Error("Payouts are frozen while a dispute is open.");
    const bal = await many<{ account: string; balance: number }>(c, `select account, (sum(credit) - sum(debit))::bigint as balance from public.ledger_entries
        where organisation_id = $1 and currency = $2 and account in ('vendor_payable', 'organiser_payable') group by 1`, [orgId, currency]);
    const reserved = (await one<{ v: number }>(c, "select coalesce(sum(gross), 0)::bigint as v from public.payouts where organisation_id = $1 and currency = $2 and status in ('pending_approval', 'approved', 'processing')", [orgId, currency]))!.v;
    // Ticket revenue is settled only after the event ends + settlement days.
    const unsettledTickets = (await one<{ v: number }>(c, `select coalesce(sum(e.credit - e.debit), 0)::bigint as v from public.ledger_entries e join public.ledger_journals j on j.id = e.journal_id
        join public.ticket_orders o on j.source_type = 'ticket_order' and o.id::text = j.source_id join public.public_events ev on ev.id = o.event_id
        where e.organisation_id = $1 and e.currency = $2 and e.account = 'organiser_payable' and ev.ends_at + make_interval(days => public.setting_int('ticket_settlement_days')) > now()`, [orgId, currency]))!.v;
    const vendor = bal.find((b) => b.account === "vendor_payable")?.balance ?? 0;
    const organiser = bal.find((b) => b.account === "organiser_payable")?.balance ?? 0;
    const available = vendor + organiser - unsettledTickets - reserved;
    const block = payoutBlock({ account: acct ? { usableFrom: acct.usable_from.toISOString() } : null, verified, amount: available });
    if (block) throw new Error(blockMessages[block]);
    const country = (await one<{ c: string }>(c, "select country_code as c from public.organisations where id = $1", [orgId]))!.c;
    const rules = await many<TaxRule>(c, `select country_code as "countryCode", kind, applies_to as "appliesTo", rate_bps as "rateBps", active, effective_from::text as "effectiveFrom", effective_to::text as "effectiveTo" from public.tax_rules`);
    const wht = withholding(available, activeRule(rules, country, "wht", "payouts"));
    const thresholds = (await one<{ v: Record<string, number> }>(c, "select public.setting('payout_dual_approval_threshold') as v"))!.v;
    const p = await one<{ id: string }>(c, `insert into public.payouts (organisation_id, payout_account_id, currency, gross, tax_withheld, net, requires_dual_approval, created_by, sources)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
      [orgId, acct!.id, currency, available, wht, available - wht, needsDualApproval(available, currency, thresholds), uid, JSON.stringify({ vendor_payable: vendor, organiser_payable: organiser - unsettledTickets })]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, organisation_id, detail) values ($1, 'payout.requested', 'payout', $2, $3, $4)", [uid, p!.id, orgId, JSON.stringify({ gross: available })]);
    return p!.id;
  }));
}

export const payoutQueue = () =>
  asService((c) => many<{ id: string; org: string; currency: string; gross: number; tax_withheld: number; net: number; status: string; requires_dual_approval: boolean; created_by: string; approved_by: string | null; created_at: Date; usable_from: Date; method: string; account_name: string }>(c,
    `select p.id, o.name as org, p.currency, p.gross, p.tax_withheld, p.net, p.status, p.requires_dual_approval, p.created_by, p.approved_by, p.created_at, a.usable_from, a.method, a.account_name
       from public.payouts p join public.organisations o on o.id = p.organisation_id join public.payout_accounts a on a.id = p.payout_account_id
      where p.status in ('pending_approval', 'approved', 'failed') order by p.created_at`));

/** Maker-checker approval; the final approval sends the payout and posts the ledger. */
export function approvePayout(uid: string, payoutId: string) {
  return attempt(() => asService(async (c) => {
    await requireStaff(c, uid, ["finance"]);
    const p = await one<{ id: string; organisation_id: string; currency: string; gross: number; tax_withheld: number; net: number; status: string; requires_dual_approval: boolean; created_by: string; approved_by: string | null;
      method: string; account_number: string; account_name: string; usable_from: Date; sources: { vendor_payable: number; organiser_payable: number } }>(c,
      `select p.*, a.method, a.account_number, a.account_name, a.usable_from from public.payouts p join public.payout_accounts a on a.id = p.payout_account_id where p.id = $1 for update of p`, [payoutId]);
    if (!p || p.status !== "pending_approval") throw new Error("This payout is not awaiting approval.");
    if (p.usable_from.getTime() > Date.now()) throw new Error("Blocked: payout details are in the security cool-off.");
    const check = canApprove({ createdBy: p.created_by, approvedBy: p.approved_by, approver: uid, dual: p.requires_dual_approval });
    if (!check.ok) throw new Error(check.reason);
    if (!check.final) {
      await c.query("update public.payouts set approved_by = $2 where id = $1", [payoutId, uid]);
      await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, organisation_id) values ($1, 'payout.first_approval', 'payout', $2, $3)", [uid, payoutId, p.organisation_id]);
      return "first_approval";
    }
    const provider = providerById(p.method === "mpesa" && process.env.MPESA_CONSUMER_KEY ? "mpesa" : "sandbox");
    if (!provider?.payout) throw new Error("No payout provider is configured. Record the payout manually after sending it from the bank.");
    await c.query(p.approved_by ? "update public.payouts set second_approved_by = $2, status = 'processing' where id = $1" : "update public.payouts set approved_by = $2, status = 'processing' where id = $1", [payoutId, uid]);
    const res = await provider.payout({ reference: payoutId, amount: p.net, currency: p.currency, method: p.method as "mpesa" | "bank", accountNumber: p.account_number, accountName: p.account_name });
    if (res.status === "failed") {
      await c.query("update public.payouts set status = 'failed', failure_reason = $2 where id = $1", [payoutId, res.reason ?? "failed"]);
      return "failed";
    }
    const cash = provider.id === "sandbox" ? "sandbox" : "mpesa";
    // Split gross across the two payable accounts the balance came from.
    const fromVendor = Math.min(p.gross, Math.max(0, p.sources.vendor_payable ?? 0));
    const fromOrganiser = p.gross - fromVendor;
    const whtVendor = p.gross > 0 ? Math.round((p.tax_withheld * fromVendor) / p.gross) : 0;
    if (fromVendor > 0) await post(c, { ...J.payoutSent({ payoutId, orgId: p.organisation_id, currency: p.currency, provider: cash, payableAccount: "vendor_payable", gross: fromVendor, wht: whtVendor }), kind: "sent:vendor" });
    if (fromOrganiser > 0) await post(c, { ...J.payoutSent({ payoutId, orgId: p.organisation_id, currency: p.currency, provider: cash, payableAccount: "organiser_payable", gross: fromOrganiser, wht: p.tax_withheld - whtVendor }), kind: "sent:organiser" });
    await c.query("update public.payouts set status = 'paid', provider_reference = $2 where id = $1", [payoutId, res.providerReference]);
    const n = (await one<{ n: number }>(c, "select nextval('public.invoice_number_seq')::int as n"))!.n;
    await c.query(`insert into public.invoices (number, organisation_id, kind, source_type, source_id, currency, subtotal, tax_total, total) values ($1, $2, 'payout_statement', 'payout', $3, $4, $5, $6, $7)`,
      [`PS-${String(n).padStart(6, "0")}`, p.organisation_id, payoutId, p.currency, p.gross, p.tax_withheld, p.net]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, organisation_id, detail) values ($1, 'payout.sent', 'payout', $2, $3, $4)", [uid, payoutId, p.organisation_id, JSON.stringify({ net: p.net, ref: res.providerReference })]);
    return "paid";
  }));
}

// Refunds -------------------------------------------------------------------
export const refundQueue = () =>
  asService((c) => many<{ id: string; amount: number; fee_refunded: number; currency: string; reason: string; status: string; requested_by: string | null; created_at: Date; target: string }>(c,
    `select r.id, r.amount, r.fee_refunded, r.currency, r.reason, r.status, r.requested_by, r.created_at, coalesce(b.reference, o.reference) as target
       from public.refunds r left join public.bookings b on b.id = r.booking_id left join public.ticket_orders o on o.id = r.ticket_order_id
      where r.status in ('requested', 'awaiting_approval', 'approved', 'failed') order by r.created_at`));

/** Approve (if needed) and process a refund to the original payment method. */
export function processRefund(uid: string, refundId: string) {
  return attempt(() => asService(async (c) => {
    await requireStaff(c, uid, ["finance", "support"]);
    const r = await one<{ id: string; amount: number; fee_refunded: number; currency: string; status: string; requested_by: string | null; booking_id: string | null; ticket_order_id: string | null;
      provider: string; provider_reference: string; receipt_number: string | null; org: string | null; booking_status: string | null }>(c,
      `select r.*, p.provider, p.provider_reference, p.receipt_number, coalesce(b.organisation_id, e.organisation_id) as org, b.status::text as booking_status
         from public.refunds r join public.payments p on p.id = r.payment_id left join public.bookings b on b.id = r.booking_id
         left join public.ticket_orders o on o.id = r.ticket_order_id left join public.public_events e on e.id = o.event_id where r.id = $1 for update of r`, [refundId]);
    if (!r || !["requested", "awaiting_approval", "approved", "failed"].includes(r.status)) throw new Error("Refund is not open.");
    if (r.status === "awaiting_approval" && r.requested_by === uid) throw new Error("A different person must approve this refund.");
    if (r.status !== "approved") {
      await c.query("update public.refunds set status = 'approved', approved_by = case when requested_by is distinct from $2 then $2::uuid else null end where id = $1", [refundId, uid]);
      // Liability moves to refunds_payable. Before completion booking funds are still held.
      const from = r.ticket_order_id ? "organiser_payable" : r.booking_status === "completed" ? "vendor_payable" : "customer_funds_held";
      const already = await one(c, "select 1 from public.ledger_journals where source_type = 'refund' and source_id = $1 and posting_kind = 'approved'", [refundId]);
      if (!already) await post(c, J.refundApproved({ refundId, currency: r.currency, fromAccount: from, orgId: r.org ?? undefined, amount: r.amount - r.fee_refunded, feeRefund: r.fee_refunded }));
    }
    const provider = providerById(r.provider);
    if (!provider) throw new Error("Payment provider unavailable for refunds.");
    const res = await provider.refund({ providerReference: r.provider_reference, receiptNumber: r.receipt_number ?? undefined, amount: r.amount, currency: r.currency, reason: "Refund" });
    if (res.status === "succeeded") {
      await post(c, J.refundPaid({ refundId, currency: r.currency, provider: r.provider === "sandbox" ? "sandbox" : r.provider === "mpesa" ? "mpesa" : "card", amount: r.amount }));
      await c.query("update public.refunds set status = 'succeeded', provider_reference = $2 where id = $1", [refundId, res.providerReference]);
      if (r.ticket_order_id) {
        await c.query("update public.tickets set status = 'refunded' where order_id = $1 and status = 'valid'", [r.ticket_order_id]);
        await c.query("update public.ticket_orders set status = 'refunded' where id = $1", [r.ticket_order_id]);
      }
    } else {
      await c.query("update public.refunds set status = $2, provider_reference = $3, failure_reason = $4 where id = $1", [refundId, res.status === "pending" ? "processing" : "failed", res.providerReference, res.reason ?? null]);
    }
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, detail) values ($1, 'refund.processed', 'refund', $2, $3)", [uid, refundId, JSON.stringify({ status: res.status })]);
    return res.status;
  }));
}

/** Organiser cancels an event: sales stop and every paid order gets a full refund record (bulk job). */
export function cancelEventAndRefund(uid: string, eventId: string) {
  return attempt(() => asService(async (c) => {
    const ok = await one(c, "select 1 from public.public_events e join public.memberships m on m.organisation_id = e.organisation_id where e.id = $1 and m.user_id = $2 and m.role in ('owner', 'admin')", [eventId, uid]);
    if (!ok) throw new Error("Only owners and admins can cancel an event.");
    await c.query("update public.public_events set status = 'cancelled', sales_paused = true where id = $1", [eventId]);
    const orders = await many<{ id: string; total: number; fee_total: number; currency: string; payment_id: string | null }>(c,
      `select o.id, o.total, o.fee_total, o.currency, (select p.id from public.payments p join public.payment_intents i on i.id = p.intent_id where i.ticket_order_id = o.id limit 1) as payment_id
         from public.ticket_orders o where o.event_id = $1 and o.status = 'fulfilled'`, [eventId]);
    let created = 0;
    for (const o of orders) {
      if (o.total === 0 || !o.payment_id) {
        await c.query("update public.tickets set status = 'revoked' where order_id = $1 and status = 'valid'", [o.id]);
        continue;
      }
      const exists = await one(c, "select 1 from public.refunds where ticket_order_id = $1", [o.id]);
      if (exists) continue;
      await c.query("insert into public.refunds (payment_id, ticket_order_id, amount, fee_refunded, currency, reason, status, requested_by) values ($1, $2, $3, $4, $5, 'Event cancelled', 'approved', $6)",
        [o.payment_id, o.id, o.total, o.fee_total, o.currency, uid]);
      created++;
    }
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, detail) values ($1, 'event.cancelled', 'public_event', $2, $3)", [uid, eventId, JSON.stringify({ refunds: created })]);
    return created;
  }));
}

// Reconciliation ------------------------------------------------------------
export function importStatement(uid: string, p: { provider: string; date: string; fileName: string; csv: string }) {
  return attempt(() => asService(async (c) => {
    await requireStaff(c, uid, ["finance"]);
    const rows = parseStatementCsv(p.csv);
    const records = await many<{ id: string; reference: string; amount: number; kind: "payment" | "payout" }>(c,
      `select id::text, coalesce(receipt_number, provider_reference) as reference, amount, 'payment' as kind from public.payments where provider = $1 and created_at::date = $2::date
       union all select id::text, provider_reference, net, 'payout' from public.payouts where provider_reference is not null and updated_at::date = $2::date`, [p.provider, p.date]);
    const result = reconcile(rows, records);
    const imp = await one<{ id: string }>(c, "insert into public.reconciliation_imports (provider, statement_date, file_name, row_count, imported_by) values ($1, $2, $3, $4, $5) returning id", [p.provider, p.date, p.fileName, rows.length, uid]);
    for (const m of result.matches) {
      await c.query("insert into public.reconciliation_matches (import_id, statement_reference, payment_id, payout_id, amount) values ($1, $2, $3, $4, $5)",
        [imp!.id, m.reference, m.kind === "payment" ? m.recordId : null, m.kind === "payout" ? m.recordId : null, m.amount]);
    }
    for (const x of result.exceptions) {
      await c.query("insert into public.reconciliation_exceptions (import_id, statement_reference, amount, reason, detail) values ($1, $2, $3, $4, $5)", [imp!.id, x.reference, x.amount, x.reason, JSON.stringify(x.detail ?? {})]);
    }
    return { matched: result.matches.length, exceptions: result.exceptions.length };
  }));
}

export const reconExceptions = () =>
  asService((c) => many<{ id: string; statement_reference: string; amount: number | null; reason: string; provider: string; statement_date: string }>(c,
    `select x.id, x.statement_reference, x.amount, x.reason, i.provider, i.statement_date::text from public.reconciliation_exceptions x join public.reconciliation_imports i on i.id = x.import_id
      where x.resolved_at is null order by i.statement_date desc`));

export function resolveException(uid: string, id: string, resolution: string) {
  return attempt(() => asService(async (c) => {
    await requireStaff(c, uid, ["finance"]);
    await c.query("update public.reconciliation_exceptions set resolved_at = now(), resolved_by = $2, resolution = $3 where id = $1", [id, uid, resolution]);
  }));
}
