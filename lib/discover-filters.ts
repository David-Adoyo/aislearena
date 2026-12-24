import type { PublicEvent, Vendor } from "@/content/types";

/** Discovery filters and sorting (masterplan §5). Pure, so the rules are unit-tested. */
export const SORTS = ["recommended", "price-asc", "price-desc", "rating", "soonest"] as const;
export type Sort = (typeof SORTS)[number];
export type DiscoverFilters = { budget?: number; minRating?: number; verifiedOnly?: boolean; sort: Sort };

const RATINGS = [3, 4, 4.5];

/** Parse query values. Budget is in whole currency units (e.g. KSh), stored as minor units. */
export function parseFilters(sp: { budget?: string; rating?: string; verified?: string; sort?: string }, exponent = 2): DiscoverFilters {
  const b = Number((sp.budget ?? "").replace(/[^\d.]/g, ""));
  const r = Number(sp.rating);
  return {
    budget: Number.isFinite(b) && b > 0 ? Math.round(b * 10 ** exponent) : undefined,
    minRating: RATINGS.includes(r) ? r : undefined,
    verifiedOnly: sp.verified === "1",
    sort: (SORTS as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as Sort) : "recommended",
  };
}

const eventFrom = (e: PublicEvent) => (e.ticketTypes.length ? Math.min(...e.ticketTypes.map((t) => t.price)) : undefined);

export function filterVendors(list: Vendor[], f: DiscoverFilters): Vendor[] {
  const out = list.filter((v) =>
    (f.budget === undefined || (v.fromPrice !== undefined && v.fromPrice <= f.budget)) &&
    (f.minRating === undefined || (v.rating !== undefined && v.rating.avg >= f.minRating)) &&
    (!f.verifiedOnly || !!v.verified));
  const price = (v: Vendor) => v.fromPrice ?? Number.POSITIVE_INFINITY;
  if (f.sort === "price-asc") return out.sort((a, b) => price(a) - price(b));
  if (f.sort === "price-desc") return out.sort((a, b) => (b.fromPrice ?? -1) - (a.fromPrice ?? -1));
  if (f.sort === "rating") return out.sort((a, b) => (b.rating?.avg ?? 0) - (a.rating?.avg ?? 0) || (b.rating?.count ?? 0) - (a.rating?.count ?? 0));
  // Recommended: paid placements first (always labelled), then verified, then rated.
  return out.sort((a, b) => Number(!!b.sponsored) - Number(!!a.sponsored) || Number(!!b.verified) - Number(!!a.verified) || (b.rating?.avg ?? 0) - (a.rating?.avg ?? 0));
}

export function filterEvents(list: PublicEvent[], f: DiscoverFilters): PublicEvent[] {
  // Rating and verification apply to professionals and venues, not events.
  if (f.minRating !== undefined || f.verifiedOnly) return [];
  const out = list.filter((e) => f.budget === undefined || (eventFrom(e) ?? Infinity) <= f.budget);
  const price = (e: PublicEvent) => eventFrom(e) ?? Number.POSITIVE_INFINITY;
  if (f.sort === "price-asc") return out.sort((a, b) => price(a) - price(b));
  if (f.sort === "price-desc") return out.sort((a, b) => (eventFrom(b) ?? -1) - (eventFrom(a) ?? -1));
  if (f.sort === "soonest" || f.sort === "recommended") return out.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return out;
}
