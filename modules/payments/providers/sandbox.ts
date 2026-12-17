import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { ChargeHandle, ChargeInput, PaymentProvider, PayoutHandle, PayoutInput, ProviderEvent, ProviderStatus, RawWebhook, RefundHandle, RefundInput } from "../types";

/**
 * SANDBOX provider — local and preview only. No money moves. The buyer completes a
 * simulated M-Pesa prompt or card page; outcomes are stored server-side and the
 * webhook is HMAC-signed, so the platform's callback, status-query and idempotency
 * paths run exactly as they will with real providers. Refused in production.
 */

export type SandboxOutcome = "succeeded" | "failed" | "cancelled" | "timed_out";

export interface SandboxStore {
  create(ref: string, amount: number, currency: string): Promise<void>;
  setOutcome(ref: string, outcome: SandboxOutcome): Promise<void>;
  get(ref: string): Promise<{ amount: number; currency: string; outcome: SandboxOutcome | null } | null>;
}

export const sandboxSecret = () => process.env.SANDBOX_WEBHOOK_SECRET ?? process.env.SESSION_SECRET ?? "local-sandbox-secret";

export function signSandbox(body: string) {
  return createHmac("sha256", sandboxSecret()).update(body).digest("hex");
}

export class SandboxProvider implements PaymentProvider {
  readonly isSandbox = true;
  constructor(readonly id: "sandbox", private store: SandboxStore, private baseUrl: string) {
    if (process.env.APP_ENVIRONMENT === "production") throw new Error("Sandbox payments are disabled in production");
  }

  async createCharge(input: ChargeInput): Promise<ChargeHandle> {
    const ref = `SBX${input.method === "mpesa" ? "M" : "C"}${randomBytes(6).toString("hex").toUpperCase()}`;
    await this.store.create(ref, input.amount, input.currency);
    if (input.method === "card") return { providerReference: ref, next: { kind: "redirect", url: `${this.baseUrl}/pay/sandbox/${ref}?return=${encodeURIComponent(input.returnUrl)}` } };
    return { providerReference: ref, next: { kind: "await_phone" } };
  }

  async queryStatus(ref: string): Promise<ProviderStatus> {
    const c = await this.store.get(ref);
    if (!c) return { status: "failed", reason: "Unknown reference" };
    if (!c.outcome) return { status: "pending" };
    return {
      status: c.outcome,
      amount: c.amount,
      currency: c.currency,
      receiptNumber: c.outcome === "succeeded" ? `SBX${ref.slice(-8)}` : undefined,
      pspFee: 0,
      reason: c.outcome === "succeeded" ? undefined : `Sandbox: ${c.outcome.replace("_", " ")}`,
    };
  }

  async parseWebhook(req: RawWebhook): Promise<ProviderEvent> {
    const sig = req.headers["x-sandbox-signature"] ?? "";
    const expected = signSandbox(req.body);
    const valid = sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
    const j = JSON.parse(req.body) as { reference: string; outcome: SandboxOutcome; amount?: number };
    return { providerReference: j.reference, claimedStatus: j.outcome, amount: j.amount, signatureValid: valid };
  }

  async refund(input: RefundInput): Promise<RefundHandle> {
    return { providerReference: `SBXR${randomBytes(5).toString("hex").toUpperCase()}`, status: "succeeded" };
  }

  async payout(input: PayoutInput): Promise<PayoutHandle> {
    return { providerReference: `SBXP${randomBytes(5).toString("hex").toUpperCase()}`, status: "succeeded" };
  }
}
