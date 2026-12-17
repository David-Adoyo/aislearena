/**
 * Journal builders (masterplan D4). Each financial event becomes one balanced journal,
 * posted exactly once via UNIQUE (source_type, source_id, posting_kind). Gross
 * transaction value is never revenue: only fees and commission reach platform_revenue.
 */

export type Entry = { account: string; org?: string | null; debit?: number; credit?: number; currency: string };
export type Journal = { sourceType: string; sourceId: string; kind: string; memo: string; entries: Entry[] };

export function assertBalanced(entries: Entry[]) {
  const byCur = new Map<string, number>();
  for (const e of entries) {
    if ((e.debit ?? 0) < 0 || (e.credit ?? 0) < 0) throw new Error("negative ledger amount");
    if (!Number.isInteger(e.debit ?? 0) || !Number.isInteger(e.credit ?? 0)) throw new Error("ledger amounts must be integer minor units");
    byCur.set(e.currency, (byCur.get(e.currency) ?? 0) + (e.debit ?? 0) - (e.credit ?? 0));
  }
  for (const [cur, diff] of byCur) if (diff !== 0) throw new Error(`unbalanced journal in ${cur}: ${diff}`);
  return entries;
}

const clean = (entries: Entry[]) => assertBalanced(entries.filter((e) => (e.debit ?? 0) > 0 || (e.credit ?? 0) > 0));

/** Ticket order paid. organiser_absorbs carves the fee out of the organiser's share. */
export function ticketSale(p: {
  orderId: string; orgId: string; currency: string; provider: string;
  collected: number; face: number; buyerFee: number; discount: number; absorbedFee: number; vatOnFee: number;
}): Journal {
  const platformFee = p.buyerFee + p.absorbedFee;
  const organiserShare = p.face - p.discount - p.absorbedFee;
  return {
    sourceType: "ticket_order", sourceId: p.orderId, kind: "sale", memo: "Ticket sale",
    entries: clean([
      { account: `cash_clearing:${p.provider}`, debit: p.collected, currency: p.currency },
      { account: "organiser_payable", org: p.orgId, credit: organiserShare, currency: p.currency },
      { account: "platform_revenue:ticket_fees", credit: platformFee - p.vatOnFee, currency: p.currency },
      { account: "vat_payable", credit: p.vatOnFee, currency: p.currency },
    ]),
  };
}

/** Customer payment towards a booking: held until completion. */
export function bookingPaymentReceived(p: { paymentId: string; currency: string; provider: string; amount: number }): Journal {
  return {
    sourceType: "payment", sourceId: p.paymentId, kind: "booking_receipt", memo: "Booking payment held",
    entries: clean([
      { account: `cash_clearing:${p.provider}`, debit: p.amount, currency: p.currency },
      { account: "customer_funds_held", credit: p.amount, currency: p.currency },
    ]),
  };
}

/** Optional deposit release to verified vendors on confirmation ({{DEPOSIT_RELEASE_PCT}}). */
export function depositRelease(p: { bookingId: string; orgId: string; currency: string; amount: number }): Journal {
  return {
    sourceType: "booking", sourceId: p.bookingId, kind: "deposit_release", memo: "Deposit released to vendor",
    entries: clean([
      { account: "customer_funds_held", debit: p.amount, currency: p.currency },
      { account: "vendor_payable", org: p.orgId, credit: p.amount, currency: p.currency },
    ]),
  };
}

/** Booking completed: commission earned; remaining held funds become vendor payable. */
export function bookingCompleted(p: { bookingId: string; orgId: string; currency: string; heldAmount: number; commission: number; vatOnCommission: number }): Journal {
  return {
    sourceType: "booking", sourceId: p.bookingId, kind: "completion", memo: "Commission earned on completion",
    entries: clean([
      { account: "customer_funds_held", debit: p.heldAmount, currency: p.currency },
      { account: "vendor_payable", org: p.orgId, credit: p.heldAmount - p.commission, currency: p.currency },
      { account: "platform_revenue:commission", credit: p.commission - p.vatOnCommission, currency: p.currency },
      { account: "vat_payable", credit: p.vatOnCommission, currency: p.currency },
    ]),
  };
}

