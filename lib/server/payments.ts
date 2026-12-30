import "server-only";
import { brandCols } from "./ticket-branding";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { computeFee } from "@/modules/fees/engine";
import * as J from "@/modules/ledger/postings";
import { DarajaProvider, darajaConfigFromEnv } from "@/modules/payments/providers/mpesa";
import { PaystackProvider, paystackConfigFromEnv } from "@/modules/payments/providers/paystack";
import { SandboxProvider, type SandboxOutcome, type SandboxStore } from "@/modules/payments/providers/sandbox";
import type { PaymentProvider, ProviderStatus, RawWebhook } from "@/modules/payments/types";
import { activeRule, vatOnFee, type TaxRule } from "@/modules/tax/engine";
import { asService, many, one } from "./db";
import { issueTicketCredentials } from "./ticketing";
import { sendNotification } from "./notify";
import { site } from "@/config/site";

/** Base URL for callbacks and redirects. */
export const appUrl = () => (process.env.APP_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

const sandboxStore: SandboxStore = {
  create: (ref, amount, currency) => asService((c) => c.query("insert into private.sandbox_charges (reference, amount, currency) values ($1, $2, $3)", [ref, amount, currency]).then(() => {})),
  setOutcome: (ref, outcome) => asService((c) => c.query("update private.sandbox_charges set outcome = $2 where reference = $1 and outcome is null", [ref, outcome]).then(() => {})),
  get: (ref) => asService((c) => one<{ amount: number; currency: string; outcome: SandboxOutcome | null }>(c, "select amount, currency, outcome from private.sandbox_charges where reference = $1", [ref])).then((r) => r ?? null),
};

export const sandboxAllowed = () => process.env.APP_ENVIRONMENT !== "production";

/**
 * M-Pesa goes direct to Safaricom (Daraja) when that is configured; otherwise, if Paystack is set up, through
 * Paystack's M-Pesa (mobile money) checkout, so the option always sends a real prompt. Paystack opens on the
 * chosen channel. The built-in simulator is used only when neither is configured, outside production.
 */
export const mpesaViaPaystack = () => !darajaConfigFromEnv() && !!paystackConfigFromEnv();

export function providerFor(method: "mpesa" | "card"): PaymentProvider | null {
  if (method === "mpesa") {
    const cfg = darajaConfigFromEnv();
    if (cfg) return new DarajaProvider(cfg);
    const ps = paystackConfigFromEnv();
    if (ps) return new PaystackProvider({ ...ps, channels: ["mobile_money"] });
  }
  if (method === "card") {
    const cfg = paystackConfigFromEnv();
    if (cfg) return new PaystackProvider(cfg);
  }
  return sandboxAllowed() ? new SandboxProvider("sandbox", sandboxStore, appUrl()) : null;
}

export function providerById(id: string): PaymentProvider | null {
  if (id === "mpesa") {
    const cfg = darajaConfigFromEnv();
    return cfg ? new DarajaProvider(cfg) : null;
  }
  if (id === "paystack") {
    const cfg = paystackConfigFromEnv();
    return cfg ? new PaystackProvider(cfg) : null;
  }
  if (id === "sandbox" && sandboxAllowed()) return new SandboxProvider("sandbox", sandboxStore, appUrl());
  return null;
}

export const simulateSandbox = (ref: string, outcome: SandboxOutcome) => sandboxStore.setOutcome(ref, outcome);

type Target = { ticketOrderId: string } | { bookingId: string; scheduleItemId: string } | { subscriptionInvoiceId: string } | { promotionOrderId: string };

export type StartResult =
  | { ok: true; intentId: string; reference: string; next: "await_phone" | "redirect" | "done"; redirectUrl?: string; sandbox: boolean }
  | { ok: false; message: string };

/** Create (or reuse, by idempotency key) a payment intent and ask the provider to charge. */
export async function startPayment(p: { uid: string | null; target: Target; method: "mpesa" | "card"; phone?: string; email?: string; idempotencyKey: string; returnPath: string }): Promise<StartResult> {
  const provider = providerFor(p.method);
  if (!provider) return { ok: false, message: p.method === "card" ? "Card payments are not available yet." : "M-Pesa is not configured yet." };

  const intent = await asService(async (c) => {
    const existing = await one<{ id: string; status: string; provider_reference: string | null }>(c, "select id, status, provider_reference from public.payment_intents where idempotency_key = $1", [p.idempotencyKey]);
    if (existing) return { ...existing, amount: 0, currency: "", reference: "", email: undefined as string | undefined, reused: true };
    let amount: number, currency: string, reference: string;
    let email = p.email || undefined;
    if ("ticketOrderId" in p.target) {
      const o = await one<{ total: number; currency: string; status: string; reference: string; hold_expires_at: Date; buyer_email: string }>(
        c, "select total, currency, status, reference, hold_expires_at, buyer_email from public.ticket_orders where id = $1 for update", [p.target.ticketOrderId]);
      if (!o) throw new Error("Order not found");
      if (o.status !== "awaiting_payment") throw new Error(o.status === "fulfilled" ? "This order is already paid." : "This order can no longer be paid. Start again.");
      if (o.hold_expires_at.getTime() < Date.now()) throw new Error("Your tickets were released because time ran out. Start again.");
      ({ total: amount, currency, reference } = o);
      email = email ?? o.buyer_email;
    } else if ("subscriptionInvoiceId" in p.target || "promotionOrderId" in p.target) {
      const sub = "subscriptionInvoiceId" in p.target;
      const inv = await one<{ amount: number; currency: string; status: string; org: string }>(c,
        sub ? "select amount, currency, status, organisation_id as org from public.subscription_invoices where id = $1 for update"
            : "select amount, currency, status, organisation_id as org from public.promotion_orders where id = $1 for update",
        [sub ? (p.target as { subscriptionInvoiceId: string }).subscriptionInvoiceId : (p.target as { promotionOrderId: string }).promotionOrderId]);
      if (!inv) throw new Error("Invoice not found");
      if (inv.status !== "open") throw new Error(inv.status === "paid" ? "This has already been paid." : "This invoice is no longer open.");
      const member = await one(c, "select 1 from public.memberships where organisation_id = $1 and user_id = $2 and role in ('owner', 'admin')", [inv.org, p.uid]);
      if (!member) throw new Error("Only owners and admins can pay for the organisation.");
      ({ amount, currency } = inv);
      reference = (sub ? "PLAN-" : "PROMO-") + (sub ? (p.target as { subscriptionInvoiceId: string }).subscriptionInvoiceId : (p.target as { promotionOrderId: string }).promotionOrderId).slice(0, 8).toUpperCase();
    } else {
      const s = await one<{ amount: number; currency: string; paid_at: Date | null; reference: string; customer_id: string; status: string }>(
        c, `select s.amount, b.currency, s.paid_at, b.reference, b.customer_id, b.status::text as status from public.payment_schedule_items s join public.bookings b on b.id = s.booking_id
            where s.id = $1 and b.id = $2 for update`, [p.target.scheduleItemId, p.target.bookingId]);
      if (!s) throw new Error("Payment not found");
      if (s.customer_id !== p.uid) throw new Error("Only the customer can pay this booking.");
      if (s.paid_at) throw new Error("This payment has already been made.");
      if (!["pending_payment", "confirmed", "in_service"].includes(s.status)) throw new Error("This booking is not open for payment.");
      ({ amount, currency, reference } = s);
    }
    const row = await one<{ id: string }>(
      c,
      `insert into public.payment_intents (ticket_order_id, booking_group_id, booking_id, schedule_item_id, payer_id, amount, currency, method, provider, idempotency_key, phone, subscription_invoice_id, promotion_order_id)
       values ($1, (select booking_group_id from public.bookings where id = $2), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
      [
        "ticketOrderId" in p.target ? p.target.ticketOrderId : null,
        "bookingId" in p.target ? p.target.bookingId : null,
        "scheduleItemId" in p.target ? p.target.scheduleItemId : null,
        p.uid, amount, currency, p.method, provider.id, p.idempotencyKey, p.phone ?? null,
        "subscriptionInvoiceId" in p.target ? p.target.subscriptionInvoiceId : null,
        "promotionOrderId" in p.target ? p.target.promotionOrderId : null,
      ],
    );
    return { id: row!.id, status: "created", provider_reference: null as string | null, amount, currency, reference, email, reused: false };
  }).catch((e: Error) => ({ error: e.message }));

  if ("error" in intent) return { ok: false, message: intent.error };
  if (intent.reused && intent.provider_reference) {
    return { ok: true, intentId: intent.id, reference: intent.provider_reference, next: "await_phone", sandbox: provider.isSandbox };
  }
  try {
    const handle = await provider.createCharge({
      intentId: intent.id, amount: intent.amount, currency: intent.currency, method: p.method, phone: p.phone, email: intent.email,
      accountReference: intent.reference, description: site.handle,
      callbackUrl: `${appUrl()}/api/payments/webhook/${provider.id}/${provider.id === "mpesa" ? process.env.MPESA_CALLBACK_SECRET : provider.id === "paystack" ? "events" : "sandbox"}`,
      returnUrl: `${appUrl()}${p.returnPath}`,
    });
    await asService((c) => c.query("update public.payment_intents set status = 'pending', provider_reference = $2 where id = $1", [intent.id, handle.providerReference]));
    return {
      ok: true, intentId: intent.id, reference: handle.providerReference, sandbox: provider.isSandbox,
      next: handle.next.kind === "redirect" ? "redirect" : "await_phone",
      redirectUrl: handle.next.kind === "redirect" ? handle.next.url : undefined,
    };
  } catch (e) {
    await asService((c) => c.query("update public.payment_intents set status = 'failed', failure_reason = $2 where id = $1", [intent.id, (e as Error).message]));
    return { ok: false, message: (e as Error).message };
  }
}

async function taxRules(c: PoolClient): Promise<TaxRule[]> {
  return many<TaxRule>(c, `select country_code as "countryCode", kind, applies_to as "appliesTo", rate_bps as "rateBps", active, effective_from::text as "effectiveFrom", effective_to::text as "effectiveTo" from public.tax_rules`);
}

async function postJournal(c: PoolClient, j: J.Journal) {
  await c.query("select public.post_journal($1, $2, $3, $4, $5::jsonb)", [j.sourceType, j.sourceId, j.kind, j.memo, JSON.stringify(j.entries)]);
}

export type ConfirmOutcome = "succeeded" | "already_processed" | "pending" | "failed" | "refund_required" | "not_found";

/**
 * Authoritative confirmation: always asks the provider (status query) before marking a
 * payment successful. Exactly-once: UNIQUE (provider, provider_reference) on payments and
 * UNIQUE journal keys. Safe to call any number of times, from callbacks or polling.
 */
export async function confirmIntent(by: { intentId?: string; provider?: string; reference?: string }): Promise<ConfirmOutcome> {
  const intent = await asService((c) =>
    by.intentId
      ? one<IntentRow>(c, intentSql + " where i.id = $1", [by.intentId])
      : one<IntentRow>(c, intentSql + " where i.provider = $1 and i.provider_reference = $2", [by.provider, by.reference]),
  );
  if (!intent || !intent.provider_reference) return "not_found";
  if (intent.status === "succeeded") return "already_processed";
  const provider = providerById(intent.provider);
  if (!provider) return "pending";
  let status: ProviderStatus;
  try {
    status = await provider.queryStatus(intent.provider_reference);
  } catch {
    return "pending";
  }
  if (status.status === "pending") return "pending";
  if (status.status !== "succeeded") {
    await asService((c) => c.query("update public.payment_intents set status = $2, failure_reason = $3 where id = $1 and status in ('created', 'pending')", [intent.id, status.status, status.reason ?? null]));
    return "failed";
  }
  if (status.amount !== undefined && status.amount < intent.amount) {
    await asService((c) => c.query("update public.payment_intents set failure_reason = 'amount mismatch — needs finance review' where id = $1", [intent.id]));
    return "pending";
  }
  return applySuccess(intent, provider.id, status);
}

type IntentRow = {
  id: string; amount: number; currency: string; provider: string; provider_reference: string | null; status: string; payer_id: string | null;
  ticket_order_id: string | null; booking_id: string | null; schedule_item_id: string | null;
  subscription_invoice_id: string | null; promotion_order_id: string | null;
};
const intentSql = "select i.id, i.amount, i.currency, i.provider, i.provider_reference, i.status, i.payer_id, i.ticket_order_id, i.booking_id, i.schedule_item_id, i.subscription_invoice_id, i.promotion_order_id from public.payment_intents i";

async function applySuccess(intent: IntentRow, providerId: string, status: ProviderStatus): Promise<ConfirmOutcome> {
  const cashProvider = providerId === "mpesa" ? "mpesa" : providerId === "sandbox" ? "sandbox" : "card";
  let notify: (() => Promise<unknown>) | null = null;
  const outcome = await asService(async (c) => {
    await c.query("select id from public.payment_intents where id = $1 for update", [intent.id]);
    const ins = await one<{ id: string }>(
      c,
      `insert into public.payments (intent_id, provider, provider_reference, receipt_number, amount, currency, status, psp_fee, confirmed_via)
       values ($1, $2, $3, $4, $5, $6, 'succeeded', $7, 'status_query') on conflict (provider, provider_reference) do nothing returning id`,
      [intent.id, providerId, intent.provider_reference, status.receiptNumber ?? null, intent.amount, intent.currency, status.pspFee ?? 0],
    );
    if (!ins) return "already_processed" as const;
    await c.query("update public.payment_intents set status = 'succeeded' where id = $1", [intent.id]);
    if (status.pspFee) await postJournal(c, J.pspFee({ paymentId: ins.id, currency: intent.currency, provider: cashProvider, amount: status.pspFee }));

    if (intent.ticket_order_id) {
      const o = await one<{ id: string; event_id: string; org: string; country: string; face_total: number; fee_total: number; discount_total: number; total: number; fee_rule: { model: string; fee_bps: number }; buyer_email: string; buyer_id: string | null; buyer_name: string; reference: string; title: string; ticket_bg: string | null; ticket_accent: string | null; ticket_message: string; logo: string | null; starts_at: Date; venue_name: string; timezone: string }>(
        c, `select o.id, o.event_id, e.organisation_id as org, e.country_code as country, o.face_total, o.fee_total, o.discount_total, o.total, o.fee_rule,
                   o.buyer_email, o.buyer_id, o.buyer_name, o.reference, e.title, ${await brandCols(c)}, e.starts_at, e.venue_name, e.timezone,
                   (select m.id::text from public.media_assets m where m.event_id = e.id and m.gallery = 'ticket_logo' and m.storage_path <> 'pending' limit 1) as logo
              from public.ticket_orders o join public.public_events e on e.id = o.event_id where o.id = $1`, [intent.ticket_order_id]);
      await c.query("savepoint fulfil");
      try {
        await c.query("select public.fulfil_ticket_order($1)", [o!.id]);
        await c.query("release savepoint fulfil");
      } catch (e) {
        await c.query("rollback to savepoint fulfil");
        if (!String((e as Error).message).includes("refund_required")) throw e;
        // Late success after hold expiry with no inventory left: automatic refund (D3).
        await c.query("update public.ticket_orders set status = 'paid', paid_at = now() where id = $1", [o!.id]);
        await postJournal(c, J.bookingPaymentReceived({ paymentId: ins.id, currency: intent.currency, provider: cashProvider, amount: intent.amount }));
        const r = await one<{ id: string }>(c, `insert into public.refunds (payment_id, ticket_order_id, amount, currency, reason, status) values ($1, $2, $3, $4, 'Tickets sold out before payment completed', 'approved') returning id`,
          [ins.id, o!.id, intent.amount, intent.currency]);
        await postJournal(c, J.refundApproved({ refundId: r!.id, currency: intent.currency, fromAccount: "customer_funds_held", amount: intent.amount, feeRefund: 0 }));
        await c.query("insert into public.audit_logs (action, entity_type, entity_id, detail) values ('order.late_payment_refund', 'ticket_order', $1, '{}')", [o!.id]);
        return "refund_required" as const;
      }
      const absorbed = o!.fee_rule.model === "organiser_absorbs" ? computeFee(o!.face_total - o!.discount_total, { pctBps: o!.fee_rule.fee_bps, fixedAmount: 0 }) : 0;
      const vat = vatOnFee(o!.fee_total + absorbed, activeRule(await taxRules(c), o!.country, "vat", "platform_fees"));
      await postJournal(c, J.ticketSale({
        orderId: o!.id, orgId: o!.org, currency: intent.currency, provider: cashProvider, collected: intent.amount,
        face: o!.face_total, buyerFee: o!.fee_total, discount: o!.discount_total, absorbedFee: absorbed, vatOnFee: vat,
      }));
      await issueTicketCredentials(c, o!.id);
      const order = o!;
      notify = () => sendNotification({ to: order.buyer_email, userId: order.buyer_id, templateKey: "tickets_issued.email", vars: {
        name: order.buyer_name, event: order.title, reference: order.reference, url: `${appUrl()}/account/tickets`,
        when: new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: order.timezone }).format(order.starts_at), venue: order.venue_name,
        brand_bg: order.ticket_bg, brand_accent: order.ticket_accent, brand_message: order.ticket_message, brand_logo: order.logo ? `${appUrl()}/media/${order.logo}` : null,
      } });
      return "succeeded" as const;
    }

    if (intent.subscription_invoice_id || intent.promotion_order_id) {
      const sub = Boolean(intent.subscription_invoice_id);
      const sourceId = (intent.subscription_invoice_id ?? intent.promotion_order_id)!;
      const country = (await one<{ cc: string }>(c, `select o.country_code as cc from public.organisations o join public.${sub ? "subscription_invoices" : "promotion_orders"} x on x.organisation_id = o.id where x.id = $1`, [sourceId]))?.cc ?? "KE";
      const vat = vatOnFee(intent.amount, activeRule(await taxRules(c), country, "vat", "platform_fees"));
      await postJournal(c, J.platformSale({ kind: sub ? "subscription" : "promotion", sourceId, currency: intent.currency, provider: cashProvider, amount: intent.amount, vat }));
      await c.query(sub ? "select private.apply_subscription_invoice($1)" : "select private.apply_promotion_order($1)", [sourceId]);
      return "succeeded" as const;
    }

    if (intent.booking_id && intent.schedule_item_id) {
      await postJournal(c, J.bookingPaymentReceived({ paymentId: ins.id, currency: intent.currency, provider: cashProvider, amount: intent.amount }));
      await c.query("update public.payment_schedule_items set paid_at = now() where id = $1 and paid_at is null", [intent.schedule_item_id]);
      const b = await one<{ id: string; status: string; total: number; amount_paid: number; deposit_amount: number; organisation_id: string; reference: string; customer_id: string; vendor: string; service_date: string | null; is_verified: boolean }>(
        c, `update public.bookings set amount_paid = amount_paid + $2 where id = $1
            returning id, status::text, total, amount_paid, deposit_amount, organisation_id, reference, customer_id, service_date::text,
              (select name from public.organisations where id = organisation_id) as vendor,
              coalesce((select verification_level not in ('registered', 'profile_complete') from public.vendor_profiles where organisation_id = bookings.organisation_id), false) as is_verified`,
        [intent.booking_id, intent.amount]);
      const paymentState = b!.amount_paid >= b!.total ? "paid" : b!.amount_paid >= b!.deposit_amount ? (b!.amount_paid === b!.deposit_amount ? "deposit_paid" : "partially_paid") : "partially_paid";
      await c.query("update public.bookings set payment_state = $2 where id = $1", [b!.id, paymentState]);
      if (b!.status === "pending_payment" && b!.amount_paid >= b!.deposit_amount) {
        await c.query("update public.bookings set status = 'confirmed' where id = $1", [b!.id]);
        const pct = Number((await one<{ v: number }>(c, "select public.setting_int('deposit_release_pct') as v"))?.v ?? 0);
        if (pct > 0 && b!.is_verified) {
          await postJournal(c, J.depositRelease({ bookingId: b!.id, orgId: b!.organisation_id, currency: intent.currency, amount: Math.floor((b!.deposit_amount * pct) / 100) }));
        }
        const bk = b!;
        const email = (await one<{ email: string }>(c, "select email from public.profiles where id = $1", [bk.customer_id]))?.email;
        if (email) {
          notify = () => sendNotification({ to: email, userId: bk.customer_id, templateKey: "booking_confirmed.email", vars: {
            name: email.split("@")[0], vendor: bk.vendor, reference: bk.reference, date: bk.service_date ?? "", total: `${intent.currency} ${(bk.total / 100).toLocaleString("en")}`,
            paid: `${intent.currency} ${(bk.amount_paid / 100).toLocaleString("en")}`, next_due: bk.amount_paid >= bk.total ? "none" : "see your booking", url: `${appUrl()}/account/bookings` } });
        }
      }
      return "succeeded" as const;
    }
    return "succeeded" as const;
  });
  if (notify) await (notify as () => Promise<unknown>)().catch(() => {});
  return outcome;
}

/** Webhook entry point: store raw first, verify, then confirm via status query. */
export async function handleWebhook(providerId: string, raw: RawWebhook) {
  const stored = await asService((c) =>
    one<{ id: number }>(c, "insert into public.payment_webhook_events (provider, headers, body) values ($1, $2, $3) returning id", [providerId, JSON.stringify(raw.headers), raw.body]),
  );
  const provider = providerById(providerId);
  if (!provider) {
    await asService((c) => c.query("update public.payment_webhook_events set processed_at = now(), outcome = 'rejected', error = 'unknown provider' where id = $1", [stored!.id]));
    return { status: 404 };
  }
  try {
    const ev = await provider.parseWebhook(raw);
    if (ev.signatureValid === false) {
      await asService((c) => c.query("update public.payment_webhook_events set processed_at = now(), signature_valid = false, outcome = 'rejected' where id = $1", [stored!.id]));
      return { status: 401 };
    }
    const outcome = await confirmIntent({ provider: provider.id, reference: ev.providerReference });
    await asService((c) => c.query("update public.payment_webhook_events set processed_at = now(), signature_valid = $2, outcome = $3 where id = $1", [stored!.id, ev.signatureValid, outcome]));
    return { status: 200 };
  } catch (e) {
    await asService((c) => c.query("update public.payment_webhook_events set processed_at = now(), outcome = 'error', error = $2 where id = $1", [stored!.id, (e as Error).message]));
    return { status: 400 };
  }
}

export const newIdempotencyKey = () => randomUUID();
