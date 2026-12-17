import { roundHalfEven } from "@/modules/fees/engine";

/**
 * Tax rules are configuration, effective-dated and inactive until confirmed by a tax
 * adviser (masterplan D4). Rates are never hard-coded in calculations.
 */
export type TaxRule = {
  countryCode: string;
  kind: "vat" | "wht";
  appliesTo: "platform_fees" | "payouts" | string;
  rateBps: number;
  active: boolean;
  effectiveFrom: string;
  effectiveTo?: string | null;
};

export function activeRule(rules: TaxRule[], country: string, kind: TaxRule["kind"], appliesTo: string, on = new Date()): TaxRule | undefined {
  const d = on.toISOString().slice(0, 10);
  return rules.find(
    (r) => r.active && r.countryCode === country && r.kind === kind && r.appliesTo === appliesTo && r.effectiveFrom <= d && (!r.effectiveTo || r.effectiveTo > d),
  );
}

/** VAT on the platform's own fee (exclusive): returns the tax to add. */
export function vatOnFee(fee: number, rule?: TaxRule): number {
  return rule ? roundHalfEven(fee * rule.rateBps, 10_000) : 0;
}

/** Withholding tax at payout on the configured base. */
export function withholding(base: number, rule?: TaxRule): number {
  return rule && base > 0 ? roundHalfEven(base * rule.rateBps, 10_000) : 0;
}
