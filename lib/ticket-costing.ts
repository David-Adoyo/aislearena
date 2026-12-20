/**
 * Ticket costing: what a buyer pays, what the platform earns and what the seller
 * receives for one ticket, under each fee model. Rounding mirrors the database
 * (create_ticket_order uses round(), half away from zero) and the ledger (an absorbed
 * fee is computed half-to-even on the order value when it is paid).
 */
import { roundHalfEven } from "@/modules/fees/engine";

export type FeeModel = "buyer_pays" | "organiser_absorbs" | "fee_inclusive";

export type TicketCost = {
  /** What the buyer is charged for one ticket. */
  buyerPays: number;
  /** Platform commission on the ticket (before VAT is set aside from it). */
  commission: number;
  /** VAT on the commission (0 until a tax rule is active). */
  vatOnCommission: number;
  /** What the seller receives for the ticket. */
  sellerGets: number;
};

const roundAway = (n: number) => Math.sign(n) * Math.round(Math.abs(n));

export function ticketCost(price: number, model: FeeModel, feeBps: number, vatBps = 0): TicketCost {
  if (!(price > 0)) return { buyerPays: 0, commission: 0, vatOnCommission: 0, sellerGets: 0 };
  let buyerPays: number, commission: number, sellerGets: number;
  if (model === "buyer_pays") {
    commission = roundAway((price * feeBps) / 10_000);
    buyerPays = price + commission;
    sellerGets = price;
  } else if (model === "fee_inclusive") {
    commission = roundAway((price * feeBps) / (10_000 + feeBps));
    buyerPays = price;
    sellerGets = price - commission;
  } else {
    commission = roundHalfEven(price * feeBps, 10_000);
    buyerPays = price;
    sellerGets = price - commission;
  }
  // VAT is added on top of the platform fee where registered, and is carried by the platform.
  const vatOnCommission = vatBps > 0 ? roundHalfEven(commission * vatBps, 10_000) : 0;
  return { buyerPays, commission, vatOnCommission, sellerGets };
}

/** Totals if a number of tickets sell at one price. */
export function salesProjection(price: number, quantity: number, model: FeeModel, feeBps: number, vatBps = 0) {
  const one = ticketCost(price, model, feeBps, vatBps);
  const q = Math.max(0, Math.floor(quantity));
  return { perTicket: one, quantity: q, buyersPay: one.buyerPays * q, commission: one.commission * q, sellerGets: one.sellerGets * q };
}

/** Commission actually earned on a paid order, as the ledger books it. */
export function orderCommission(o: { face: number; fee: number; discount: number; model: string; feeBps: number }) {
  const absorbed = o.model === "organiser_absorbs" ? roundHalfEven(Math.max(0, o.face - o.discount) * o.feeBps, 10_000) : 0;
  return { commission: o.fee + absorbed, sellerGets: o.face - o.discount - absorbed };
}

export const feeModelLabel: Record<FeeModel, string> = {
  buyer_pays: "Buyer pays the fee on top",
  fee_inclusive: "Fee included in the ticket price",
  organiser_absorbs: "I absorb the fee",
};
