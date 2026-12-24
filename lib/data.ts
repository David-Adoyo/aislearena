import { categories, getCategory } from "@/config/categories";
import { getCity, cityCountry } from "@/config/markets";
import { demoEvents, demoOrganisers } from "@/content/demo-events";
import { demoVendors } from "@/content/demo-vendors";
import type { Organiser, PublicEvent, Vendor } from "@/content/types";
import { cache } from "react";
import { DEMO_ENABLED } from "./demo";

/**
 * Read-side data access. Stage 3/7 replace these with Supabase queries behind the
 * same signatures (SearchService interface, masterplan E1). Production records
 * (isDemo = false) will come from the database; until then only demo data exists.
 */

type Sponsored = Awaited<ReturnType<typeof import("./server/billing").activeSponsored>>;
type Catalogue = { vendors: Vendor[]; events: PublicEvent[]; organisers: Organiser[]; photos: Map<string, { src: string; alt: string }[]>; sponsored?: Sponsored };

/**
 * One merged catalogue per request: database records (live listings, on-sale events)
 * plus sample content. A sample record that also exists in the database keeps its rich
 * sample copy but takes live inventory from the database.
 */
let memo: { at: number; p: Promise<Catalogue> } | null = null;
/** Shared for 30 s across requests (sitemaps and route handlers call this many times). */
const catalogue = (): Promise<Catalogue> => {
  if (!memo || Date.now() - memo.at > 30_000) memo = { at: Date.now(), p: loadCatalogue() };
  return memo.p;
};
/** Drop the shared copy after an edit, so the next page render reads fresh data. */
export function invalidateCatalogue() { memo = null; }
const loadCatalogue = cache(async (): Promise<Catalogue> => {
  const base: Catalogue = { vendors: DEMO_ENABLED ? demoVendors : [], events: DEMO_ENABLED ? demoEvents : [], organisers: DEMO_ENABLED ? demoOrganisers : [], photos: new Map() };
  if (typeof window !== "undefined") return base;
  const { loadDbCatalogue } = await import("./server/catalogue");
  const db = await loadDbCatalogue(DEMO_ENABLED);
  if (!db) return base;
  const sponsored = await import("./server/billing").then((m) => m.activeSponsored()).catch(() => undefined);
  const dbEvent = new Map(db.events.map((e) => [e.slug, e]));
  const events = base.events.map((e) => {
    const live = dbEvent.get(e.slug);
    if (!live) return e;
    // Keep sample ids (checkout maps them) but use database sold counts.
    return { ...e, status: live.status, cover: live.cover, ticketTypes: e.ticketTypes.map((t) => ({ ...t, sold: live.ticketTypes.find((x) => x.name === t.name)?.sold ?? t.sold })) };
  });
  const dbVendor = new Map(db.vendors.map((v) => [v.slug, v]));
  const vendorsMerged = base.vendors.map((v) => (dbVendor.get(v.slug)?.cover ? { ...v, cover: dbVendor.get(v.slug)!.cover } : v));
  const have = (list: { slug: string }[]) => new Set(list.map((x) => x.slug));
  const ve = have(base.vendors), ee = have(base.events), oe = have(base.organisers);
  return {
    vendors: [...db.vendors.filter((v) => !ve.has(v.slug)), ...vendorsMerged],
    events: [...db.events.filter((e) => !ee.has(e.slug)), ...events],
    organisers: [...db.organisers.filter((o) => !oe.has(o.slug)), ...base.organisers],
    photos: db.photos,
    sponsored,
  };
});

/**
 * Paid placements: move sponsored items that already match the page to the front and
 * flag them so cards show "Sponsored". Never adds items that don't match the filters.
 */
export async function withSponsoredVendors(list: Vendor[], scope: { category: string; city: string } | "home") {
  const sp = (await catalogue()).sponsored;
  const keys = !sp ? undefined : scope === "home" ? sp.home.vendors : sp.category.get(`${scope.category}:${scope.city}`);
  if (!keys?.size) return list;
  const top = list.filter((v) => keys.has(v.slug)).map((v) => ({ ...v, sponsored: true }));
  return [...top, ...list.filter((v) => !keys.has(v.slug))];
}
export async function withSponsoredEvents(list: PublicEvent[], scope: { city: string } | "home") {
  const sp = (await catalogue()).sponsored;
  const keys = !sp ? undefined : scope === "home" ? sp.home.events : sp.events.get(scope.city);
  if (!keys?.size) return list;
  const top = list.filter((e) => keys.has(e.slug)).map((e) => ({ ...e, sponsored: true }));
  return [...top, ...list.filter((e) => !keys.has(e.slug))];
}
const vendors = async () => (await catalogue()).vendors;
const events = async () => (await catalogue()).events;
const organisers = async () => (await catalogue()).organisers;

