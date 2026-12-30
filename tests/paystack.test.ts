import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { PaystackProvider, paystackReference } from "@/modules/payments/providers/paystack";

const cfg = { secretKey: "sk_test_abc123", baseUrl: "https://api.paystack.co", channels: ["card"] };
type Call = { url: string; init: RequestInit };
function fake(responses: Record<string, { status?: number; body: unknown }>) {
  const calls: Call[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const key = Object.keys(responses).find((k) => url.includes(k))!;
    const r = responses[key]!;
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200 });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe("Paystack adapter", () => {
  it("initialises a hosted card payment in minor units with our reference", async () => {
    const { f, calls } = fake({ "/transaction/initialize": { body: { status: true, message: "ok", data: { authorization_url: "https://checkout.paystack.com/x", reference: "AA-i1" } } } });
    const p = new PaystackProvider(cfg, f);
    const h = await p.createCharge({ intentId: "i1", amount: 212_000, currency: "KES", method: "card", email: "a@b.co", accountReference: "TKT-1", description: "x", callbackUrl: "", returnUrl: "https://site/pay/1" });
    expect(h).toEqual({ providerReference: "AA-i1", next: { kind: "redirect", url: "https://checkout.paystack.com/x" } });
    const body = JSON.parse(String(calls[0]!.init.body));
    expect(body).toMatchObject({ email: "a@b.co", amount: 212_000, currency: "KES", reference: paystackReference("i1"), callback_url: "https://site/pay/1", channels: ["card"] });
    expect((calls[0]!.init.headers as Record<string, string>).Authorization).toBe("Bearer sk_test_abc123");
    expect(p.isSandbox).toBe(true);
  });

  it("needs an email", async () => {
    const p = new PaystackProvider(cfg, fake({}).f);
    await expect(p.createCharge({ intentId: "i", amount: 100, currency: "KES", method: "card", accountReference: "r", description: "d", callbackUrl: "", returnUrl: "" })).rejects.toThrow(/email/);
  });

  it("verifies status and maps fees and outcomes", async () => {
    const ok = new PaystackProvider(cfg, fake({ "/transaction/verify/": { body: { status: true, message: "ok", data: { status: "success", amount: 212_000, currency: "KES", fees: 6_360, id: 99 } } } }).f);
    expect(await ok.queryStatus("AA-i1")).toEqual({ status: "succeeded", amount: 212_000, currency: "KES", receiptNumber: "99", pspFee: 6_360, reason: undefined });
    const ab = new PaystackProvider(cfg, fake({ "/transaction/verify/": { body: { status: true, message: "ok", data: { status: "abandoned", amount: 1, currency: "KES", fees: null, id: 1, gateway_response: "Abandoned" } } } }).f);
    expect((await ab.queryStatus("x")).status).toBe("pending"); // not finished yet, not cancelled
    const nf = new PaystackProvider(cfg, fake({ "/transaction/verify/": { status: 400, body: { status: false, message: "Transaction reference not found" } } }).f);
    expect((await nf.queryStatus("x")).status).toBe("pending");
  });

  it("checks the webhook signature (HMAC-SHA512 of the raw body)", async () => {
    const p = new PaystackProvider(cfg, fake({}).f);
    const body = JSON.stringify({ event: "charge.success", data: { reference: "AA-i1", status: "success", amount: 100, id: 5 } });
    const sig = createHmac("sha512", cfg.secretKey).update(body).digest("hex");
    expect(await p.parseWebhook({ headers: { "x-paystack-signature": sig }, body })).toMatchObject({ providerReference: "AA-i1", claimedStatus: "succeeded", signatureValid: true });
    expect((await p.parseWebhook({ headers: { "x-paystack-signature": "0".repeat(128) }, body })).signatureValid).toBe(false);
    expect((await p.parseWebhook({ headers: {}, body })).signatureValid).toBe(false);
  });

  it("refunds by transaction reference", async () => {
    const { f, calls } = fake({ "/refund": { body: { status: true, message: "queued", data: { id: 7, status: "pending" } } } });
    const r = await new PaystackProvider(cfg, f).refund({ providerReference: "AA-i1", amount: 5_000, currency: "KES", reason: "Event cancelled" });
    expect(r).toEqual({ providerReference: "7", status: "pending" });
    expect(JSON.parse(String(calls[0]!.init.body))).toMatchObject({ transaction: "AA-i1", amount: 5_000 });
  });
});
