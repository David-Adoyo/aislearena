import { describe, expect, it } from "vitest";
import { orderCommission, salesProjection, ticketCost } from "@/lib/ticket-costing";
import { ticketSale } from "@/modules/ledger/postings";

describe("ticket costing", () => {
  it("buyer pays: fee on top, seller keeps the price", () => {
    expect(ticketCost(150_000, "buyer_pays", 600)).toEqual({ buyerPays: 159_000, commission: 9_000, vatOnCommission: 0, sellerGets: 150_000 });
  });
  it("fee inclusive: fee carved out of the price (matches create_ticket_order)", () => {
    const c = ticketCost(150_000, "fee_inclusive", 600);
    expect(c.commission).toBe(Math.round((150_000 * 600) / 10_600));
    expect(c.buyerPays).toBe(150_000);
    expect(c.sellerGets + c.commission).toBe(150_000);
  });
  it("organiser absorbs: buyer pays the price, fee from the seller's share", () => {
    expect(ticketCost(150_000, "organiser_absorbs", 600)).toEqual({ buyerPays: 150_000, commission: 9_000, vatOnCommission: 0, sellerGets: 141_000 });
  });
  it("free tickets carry no commission", () => {
    for (const m of ["buyer_pays", "fee_inclusive", "organiser_absorbs"] as const) expect(ticketCost(0, m, 600).commission).toBe(0);
  });
  it("rounds half away from zero like Postgres round()", () => {
    expect(ticketCost(25, "buyer_pays", 600).commission).toBe(2); // 1.5 → 2
  });
  it("projects totals at a quantity", () => {
    const p = salesProjection(100_000, 300, "buyer_pays", 600);
    expect(p.commission).toBe(1_800_000);
    expect(p.sellerGets).toBe(30_000_000);
  });
  it("VAT on commission is computed when a rule is active", () => {
    expect(ticketCost(100_000, "buyer_pays", 600, 1_600).vatOnCommission).toBe(960);
  });
  it("order commission agrees with the ledger posting for every model", () => {
    for (const [model, fee] of [["buyer_pays", 18_000], ["fee_inclusive", 0], ["organiser_absorbs", 0]] as const) {
      const face = 300_000, discount = 20_000;
      const r = orderCommission({ face, fee, discount, model, feeBps: 600 });
      const absorbed = r.commission - fee;
      const j = ticketSale({ orderId: "o", orgId: "g", currency: "KES", provider: "mpesa", collected: face + fee - discount, face, buyerFee: fee, discount, absorbedFee: absorbed, vatOnFee: 0 });
      const credit = (a: string) => j.entries.filter((e) => e.account === a).reduce((s, e) => s + (e.credit ?? 0), 0);
      expect(credit("organiser_payable")).toBe(r.sellerGets);
      expect(credit("platform_revenue:ticket_fees")).toBe(r.commission);
      if (model === "organiser_absorbs") expect(absorbed).toBe(16_800);
    }
  });
});
