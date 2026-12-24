import { describe, expect, it } from "vitest";
import { filterEvents, filterVendors, parseFilters } from "@/lib/discover-filters";
import type { PublicEvent, Vendor } from "@/content/types";

const v = (slug: string, x: Partial<Vendor>): Vendor => ({ slug, name: slug, category: "photographers", city: "nairobi", serviceAreas: [], tagline: "", about: "", currency: "KES", languages: [], packages: [], policies: { cancellation: "", deposit: "" }, faqs: [], motif: "spark", tone: "ink", isDemo: false, ...x } as Vendor);
const e = (slug: string, start: string, prices: number[]): PublicEvent => ({ slug, start, ticketTypes: prices.map((price, i) => ({ id: String(i), name: "T", price, capacity: 10, sold: 0 })) } as unknown as PublicEvent);

describe("discover filters", () => {
  it("parses whole-shilling budgets into minor units and ignores junk", () => {
    expect(parseFilters({ budget: "50,000", rating: "4", verified: "1", sort: "rating" })).toEqual({ budget: 5_000_000, minRating: 4, verifiedOnly: true, sort: "rating" });
    expect(parseFilters({ budget: "abc", rating: "2", sort: "drop table" })).toEqual({ budget: undefined, minRating: undefined, verifiedOnly: false, sort: "recommended" });
  });
  it("filters professionals by budget, rating and verification", () => {
    const list = [v("a", { fromPrice: 1_000_000, rating: { avg: 4.6, count: 3 }, verified: true }), v("b", { fromPrice: 9_000_000 }), v("c", { fromPrice: 2_000_000, rating: { avg: 3.2, count: 1 } })];
    expect(filterVendors(list, { budget: 5_000_000, sort: "recommended" }).map((x) => x.slug)).toEqual(["a", "c"]);
    expect(filterVendors(list, { minRating: 4, sort: "recommended" }).map((x) => x.slug)).toEqual(["a"]);
    expect(filterVendors(list, { verifiedOnly: true, sort: "recommended" }).map((x) => x.slug)).toEqual(["a"]);
  });
  it("sorts by price and puts sponsored first when recommended", () => {
    const list = [v("a", { fromPrice: 3 }), v("b", { fromPrice: 1 }), v("c", { fromPrice: 2, sponsored: true })];
    expect(filterVendors([...list], { sort: "price-asc" }).map((x) => x.slug)).toEqual(["b", "c", "a"]);
    expect(filterVendors([...list], { sort: "recommended" })[0]!.slug).toBe("c");
  });
  it("filters events by cheapest ticket and sorts soonest first", () => {
    const list = [e("late", "2027-03-01T10:00:00Z", [500_000]), e("soon", "2027-01-10T10:00:00Z", [200_000, 900_000]), e("dear", "2027-02-01T10:00:00Z", [5_000_000])];
    expect(filterEvents(list, { budget: 1_000_000, sort: "soonest" }).map((x) => x.slug)).toEqual(["soon", "late"]);
    expect(filterEvents(list, { minRating: 4, sort: "recommended" })).toEqual([]);
  });
});
