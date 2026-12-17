/**
 * Fee engine (masterplan D4). Rules have a scope and effective dates; precedence is
 * promotion → organisation → category → global. The resolved rule is snapshotted onto
 * the accepted quotation or ticket order so later changes never alter past transactions.
 * Amounts are integer minor units; rounding is half-even.
 */

export type FeeKind = "service_commission" | "ticket_fee";
export type FeeScope = "global" | "category" | "organisation" | "promotion";

export type FeeRule = {
  id: string;
  kind: FeeKind;
  scope: FeeScope;
  scopeValue?: string | null;
  pctBps: number; // 100 bps = 1%
  fixedAmount: number;
  currency?: string | null;
  cap?: number | null;
  floor?: number | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
};

export type FeeContext = { kind: FeeKind; at?: Date; category?: string; organisationId?: string; promotion?: string; currency: string };

const precedence: FeeScope[] = ["promotion", "organisation", "category", "global"];

export function resolveFeeRule(rules: FeeRule[], ctx: FeeContext): FeeRule | undefined {
  const at = (ctx.at ?? new Date()).getTime();
  const live = rules.filter(
    (r) =>
      r.kind === ctx.kind &&
      new Date(r.effectiveFrom).getTime() <= at &&
      (!r.effectiveTo || new Date(r.effectiveTo).getTime() > at) &&
      (!r.currency || r.currency === ctx.currency),
  );
  for (const scope of precedence) {
    const want = scope === "promotion" ? ctx.promotion : scope === "organisation" ? ctx.organisationId : scope === "category" ? ctx.category : undefined;
    if (scope !== "global" && !want) continue;
    const match = live
      .filter((r) => r.scope === scope && (scope === "global" || r.scopeValue === want))
      .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
    if (match) return match;
  }
  return undefined;
}

/** Round a rational amount half-to-even (banker's rounding) to an integer. */
export function roundHalfEven(numerator: number, denominator: number): number {
  const q = Math.floor(numerator / denominator);
  const r = numerator - q * denominator;
  const twice = 2 * r;
  if (twice < denominator) return q;
  if (twice > denominator) return q + 1;
  return q % 2 === 0 ? q : q + 1;
}

export function computeFee(amount: number, rule: Pick<FeeRule, "pctBps" | "fixedAmount" | "cap" | "floor">): number {
  if (amount <= 0) return 0;
  let fee = roundHalfEven(amount * rule.pctBps, 10_000) + (rule.fixedAmount ?? 0);
  if (rule.floor != null) fee = Math.max(fee, rule.floor);
  if (rule.cap != null) fee = Math.min(fee, rule.cap);
  return Math.min(fee, amount * 2); // sanity guard; fees never exceed twice the base
}

export type FeeSnapshot = { ruleId: string | null; kind: FeeKind; pctBps: number; fixedAmount: number; cap: number | null; floor: number | null; resolvedAt: string };

export function snapshot(rule: FeeRule | undefined, kind: FeeKind, fallbackBps: number): FeeSnapshot {
  return {
    ruleId: rule?.id ?? null,
    kind,
    pctBps: rule?.pctBps ?? fallbackBps,
    fixedAmount: rule?.fixedAmount ?? 0,
    cap: rule?.cap ?? null,
    floor: rule?.floor ?? null,
    resolvedAt: new Date().toISOString(),
  };
}

/** Contribution margin per transaction: platform fee − PSP cost − attributable refunds (B5). */
export function contributionMargin(t: { platformFee: number; pspCost: number; refundsAttributable: number }) {
  return t.platformFee - t.pspCost - t.refundsAttributable;
}
