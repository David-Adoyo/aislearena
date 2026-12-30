import { describe, expect, it } from "vitest";
import { plan, parsePrompt } from "@/modules/ai/planner";
import { canTransitionBooking, canTransitionEnquiry, derivePaymentState, isCompletable } from "@/modules/bookings/state";
import { resolveOfflineScans } from "@/modules/checkin/offline";
import { computeFee, resolveFeeRule, roundHalfEven, type FeeRule } from "@/modules/fees/engine";
import * as J from "@/modules/ledger/postings";
import { detectContactDetails, inQuietHours, render } from "@/modules/notifications/render";
import { normaliseKenyanPhone } from "@/modules/payments/providers/mpesa";
import { canApprove, eligibleSources, needsDualApproval, payoutBlock } from "@/modules/payouts/engine";
import { parseStatementCsv, reconcile } from "@/modules/reconciliation/matcher";
import { quoteRefund } from "@/modules/refunds/calculator";
import { activeRule, vatOnFee, withholding } from "@/modules/tax/engine";
import { credentialHash, generateSigningKey, issueCredential, issueCredentialAA1, verifyCredential } from "@/modules/ticketing/credentials";

const rule = (r: Partial<FeeRule>): FeeRule => ({ id: "x", kind: "ticket_fee", scope: "global", pctBps: 600, fixedAmount: 0, effectiveFrom: "2020-01-01", ...r });

describe("fee engine", () => {
  it("rounds half to even", () => {
    expect(roundHalfEven(5, 2)).toBe(2);
    expect(roundHalfEven(7, 2)).toBe(4);
    expect(roundHalfEven(11, 4)).toBe(3);
  });
  it("applies precedence promotion > organisation > category > global", () => {
    const rules = [rule({ id: "g" }), rule({ id: "c", scope: "category", scopeValue: "music" }), rule({ id: "o", scope: "organisation", scopeValue: "org1" }), rule({ id: "p", scope: "promotion", scopeValue: "founding" })];
    expect(resolveFeeRule(rules, { kind: "ticket_fee", currency: "KES" })?.id).toBe("g");
    expect(resolveFeeRule(rules, { kind: "ticket_fee", currency: "KES", category: "music" })?.id).toBe("c");
    expect(resolveFeeRule(rules, { kind: "ticket_fee", currency: "KES", category: "music", organisationId: "org1" })?.id).toBe("o");
    expect(resolveFeeRule(rules, { kind: "ticket_fee", currency: "KES", organisationId: "org1", promotion: "founding" })?.id).toBe("p");
  });
  it("ignores rules not yet effective (pending approval)", () => {
    const rules = [rule({ id: "g" }), rule({ id: "future", effectiveFrom: "infinity" })];
    expect(resolveFeeRule(rules, { kind: "ticket_fee", currency: "KES" })?.id).toBe("g");
  });
  it("computes % + fixed with cap and floor", () => {
    expect(computeFee(250000, { pctBps: 600, fixedAmount: 0 })).toBe(15000);
    expect(computeFee(1000, { pctBps: 600, fixedAmount: 0, floor: 500 })).toBe(500);
    expect(computeFee(10_000_000, { pctBps: 600, fixedAmount: 1000, cap: 50000 })).toBe(50000);
    expect(computeFee(0, { pctBps: 600, fixedAmount: 1000 })).toBe(0);
  });
});

describe("tax", () => {
  const rules = [{ countryCode: "KE", kind: "vat" as const, appliesTo: "platform_fees", rateBps: 1600, active: true, effectiveFrom: "2026-01-01" }, { countryCode: "KE", kind: "wht" as const, appliesTo: "payouts", rateBps: 500, active: false, effectiveFrom: "2026-01-01" }];
  it("only applies active, effective rules", () => {
    expect(vatOnFee(10000, activeRule(rules, "KE", "vat", "platform_fees", new Date("2026-06-01")))).toBe(1600);
    expect(withholding(10000, activeRule(rules, "KE", "wht", "payouts", new Date("2026-06-01")))).toBe(0);
    expect(activeRule(rules, "KE", "vat", "platform_fees", new Date("2025-06-01"))).toBeUndefined();
  });
});

