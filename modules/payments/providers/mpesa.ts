import { currencyExponent } from "@/lib/money";
import type { ChargeHandle, ChargeInput, PaymentProvider, ProviderEvent, ProviderStatus, RawWebhook, RefundHandle, RefundInput } from "../types";

/**
 * M-Pesa (Safaricom Daraja) adapter — M-Pesa Express (STK Push) and STK status query.
 * IMPLEMENTED BUT UNTESTED: no Daraja credentials are configured. Production go-live
 * needs Safaricom approval ({{MPESA_SHORTCODE}}, {{MPESA_GO_LIVE_STATUS}}).
 *
 * M-Pesa callbacks are not signed: the callback path carries an unguessable
 * per-environment secret, and a payment is only marked successful after an
 * authoritative status query (masterplan D4 "callback integrity").
 */
export type DarajaConfig = {
  baseUrl: string; // https://sandbox.safaricom.co.ke or https://api.safaricom.co.ke
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackSecret: string;
};

export function darajaConfigFromEnv(): DarajaConfig | null {
  const e = process.env;
  if (!e.MPESA_CONSUMER_KEY || !e.MPESA_CONSUMER_SECRET || !e.MPESA_SHORTCODE || !e.MPESA_PASSKEY || !e.MPESA_CALLBACK_SECRET) return null;
  return {
    baseUrl: e.MPESA_BASE_URL ?? "https://sandbox.safaricom.co.ke",
    consumerKey: e.MPESA_CONSUMER_KEY,
    consumerSecret: e.MPESA_CONSUMER_SECRET,
    shortcode: e.MPESA_SHORTCODE,
    passkey: e.MPESA_PASSKEY,
    callbackSecret: e.MPESA_CALLBACK_SECRET,
  };
}

/** Kenyan MSISDN normalisation to 2547XXXXXXXX / 2541XXXXXXXX. */
export function normaliseKenyanPhone(input: string): string | null {
  const d = input.replace(/[^\d]/g, "");
  const m = d.match(/^(?:254|0)?([17]\d{8})$/);
  return m ? `254${m[1]}` : null;
}

const timestamp = (d = new Date()) => {
  const eat = new Date(d.getTime() + 3 * 3_600_000); // Daraja expects Nairobi time
  return eat.toISOString().replace(/[-T:]/g, "").slice(0, 14);
};

export class DarajaProvider implements PaymentProvider {
  readonly id = "mpesa";
  readonly isSandbox: boolean;
  private token?: { value: string; exp: number };

  constructor(private cfg: DarajaConfig) {
    this.isSandbox = cfg.baseUrl.includes("sandbox");
  }

  private async auth(): Promise<string> {
    if (this.token && this.token.exp > Date.now()) return this.token.value;
    const basic = Buffer.from(`${this.cfg.consumerKey}:${this.cfg.consumerSecret}`).toString("base64");
    const r = await fetch(`${this.cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${basic}` } });
    if (!r.ok) throw new Error(`Daraja auth failed (${r.status})`);
    const j = (await r.json()) as { access_token: string; expires_in: string };
    this.token = { value: j.access_token, exp: Date.now() + (Number(j.expires_in) - 60) * 1000 };
    return j.access_token;
  }

  private password(ts: string) {
    return Buffer.from(`${this.cfg.shortcode}${this.cfg.passkey}${ts}`).toString("base64");
  }

  async createCharge(input: ChargeInput): Promise<ChargeHandle> {
    if (input.currency !== "KES") throw new Error("M-Pesa charges must be in KES");
    const phone = normaliseKenyanPhone(input.phone ?? "");
    if (!phone) throw new Error("Enter a Safaricom number like 0712 345 678");
    const ts = timestamp();
    const amount = Math.ceil(input.amount / 10 ** currencyExponent("KES")); // whole shillings
    const r = await fetch(`${this.cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await this.auth()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        BusinessShortCode: this.cfg.shortcode, Password: this.password(ts), Timestamp: ts, TransactionType: "CustomerPayBillOnline",
        Amount: amount, PartyA: phone, PartyB: this.cfg.shortcode, PhoneNumber: phone,
        CallBackURL: input.callbackUrl, AccountReference: input.accountReference.slice(0, 12), TransactionDesc: input.description.slice(0, 13),
      }),
    });
    const j = (await r.json()) as { CheckoutRequestID?: string; ResponseCode?: string; errorMessage?: string; CustomerMessage?: string };
    if (!r.ok || j.ResponseCode !== "0" || !j.CheckoutRequestID) throw new Error(j.errorMessage ?? j.CustomerMessage ?? "M-Pesa request failed");
    return { providerReference: j.CheckoutRequestID, next: { kind: "await_phone" } };
  }

  async queryStatus(ref: string): Promise<ProviderStatus> {
    const ts = timestamp();
    const r = await fetch(`${this.cfg.baseUrl}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await this.auth()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ BusinessShortCode: this.cfg.shortcode, Password: this.password(ts), Timestamp: ts, CheckoutRequestID: ref }),
    });
    const j = (await r.json()) as { ResultCode?: string; ResultDesc?: string; errorCode?: string };
    if (j.errorCode === "500.001.1001") return { status: "pending" }; // still being processed
    if (j.ResultCode === "0") return { status: "succeeded" };
    if (j.ResultCode === "1032") return { status: "cancelled", reason: "Cancelled on the phone" };
    if (j.ResultCode === "1037") return { status: "timed_out", reason: "No response from the phone" };
    if (j.ResultCode !== undefined) return { status: "failed", reason: j.ResultDesc };
    return { status: "pending" };
  }

  async parseWebhook(req: RawWebhook): Promise<ProviderEvent> {
    const secretOk = req.pathSecret === this.cfg.callbackSecret;
    const j = JSON.parse(req.body) as {
      Body?: { stkCallback?: { CheckoutRequestID: string; ResultCode: number; CallbackMetadata?: { Item: { Name: string; Value?: string | number }[] } } };
    };
    const cb = j.Body?.stkCallback;
    if (!cb) throw new Error("Not an STK callback");
    const item = (n: string) => cb.CallbackMetadata?.Item.find((i) => i.Name === n)?.Value;
    return {
      providerReference: cb.CheckoutRequestID,
      claimedStatus: cb.ResultCode === 0 ? "succeeded" : cb.ResultCode === 1032 ? "cancelled" : cb.ResultCode === 1037 ? "timed_out" : "failed",
      receiptNumber: item("MpesaReceiptNumber")?.toString(),
      amount: item("Amount") !== undefined ? Number(item("Amount")) * 100 : undefined,
      signatureValid: secretOk, // unsigned provider: path secret + mandatory status query
    };
  }

  async refund(input: RefundInput): Promise<RefundHandle> {
    // Reversal / B2C need initiator credentials and Safaricom approval ({{MPESA_B2C_STATUS}}).
    return { providerReference: `manual-${input.providerReference}`, status: "pending", reason: "M-Pesa reversal requires initiator credentials; queued for finance to process manually." };
  }
}
