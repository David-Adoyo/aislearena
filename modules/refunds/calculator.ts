/**
 * Refund calculator driven by the snapshotted cancellation policy (masterplan D4).
 * Policies are refund schedules by days before the event. Templates are configuration
 * ({{CANCELLATION_TEMPLATES}}); "custom" schedules are stored on the snapshot.
 */

export type RefundStep = { minDaysBefore: number; refundPct: number };
export type PolicyName = "flexible" | "moderate" | "strict" | "custom";

export const policyTemplates: Record<Exclude<PolicyName, "custom">, RefundStep[]> = {
  flexible: [{ minDaysBefore: 7, refundPct: 100 }, { minDaysBefore: 1, refundPct: 50 }, { minDaysBefore: 0, refundPct: 0 }],
  moderate: [{ minDaysBefore: 30, refundPct: 100 }, { minDaysBefore: 14, refundPct: 50 }, { minDaysBefore: 0, refundPct: 0 }],
  strict: [{ minDaysBefore: 60, refundPct: 50 }, { minDaysBefore: 0, refundPct: 0 }],
};

export const policyDescriptions: Record<Exclude<PolicyName, "custom">, string> = {
  flexible: "Full refund up to 7 days before; 50% up to 1 day before.",
  moderate: "Full refund up to 30 days before; 50% up to 14 days before.",
  strict: "50% refund up to 60 days before; no refund after.",
};

export function scheduleFor(policy: PolicyName, custom?: RefundStep[]): RefundStep[] {
  if (policy === "custom") return [...(custom ?? [])].sort((a, b) => b.minDaysBefore - a.minDaysBefore);
  return policyTemplates[policy];
}

export function daysBefore(eventDate: Date, at: Date) {
  return Math.floor((eventDate.getTime() - at.getTime()) / 86_400_000);
}

export type RefundQuote = { refundable: number; feeRefund: number; pct: number; reason: string };

/**
 * @param paid amount the customer paid towards the service (excl. platform fee)
 * @param platformFee fee the customer paid, refunded per {{REFUND_FEES_POLICY}}
 * @param initiatedBy vendor/platform cancellations and event cancellation are always 100%
 */
export function quoteRefund(input: {
  paid: number;
  platformFee?: number;
  policy: PolicyName;
  custom?: RefundStep[];
  eventDate: Date;
  at?: Date;
  initiatedBy: "customer" | "vendor" | "platform" | "event_cancelled" | "event_postponed";
  refundFeesWhen?: "always" | "vendor_or_event" | "never";
}): RefundQuote {
  const at = input.at ?? new Date();
  const feePolicy = input.refundFeesWhen ?? "vendor_or_event";
  const fee = input.platformFee ?? 0;
  if (input.initiatedBy !== "customer") {
    const feeRefund = feePolicy === "never" ? 0 : fee;
    return { refundable: input.paid, feeRefund, pct: 100, reason: "Cancelled by the provider or the event — full refund." };
  }
  const d = daysBefore(input.eventDate, at);
  const step = scheduleFor(input.policy, input.custom).find((s) => d >= s.minDaysBefore);
  const pct = step?.refundPct ?? 0;
  const refundable = Math.floor((input.paid * pct) / 100);
  const feeRefund = feePolicy === "always" ? fee : 0;
  return { refundable, feeRefund, pct, reason: `${d} days before the event: ${pct}% refundable under the ${input.policy} policy.` };
}