/** Refund approved: liability moves from the payee (or held funds) to refunds_payable. */
export function refundApproved(p: {
  refundId: string; currency: string; fromAccount: "organiser_payable" | "vendor_payable" | "customer_funds_held"; orgId?: string;
  amount: number; feeRefund: number; feeAccount?: string;
}): Journal {
  return {
    sourceType: "refund", sourceId: p.refundId, kind: "approved", memo: "Refund approved",
    entries: clean([
      { account: p.fromAccount, org: p.fromAccount === "customer_funds_held" ? null : p.orgId, debit: p.amount, currency: p.currency },
      { account: p.feeAccount ?? "platform_revenue:ticket_fees", debit: p.feeRefund, currency: p.currency },
      { account: "refunds_payable", credit: p.amount + p.feeRefund, currency: p.currency },
    ]),
  };
}

export function refundPaid(p: { refundId: string; currency: string; provider: string; amount: number }): Journal {
  return {
    sourceType: "refund", sourceId: p.refundId, kind: "paid", memo: "Refund sent",
    entries: clean([
      { account: "refunds_payable", debit: p.amount, currency: p.currency },
      { account: `cash_clearing:${p.provider}`, credit: p.amount, currency: p.currency },
    ]),
  };
}

export function pspFee(p: { paymentId: string; currency: string; provider: string; amount: number }): Journal {
  return {
    sourceType: "payment", sourceId: p.paymentId, kind: "psp_fee", memo: "Payment provider fee",
    entries: clean([
      { account: "psp_fees_expense", debit: p.amount, currency: p.currency },
      { account: `cash_clearing:${p.provider}`, credit: p.amount, currency: p.currency },
    ]),
  };
}

/** Payout sent: payable reduced by gross; WHT withheld; cash out = net. */
export function payoutSent(p: { payoutId: string; orgId: string; currency: string; provider: string; payableAccount: "vendor_payable" | "organiser_payable"; gross: number; wht: number }): Journal {
  return {
    sourceType: "payout", sourceId: p.payoutId, kind: "sent", memo: "Payout sent",
    entries: clean([
      { account: p.payableAccount, org: p.orgId, debit: p.gross, currency: p.currency },
      { account: "wht_payable", credit: p.wht, currency: p.currency },
      { account: `cash_clearing:${p.provider}`, credit: p.gross - p.wht, currency: p.currency },
    ]),
  };
}

export function chargebackOpened(p: { chargebackId: string; orgId: string; currency: string; amount: number; payableAccount: "vendor_payable" | "organiser_payable" }): Journal {
  return {
    sourceType: "chargeback", sourceId: p.chargebackId, kind: "opened", memo: "Card chargeback — recovered from payable",
    entries: clean([
      { account: p.payableAccount, org: p.orgId, debit: p.amount, currency: p.currency },
      { account: "cash_clearing:card", credit: p.amount, currency: p.currency },
    ]),
  };
}

/** Plan subscription or sponsored placement paid: platform revenue straight away. */
export function platformSale(p: { kind: "subscription" | "promotion"; sourceId: string; currency: string; provider: string; amount: number; vat: number }): Journal {
  return {
    sourceType: p.kind === "subscription" ? "subscription_invoice" : "promotion_order", sourceId: p.sourceId, kind: "sale",
    memo: p.kind === "subscription" ? "Plan subscription" : "Sponsored placement",
    entries: clean([
      { account: `cash_clearing:${p.provider}`, debit: p.amount, currency: p.currency },
      { account: p.kind === "subscription" ? "platform_revenue:subscriptions" : "platform_revenue:promotions", credit: p.amount - p.vat, currency: p.currency },
      { account: "vat_payable", credit: p.vat, currency: p.currency },
    ]),
  };
}