/** Uploaded photos for a vendor (by slug) or event (by slug). */
export async function vendorPhotos(slug: string) {
  return (await catalogue()).photos.get(`vendor:${slug}`) ?? [];
}
export async function eventPhotos(slug: string) {
  return (await catalogue()).photos.get(`event-slug:${slug}`) ?? [];
}

/** Photos the organiser added after the event (the recap gallery). */
export async function eventRecapPhotos(slug: string) {
  return (await catalogue()).photos.get(`recap-slug:${slug}`) ?? [];
}

/**
 * Sample listings live only in the Demo section (/demo). Public lists leave them out unless a
 * caller asks for them: "include" (a sample organiser's own page) or "only" (the Demo section).
 */
export type DemoScope = "exclude" | "include" | "only";
const inScope = (x: { isDemo?: boolean }, demo: DemoScope = "exclude") =>
  demo === "include" || (demo === "only" ? !!x.isDemo : !x.isDemo);

export async function listVendors(filter: { category?: string; group?: string; city?: string; country?: string; venuesOnly?: boolean; q?: string; demo?: DemoScope } = {}) {
  const q = filter.q?.trim().toLowerCase();
  return (await vendors()).filter((v) => {
    if (!inScope(v, filter.demo)) return false;
    if (filter.category && v.category !== filter.category) return false;
    if (filter.group && getCategory(v.category)?.group !== filter.group) return false;
    if (filter.city && v.city !== filter.city && !v.serviceAreas.includes(filter.city)) return false;
    if (filter.country && getCity(v.city)?.country !== filter.country) return false;
    if (filter.venuesOnly && !v.venue) return false;
    if (q && !`${v.name} ${v.tagline} ${v.about} ${getCategory(v.category)?.name.en ?? ""}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export async function getVendor(slug: string) {
  return (await vendors()).find((v) => v.slug === slug);
}

export function isPast(e: PublicEvent, now = Date.now()) {
  return new Date(e.end).getTime() < now;
}

export async function listEvents(filter: { city?: string; country?: string; type?: string; organiser?: string; includePast?: boolean; q?: string; demo?: DemoScope } = {}) {
  const q = filter.q?.trim().toLowerCase();
  return (await events())
    .filter((e) => {
      if (!inScope(e, filter.demo)) return false;
      if (!filter.includePast && isPast(e)) return false;
      if (filter.city && e.city !== filter.city) return false;
      if (filter.country && getCity(e.city)?.country !== filter.country) return false;
      if (filter.type && e.type !== filter.type) return false;
      if (filter.organiser && e.organiser !== filter.organiser) return false;
      if (q && !`${e.title} ${e.summary} ${e.venueName} ${getCity(e.city)?.name ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

export async function getEvent(slug: string) {
  return (await events()).find((e) => e.slug === slug);
}

export async function getOrganiser(slug: string) {
  return (await organisers()).find((o) => o.slug === slug);
}
export async function listOrganisers(demo: DemoScope = "exclude") {
  return (await organisers()).filter((o) => inScope(o, demo));
}

/** Live, non-demo listings — the only count that may unlock indexing (thin-page rule). */
export async function liveListingCount(category: string, city?: string) {
  return (await listVendors({ category, city })).filter((v) => !v.isDemo).length;
}

export function eventCity(e: PublicEvent) {
  const city = getCity(e.city);
  if (!city) throw new Error(`Unknown city ${e.city}`);
  return { city, country: cityCountry(city) };
}

export function vendorCity(v: Vendor) {
  const city = getCity(v.city);
  if (!city) throw new Error(`Unknown city ${v.city}`);
  return { city, country: cityCountry(city) };
}

export function lowestPrice(e: PublicEvent) {
  const prices = e.ticketTypes.map((t) => t.price);
  return Math.min(...prices);
}

export function availability(t: { capacity: number; sold: number }) {
  const left = t.capacity - t.sold;
  if (left <= 0) return "sold_out" as const;
  if (left / t.capacity <= 0.1) return "few_left" as const;
  return "on_sale" as const;
}

export async function categoriesWithListings() {
  const all = (await vendors()).filter((v) => !v.isDemo);
  return categories.filter((c) => all.some((v) => v.category === c.slug));
}
