import { commercial } from "@/config/site";
import { percentOf, type Money } from "./money";

export type FeeModel = "buyer_pays" | "organiser_absorbs" | "fee_inclusive";

export type TicketPriceBreakdown = {
  face: number;
  fee: number;
  /** What the buyer pays per ticket — the "all-in" price shown first (D3). */
  allIn: number;
  currency: string;
};

/**
 * All-in ticket pricing. Free tickets carry no fee.
 * - buyer_pays: fee added on top of the face value.
 * - organiser_absorbs: buyer pays face value; fee is deducted from the organiser.
 * - fee_inclusive: buyer pays the face value; the fee is carved out of it.
 */
export function ticketPrice(
  price: Money,
  model: FeeModel = "buyer_pays",
  feePct: number = commercial.ticketFeePct,
): TicketPriceBreakdown {
  if (price.amount <= 0) return { face: 0, fee: 0, allIn: 0, currency: price.currency };
  if (model === "buyer_pays") {
    const fee = percentOf(price.amount, feePct);
    return { face: price.amount, fee, allIn: price.amount + fee, currency: price.currency };
  }
  if (model === "fee_inclusive") {
    const fee = Math.round((price.amount * feePct) / (100 + feePct));
    return { face: price.amount - fee, fee, allIn: price.amount, currency: price.currency };
  }
  return { face: price.amount, fee: 0, allIn: price.amount, currency: price.currency };
}

export function orderTotal(lines: { breakdown: TicketPriceBreakdown; qty: number }[]) {
  return lines.reduce(
    (acc, l) => ({
      face: acc.face + l.breakdown.face * l.qty,
      fee: acc.fee + l.breakdown.fee * l.qty,
      total: acc.total + l.breakdown.allIn * l.qty,
    }),
    { face: 0, fee: 0, total: 0 },
  );
}
