/**
 * Payout rules (masterplan D4): services release after completion + hold days unless
 * disputed; ticketing settles after the event ends + settlement days; maker-checker
 * above a threshold; payout-detail changes impose a cool-off.
 */

export type PayoutSource =
  | { kind: "booking"; id: string; completedAt: string | null; disputed: boolean; amount: number }
  | { kind: "event"; id: string; endedAt: string; cancelled: boolean; amount: number };

export function eligibleSources(sources: PayoutSource[], cfg: { serviceHoldDays: number; ticketSettlementDays: number }, now = new Date()) {
  const day = 86_400_000;
  return sources.filter((s) => {
    if (s.amount <= 0) return false;
    if (s.kind === "booking") return !s.disputed && !!s.completedAt && new Date(s.completedAt).getTime() + cfg.serviceHoldDays * day <= now.getTime();
    return !s.cancelled && new Date(s.endedAt).getTime() + cfg.ticketSettlementDays * day <= now.getTime();
  });
}

export type PayoutBlock = "no_account" | "cooloff" | "not_verified" | "nothing_due" | null;

export function payoutBlock(p: { account?: { usableFrom: string } | null; verified: boolean; amount: number }, now = new Date()): PayoutBlock {
  if (!p.account) return "no_account";
  if (new Date(p.account.usableFrom).getTime() > now.getTime()) return "cooloff";
  if (!p.verified) return "not_verified";
  if (p.amount <= 0) return "nothing_due";
  return null;
}

export const blockMessages: Record<Exclude<PayoutBlock, null>, string> = {
  no_account: "Add payout details first.",
  cooloff: "Payout details changed recently. Payouts resume after the security cool-off.",
  not_verified: "Verification must be approved before settlement.",
  nothing_due: "Nothing is due for payout yet.",
};

export function needsDualApproval(amount: number, currency: string, thresholds: Record<string, number>) {
  const t = thresholds[currency];
  return t !== undefined && amount >= t;
}

/** Maker-checker: the creator can never approve; dual approval needs two distinct approvers. */
export function canApprove(p: { createdBy: string; approvedBy?: string | null; approver: string; dual: boolean }) {
  if (p.approver === p.createdBy) return { ok: false as const, reason: "The person who created a payout cannot approve it." };
  if (p.approvedBy && p.approvedBy === p.approver) return { ok: false as const, reason: "A second, different approver is required." };
  if (p.approvedBy && !p.dual) return { ok: false as const, reason: "Already approved." };
  return { ok: true as const, final: !p.dual || !!p.approvedBy };
}

export function statement(p: { gross: number; fees: number; whtBps: number; refunds: number }) {
  const tax = Math.floor((Math.max(0, p.gross - p.refunds) * p.whtBps) / 10_000);
  return { gross: p.gross, fees: p.fees, taxWithheld: tax, refunds: p.refunds, net: p.gross - p.fees - tax - p.refunds };
}