describe("state machines", () => {
  it("enforces enquiry and booking transitions", () => {
    expect(canTransitionEnquiry("open", "quoted")).toBe(true);
    expect(canTransitionEnquiry("closed_converted", "open")).toBe(false);
    expect(canTransitionBooking("pending_payment", "confirmed")).toBe(true);
    expect(canTransitionBooking("pending_payment", "completed")).toBe(false);
    expect(canTransitionBooking("disputed", "resolved")).toBe(true);
    expect(canTransitionBooking("closed", "confirmed")).toBe(false);
  });
  it("derives payment state", () => {
    expect(derivePaymentState({ total: 1000, deposit: 300, paid: 0 })).toBe("unpaid");
    expect(derivePaymentState({ total: 1000, deposit: 300, paid: 300 })).toBe("deposit_paid");
    expect(derivePaymentState({ total: 1000, deposit: 300, paid: 500 })).toBe("partially_paid");
    expect(derivePaymentState({ total: 1000, deposit: 300, paid: 1000 })).toBe("paid");
    expect(derivePaymentState({ total: 1000, deposit: 300, paid: 300, nextDue: "2020-01-01" }, new Date("2020-02-01"))).toBe("overdue");
  });
  it("auto-completes after the window", () => {
    expect(isCompletable({ status: "confirmed", serviceEnd: "2020-01-01T00:00:00Z", vendorDelivered: false, customerConfirmed: false }, 72, new Date("2020-01-05"))).toBe(true);
    expect(isCompletable({ status: "disputed", serviceEnd: "2020-01-01T00:00:00Z", vendorDelivered: true, customerConfirmed: true }, 72)).toBe(false);
  });
});

describe("refund calculator", () => {
  const eventDate = new Date("2027-06-30T12:00:00Z");
  it("follows the moderate schedule for customer cancellations", () => {
    expect(quoteRefund({ paid: 100000, policy: "moderate", eventDate, at: new Date("2027-05-01"), initiatedBy: "customer" }).refundable).toBe(100000);
    expect(quoteRefund({ paid: 100000, policy: "moderate", eventDate, at: new Date("2027-06-10"), initiatedBy: "customer" }).refundable).toBe(50000);
    expect(quoteRefund({ paid: 100000, policy: "moderate", eventDate, at: new Date("2027-06-25"), initiatedBy: "customer" }).refundable).toBe(0);
  });
  it("refunds in full when the vendor or event cancels", () => {
    const q = quoteRefund({ paid: 100000, platformFee: 6000, policy: "strict", eventDate, at: new Date("2027-06-29"), initiatedBy: "event_cancelled" });
    expect(q.refundable).toBe(100000);
    expect(q.feeRefund).toBe(6000);
  });
});

describe("ticket credentials", () => {
  const key = generateSigningKey("t1");
  const T = "3f0c1a2b-4d5e-4f60-8a7b-9c0d1e2f3a4b", E = "8e7d6c5b-4a39-4281-b7c6-d5e4f3a2b1c0";
  it("signs and verifies, and rejects tampering", () => {
    const token = issueCredential(key, T, E, 1);
    expect(token).toMatch(/^AA2:[A-Z2-7]+$/);
    const ok = verifyCredential(token, { t1: key.publicKey });
    expect(ok.ok && ok.payload.t === T && ok.payload.e === E && ok.payload.v === 1).toBe(true);
    // Flip one character anywhere in the code: it must never verify.
    for (const at of [5, 30, 60, token.length - 2]) {
      const c = token[at] === "A" ? "B" : "A";
      expect(verifyCredential(token.slice(0, at) + c + token.slice(at + 1), { t1: key.publicKey }).ok).toBe(false);
    }
    expect(verifyCredential(token, {})).toEqual({ ok: false, reason: "unknown_key" });
    expect(verifyCredential("junk", { t1: key.publicKey })).toEqual({ ok: false, reason: "malformed" });
    expect(verifyCredential("AA2:ABC", { t1: key.publicKey })).toEqual({ ok: false, reason: "malformed" });
  });
  it("a code signed by a different key is rejected as forged", () => {
    const other = generateSigningKey("t1");
    expect(verifyCredential(issueCredential(other, T, E, 1), { t1: key.publicKey })).toEqual({ ok: false, reason: "bad_signature" });
  });
  it("still accepts codes in the original AA1 format, and rejects tampered ones", () => {
    const old = issueCredentialAA1(key, T, E, 3);
    const ok = verifyCredential(old, { t1: key.publicKey });
    expect(ok.ok && ok.payload.v === 3).toBe(true);
    const parts = old.split(".");
    const forged = `${parts[0]}.${Buffer.from(JSON.stringify({ t: T, e: E, v: 4, i: 0, k: "t1" })).toString("base64url")}.${parts[2]}`;
    expect(verifyCredential(forged, { t1: key.publicKey })).toEqual({ ok: false, reason: "bad_signature" });
  });
  it("is the same every time for one ticket and version, and different per ticket and version", () => {
    expect(issueCredential(key, T, E, 1, 1000)).toBe(issueCredential(key, T, E, 1, 1000));
    expect(issueCredential(key, T, E, 1, 1000)).not.toBe(issueCredential(key, T, E, 2, 1000));
    expect(issueCredential(key, T, E, 1, 1000)).not.toBe(issueCredential(key, E, T, 1, 1000));
    expect(credentialHash(issueCredential(key, T, E, 1, 1000))).toHaveLength(64);
  });
  it("is much shorter than the original format and holds no personal data", () => {
    const token = issueCredential(key, T, E, 1);
    expect(token.length).toBeLessThan(200);
    expect(token.length).toBeLessThan(issueCredentialAA1(key, T, E, 1).length - 40);
    expect(token).not.toMatch(/@|name/i);
  });
});

