/** Payment provider abstraction (masterplan D4). */

export type ChargeInput = {
  intentId: string;
  amount: number; // minor units
  currency: string;
  method: "mpesa" | "card" | "bank_transfer";
  phone?: string;
  email?: string;
  accountReference: string;
  description: string;
  callbackUrl: string;
  returnUrl: string;
};

export type ChargeHandle = {
  providerReference: string;
  /** What the buyer should do next (STK prompt sent, redirect to hosted card page, bank reference). */
  next: { kind: "await_phone" } | { kind: "redirect"; url: string } | { kind: "bank_reference"; reference: string };
};

export type ProviderStatus = {
  status: "pending" | "succeeded" | "failed" | "cancelled" | "timed_out" | "reversed";
  amount?: number;
  currency?: string;
  receiptNumber?: string;
  pspFee?: number;
  reason?: string;
};

export type RawWebhook = { headers: Record<string, string>; body: string; pathSecret?: string };
export type ProviderEvent = { providerReference: string; claimedStatus: ProviderStatus["status"]; receiptNumber?: string; amount?: number; signatureValid: boolean | null };

export type RefundInput = { providerReference: string; receiptNumber?: string; amount: number; currency: string; reason: string; phone?: string };
export type RefundHandle = { providerReference: string; status: "pending" | "succeeded" | "failed"; reason?: string };
export type PayoutInput = { reference: string; amount: number; currency: string; method: "mpesa" | "bank"; accountNumber: string; accountName: string; bankCode?: string };
export type PayoutHandle = { providerReference: string; status: "pending" | "succeeded" | "failed"; reason?: string };

export interface PaymentProvider {
  readonly id: string;
  readonly isSandbox: boolean;
  createCharge(input: ChargeInput): Promise<ChargeHandle>;
  queryStatus(ref: string): Promise<ProviderStatus>;
  parseWebhook(req: RawWebhook): Promise<ProviderEvent>;
  refund(input: RefundInput): Promise<RefundHandle>;
  payout?(input: PayoutInput): Promise<PayoutHandle>;
}
