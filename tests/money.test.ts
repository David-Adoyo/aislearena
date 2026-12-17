import { describe, expect, it } from "vitest";
import { currencyExponent, formatMoney, percentOf, toMinor } from "@/lib/money";
import { orderTotal, ticketPrice } from "@/lib/fees";

describe("money", () => {
  it("knows minor-unit exponents", () => {
    expect(currencyExponent("KES")).toBe(2);
    expect(currencyExponent("JPY")).toBe(0);
  });
  it("converts majors to integer minor units", () => {
    expect(toMinor(19.99, "USD")).toBe(1999);
    expect(toMinor(1500, "JPY")).toBe(1500);
    expect(Number.isInteger(toMinor(0.1 + 0.2, "EUR"))).toBe(true);
  });
  it("formats with local symbols", () => {
    expect(formatMoney({ amount: 250000, currency: "KES" }, "en-KE")).toMatch(/^KSh\s?2,500$/);
    expect(formatMoney({ amount: 1999, currency: "GBP" }, "en-GB")).toBe("£19.99");
    expect(formatMoney({ amount: 2000, currency: "GBP" }, "en-GB")).toBe("£20");
  });
  it("rounds percentages to whole minor units", () => {
    expect(Number.isInteger(percentOf(1001, 6))).toBe(true);
  });
});

describe("fees (all-in pricing)", () => {
  const price = { amount: 10000, currency: "KES" };
  it("buyer pays: fee added on top", () => {
    const p = ticketPrice(price, "buyer_pays", 6);
    expect(p).toMatchObject({ face: 10000, fee: 600, allIn: 10600 });
  });
  it("organiser absorbs: buyer pays face value", () => {
    expect(ticketPrice(price, "organiser_absorbs", 6).allIn).toBe(10000);
  });
  it("fee inclusive: face + fee equals listed price", () => {
    const p = ticketPrice(price, "fee_inclusive", 6);
    expect(p.allIn).toBe(10000);
    expect(p.face + p.fee).toBe(10000);
  });
  it("free tickets carry no fee", () => {
    expect(ticketPrice({ amount: 0, currency: "KES" }).allIn).toBe(0);
  });
  it("order totals stay integer", () => {
    const b = ticketPrice({ amount: 3333, currency: "USD" }, "buyer_pays", 6);
    const t = orderTotal([{ breakdown: b, qty: 3 }]);
    expect(t.total).toBe(b.allIn * 3);
    expect(t.face + t.fee).toBe(t.total);
  });
});