describe("ledger postings", () => {
  it("ticket sale balances and never books gross as revenue", () => {
    const j = J.ticketSale({ orderId: "o", orgId: "org", currency: "KES", provider: "mpesa", collected: 265000, face: 250000, buyerFee: 15000, discount: 0, absorbedFee: 0, vatOnFee: 0 });
    expect(J.assertBalanced(j.entries)).toBeTruthy();
    expect(j.entries.find((e) => e.account === "platform_revenue:ticket_fees")?.credit).toBe(15000);
    expect(j.entries.find((e) => e.account === "organiser_payable")?.credit).toBe(250000);
  });
  it("organiser-absorbed fees come out of the organiser's share", () => {
    const j = J.ticketSale({ orderId: "o", orgId: "org", currency: "KES", provider: "mpesa", collected: 250000, face: 250000, buyerFee: 0, discount: 0, absorbedFee: 15000, vatOnFee: 0 });
    expect(j.entries.find((e) => e.account === "organiser_payable")?.credit).toBe(235000);
  });
  it("completion earns commission once funds are held", () => {
    const j = J.bookingCompleted({ bookingId: "b", orgId: "org", currency: "KES", heldAmount: 1000000, commission: 120000, vatOnCommission: 0 });
    expect(j.entries.find((e) => e.account === "vendor_payable")?.credit).toBe(880000);
  });
  it("rejects unbalanced or fractional entries", () => {
    expect(() => J.assertBalanced([{ account: "a", debit: 10, currency: "KES" }])).toThrow(/unbalanced/);
    expect(() => J.assertBalanced([{ account: "a", debit: 1.5, currency: "KES" }, { account: "b", credit: 1.5, currency: "KES" }])).toThrow(/integer/);
  });
});

describe("payouts", () => {
  const now = new Date("2027-03-10T00:00:00Z");
  it("only releases completed, undisputed bookings after the hold and events after settlement days", () => {
    const sources = eligibleSources([
      { kind: "booking", id: "a", completedAt: "2027-03-01T00:00:00Z", disputed: false, amount: 100 },
      { kind: "booking", id: "b", completedAt: "2027-03-09T00:00:00Z", disputed: false, amount: 100 },
      { kind: "booking", id: "c", completedAt: "2027-03-01T00:00:00Z", disputed: true, amount: 100 },
      { kind: "event", id: "d", endedAt: "2027-03-01T00:00:00Z", cancelled: false, amount: 100 },
    ], { serviceHoldDays: 3, ticketSettlementDays: 3 }, now);
    expect(sources.map((s) => s.id)).toEqual(["a", "d"]);
  });
  it("blocks payouts during the payout-detail cool-off", () => {
    expect(payoutBlock({ account: { usableFrom: "2027-03-11T00:00:00Z" }, verified: true, amount: 100 }, now)).toBe("cooloff");
    expect(payoutBlock({ account: null, verified: true, amount: 100 }, now)).toBe("no_account");
    expect(payoutBlock({ account: { usableFrom: "2027-03-01T00:00:00Z" }, verified: true, amount: 100 }, now)).toBeNull();
  });
  it("enforces maker-checker", () => {
    expect(canApprove({ createdBy: "u1", approver: "u1", dual: false }).ok).toBe(false);
    expect(canApprove({ createdBy: "u1", approver: "u2", dual: false })).toEqual({ ok: true, final: true });
    expect(canApprove({ createdBy: "u1", approver: "u2", dual: true })).toEqual({ ok: true, final: false });
    expect(canApprove({ createdBy: "u1", approvedBy: "u2", approver: "u2", dual: true }).ok).toBe(false);
    expect(canApprove({ createdBy: "u1", approvedBy: "u2", approver: "u3", dual: true })).toEqual({ ok: true, final: true });
    expect(needsDualApproval(50_000_000, "KES", { KES: 50_000_000 })).toBe(true);
  });
});

