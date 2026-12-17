/**
 * Money is always integer minor units + ISO 4217 code (masterplan A4.3).
 * Never use floating point for amounts that are stored or summed.
 */
export type Money = { amount: number; currency: string };

const exponentCache = new Map<string, number>();

/** Number of minor-unit digits for a currency (KES 2, JPY 0, etc.). */
export function currencyExponent(currency: string): number {
  const cached = exponentCache.get(currency);
  if (cached !== undefined) return cached;
  const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  exponentCache.set(currency, digits);
  return digits;
}

export function toMinor(major: number, currency: string): number {
  return Math.round(major * 10 ** currencyExponent(currency));
}

/** Local symbol conventions the Intl defaults don't match (masterplan C4: "KSh 12,000"). */
const symbolOverrides: Record<string, string> = { KES: "KSh", UGX: "USh", TZS: "TSh" };

export function formatMoney(
  money: Money,
  locale = "en",
  opts: { compact?: boolean; showZeroDecimals?: boolean } = {},
): string {
  const exp = currencyExponent(money.currency);
  const major = money.amount / 10 ** exp;
  const isWhole = Number.isInteger(major);
  const nf = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currency,
    currencyDisplay: "narrowSymbol",
    notation: opts.compact ? "compact" : "standard",
    minimumFractionDigits: isWhole && !opts.showZeroDecimals ? 0 : exp,
    maximumFractionDigits: opts.compact ? 1 : exp,
  });
  const override = symbolOverrides[money.currency];
  if (!override) return nf.format(major);
  return nf
    .formatToParts(major)
    .map((p) => (p.type === "currency" ? override : p.value))
    .join("")
    .replace(new RegExp(`^${override}(?=\\d)`), `${override} `);
}

/** Percentage of a minor-unit amount, rounded half-up to the minor unit. */
export function percentOf(amount: number, pct: number): number {
  return Math.round((amount * pct) / 100);
}
