import { createHmac, timingSafeEqual } from "node:crypto";
import type { ChargeHandle, ChargeInput, PaymentProvider, ProviderEvent, ProviderStatus, RawWebhook, RefundHandle, RefundInput } from "../types";

/**
 * Paystack adapter for card payments (hosted checkout). Built against Paystack's public
 * API: transaction/initialize, transaction/verify, refund, and HMAC-SHA512 signed webhooks.
 * Amounts are in the currency's subunit (KES cents), the same minor units the platform uses.
 *
 * A payment is only marked successful after transaction/verify confirms it (the webhook
 * only triggers that check), so a forged or replayed webhook cannot mark anything paid.
 */
export type PaystackConfig = { secretKey: string; baseUrl: string; channels: string[] };

export function paystackConfigFromEnv(): PaystackConfig | null {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || !/^sk_(test|live)_/.test(key)) return null;
  return {
    secretKey: key,
    baseUrl: (process.env.PAYSTACK_BASE_URL ?? "https://api.paystack.co").replace(/\/$/, ""),
    channels: (process.env.PAYSTACK_CHANNELS ?? "card").split(",").map((s) => s.trim()).filter(Boolean),
  };
}

/** Our reference for a payment intent (Paystack references allow letters, digits, - . =). */
export const paystackReference = (intentId: string) => `AA-${intentId}`;

type Api<T> = { status: boolean; message: string; data: T };

// Paystack reports a payment the buyer hasn't finished yet as "abandoned", including while they are still
// on its checkout page, and it can still succeed afterwards. So it stays pending here: the ticket hold's own
// expiry ends the order, and a payment that lands after the hold has gone is refunded automatically.
const statusMap: Record<string, ProviderStatus["status"]> = {
  success: "succeeded", failed: "failed", abandoned: "pending", reversed: "reversed",
  ongoing: "pending", pending: "pending", processing: "pending", queued: "pending",
};

export class PaystackProvider implements PaymentProvider {
  readonly id = "paystack";
  readonly isSandbox: boolean;

  constructor(private cfg: PaystackConfig, private fetcher: typeof fetch = fetch) {
    this.isSandbox = cfg.secretKey.startsWith("sk_test_");
  }

  private async call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<{ ok: boolean; status: number; json: Api<T> }> {
    const r = await this.fetcher(`${this.cfg.baseUrl}${path}`, {
      method: init?.method ?? "GET",
      headers: { Authorization: `Bearer ${this.cfg.secretKey}`, "Content-Type": "application/json" },
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
    const json = (await r.json().catch(() => ({ status: false, message: `Paystack returned ${r.status}`, data: null }))) as Api<T>;
    return { ok: r.ok, status: r.status, json };
  }

  async createCharge(input: ChargeInput): Promise<ChargeHandle> {
    if (!input.email) throw new Error("An email address is needed to pay by card.");
    if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error("Invalid amount");
    const reference = paystackReference(input.intentId);
    const r = await this.call<{ authorization_url: string; reference: string }>("/transaction/initialize", {
      method: "POST",
      body: {
        email: input.email, amount: input.amount, currency: input.currency, reference,
        callback_url: input.returnUrl, channels: this.cfg.channels,
        metadata: { intent_id: input.intentId, account_reference: input.accountReference, custom_fields: [{ display_name: "Reference", variable_name: "reference", value: input.accountReference }] },
      },
    });
    if (!r.ok || !r.json.status || !r.json.data?.authorization_url) throw new Error(r.json.message || "Card payment could not be started");
    return { providerReference: r.json.data.reference ?? reference, next: { kind: "redirect", url: r.json.data.authorization_url } };
  }

  async queryStatus(ref: string): Promise<ProviderStatus> {
    const r = await this.call<{ status: string; amount: number; currency: string; fees: number | null; id: number; gateway_response?: string }>(`/transaction/verify/${encodeURIComponent(ref)}`);
    if (r.status === 404 || (!r.json.status && /not found/i.test(r.json.message))) return { status: "pending" };
    if (!r.ok || !r.json.status || !r.json.data) throw new Error(r.json.message || "Paystack verify failed");
    const d = r.json.data;
    const status = statusMap[d.status] ?? "pending";
    return {
      status, amount: d.amount, currency: d.currency, receiptNumber: String(d.id),
      pspFee: status === "succeeded" && d.fees ? d.fees : undefined,
      reason: status === "succeeded" ? undefined : d.gateway_response,
    };
  }

  async parseWebhook(req: RawWebhook): Promise<ProviderEvent> {
    const sig = req.headers["x-paystack-signature"] ?? "";
    const expected = createHmac("sha512", this.cfg.secretKey).update(req.body).digest("hex");
    const signatureValid = sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
    const j = JSON.parse(req.body) as { event?: string; data?: { reference?: string; status?: string; amount?: number; id?: number } };
    if (!j.data?.reference) throw new Error("Not a transaction event");
    return {
      providerReference: j.data.reference,
      claimedStatus: j.event === "charge.success" ? "succeeded" : statusMap[j.data.status ?? ""] ?? "pending",
      receiptNumber: j.data.id ? String(j.data.id) : undefined,
      amount: j.data.amount,
      signatureValid,
    };
  }

  async refund(input: RefundInput): Promise<RefundHandle> {
    const r = await this.call<{ id: number; status: string }>("/refund", { method: "POST", body: { transaction: input.providerReference, amount: input.amount, merchant_note: input.reason.slice(0, 200) } });
    if (!r.ok || !r.json.status || !r.json.data) return { providerReference: `failed-${input.providerReference}`, status: "failed", reason: r.json.message };
    return { providerReference: String(r.json.data.id), status: r.json.data.status === "processed" ? "succeeded" : "pending" };
  }
}