describe("reconciliation", () => {
  it("matches and raises exceptions", () => {
    const rows = parseStatementCsv("reference,amount\nR1,1000\nR2,500\nR2,500\nR9,700");
    const r = reconcile(rows, [{ id: "p1", reference: "R1", amount: 1000, kind: "payment" }, { id: "p2", reference: "R2", amount: 400, kind: "payment" }, { id: "p3", reference: "R3", amount: 10, kind: "payment" }]);
    expect(r.matches.map((m) => m.reference)).toEqual(["R1"]);
    expect(r.exceptions.map((x) => x.reason).sort()).toEqual(["amount_mismatch", "duplicate", "missing_in_platform", "missing_in_statement"]);
  });
  it("rejects non-integer amounts", () => {
    expect(() => parseStatementCsv("reference,amount\nR1,10.5")).toThrow(/integer/);
  });
});

describe("offline check-in conflicts", () => {
  it("earliest device scan wins; later duplicates flagged", () => {
    const { winners, conflicts } = resolveOfflineScans([
      { ticketId: "t1", deviceId: "B", deviceTime: "2027-01-01T18:00:05Z", deviceSeq: 1 },
      { ticketId: "t1", deviceId: "A", deviceTime: "2027-01-01T18:00:01Z", deviceSeq: 7 },
      { ticketId: "t2", deviceId: "A", deviceTime: "2027-01-01T18:01:00Z", deviceSeq: 8 },
    ], new Set(["t2"]));
    expect(winners.map((w) => w.deviceId)).toEqual(["A"]);
    expect(conflicts.map((c) => c.reason).sort()).toEqual(["already_checked_in_online", "duplicate_offline"]);
  });
});

describe("notifications and messaging", () => {
  it("renders templates", () => {
    expect(render("Hi {{name}}, ref {{reference}}", { name: "Wanjiru", reference: "BK-1" })).toBe("Hi Wanjiru, ref BK-1");
  });
  it("detects contact details", () => {
    expect(detectContactDetails("call me on 0712 345 678")).toBe(true);
    expect(detectContactDetails("email me at a@b.co")).toBe(true);
    expect(detectContactDetails("200 guests on 12 June")).toBe(false);
  });
  it("handles quiet hours across midnight", () => {
    expect(inQuietHours(new Date("2027-01-01T23:30:00"), "22:00", "07:00")).toBe(true);
    expect(inQuietHours(new Date("2027-01-01T12:00:00"), "22:00", "07:00")).toBe(false);
  });
  it("normalises Kenyan phone numbers", () => {
    expect(normaliseKenyanPhone("0712 345 678")).toBe("254712345678");
    expect(normaliseKenyanPhone("+254 112 345 678")).toBe("254112345678");
    expect(normaliseKenyanPhone("12345")).toBeNull();
  });
});

describe("planning assistant (grounded)", () => {
  const listings = [
    { id: "l1", name: "Venue A", category: "wedding-venues", city: "nairobi", serviceAreas: ["nairobi"], fromPrice: 30_000_000, currency: "KES", capacity: 300, verified: false, href: "/v/a" },
    { id: "l2", name: "DJ B", category: "djs", city: "mombasa", serviceAreas: ["mombasa"], fromPrice: 100, currency: "KES", capacity: null, verified: false, href: "/v/b" },
    { id: "l3", name: "Big Venue Kisumu", category: "wedding-venues", city: "kisumu", serviceAreas: ["kisumu"], fromPrice: 900_000, currency: "KES", capacity: 500, verified: false, href: "/v/c" },
  ];
  it("parses a free-text brief", () => {
    const p = parsePrompt("Wedding in Nairobi, 250 guests, KSh 2.5 million", [{ slug: "nairobi", name: "Nairobi" }]);
    expect(p).toMatchObject({ occasion: "wedding", city: "nairobi", guests: 250, budget: 250_000_000 });
  });
  it("only cites listings it was given and labels splits indicative", () => {
    const r = plan({ occasion: "wedding", city: "nairobi", guests: 250, budget: 250_000_000, currency: "KES" }, listings);
    expect(r.sources).toEqual(["l1"]);
    expect(r.budgetNote).toMatch(/Indicative/);
    expect(r.budgetSplit.reduce((s, b) => s + b.pct, 0)).toBe(100);
  });
  it("never suggests a professional outside the named city", () => {
    const r = plan({ occasion: "wedding", city: "nairobi", guests: 250, currency: "KES" }, listings);
    expect(r.sources).not.toContain("l3");
  });
});
