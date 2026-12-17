import { categories, getCategory } from "@/config/categories";
import { getCity, cityCountry } from "@/config/markets";
import { demoEvents, demoOrganisers } from "@/content/demo-events";
import { demoVendors } from "@/content/demo-vendors";
import type { Organiser, PublicEvent, Vendor } from "@/content/types";
import { DEMO_ENABLED } from "./demo";

/**
 * Read-side data access. Stage 3/7 replace these with Supabase queries behind the
 * same signatures (SearchService interface, masterplan E1). Production records
 * (isDemo = false) will come from the database; until then only demo data exists.
 */

const vendors = (): Vendor[] => (DEMO_ENABLED ? demoVendors : []);
const events = (): PublicEvent[] => (DEMO_ENABLED ? demoEvents : []);
const organisers = (): Organiser[] => (DEMO_ENABLED ? demoOrganisers : []);

export function listVendors(filter: { category?: string; group?: string; city?: string; country?: string; venuesOnly?: boolean; q?: string } = {}) {
  const q = filter.q?.trim().toLowerCase();
  return vendors().filter((v) => {
    if (filter.category && v.category !== filter.category) return false;
    if (filter.group && getCategory(v.category)?.group !== filter.group) return false;
    if (filter.city && v.city !== filter.city && !v.serviceAreas.includes(filter.city)) return false;
    if (filter.country && getCity(v.city)?.country !== filter.country) return false;
    if (filter.venuesOnly && !v.venue) return false;
    if (q && !`${v.name} ${v.tagline} ${v.about} ${getCategory(v.category)?.name.en ?? ""}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function getVendor(slug: string) {
  return vendors().find((v) => v.slug === slug);
}

export function isPast(e: PublicEvent, now = Date.now()) {
  return new Date(e.end).getTime() < now;
}

export function listEvents(filter: { city?: string; country?: string; type?: string; organiser?: string; includePast?: boolean; q?: string } = {}) {
  const q = filter.q?.trim().toLowerCase();
  return events()
    .filter((e) => {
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

export function getEvent(slug: string) {
  return events().find((e) => e.slug === slug);
}

export function getOrganiser(slug: string) {
  return organisers().find((o) => o.slug === slug);
}
export function listOrganisers() {
  return organisers();
}

/** Live, non-demo listings — the only count that may unlock indexing (thin-page rule). */
export function liveListingCount(category: string, city?: string) {
  return listVendors({ category, city }).filter((v) => !v.isDemo).length;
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

export function categoriesWithListings() {
  return categories.filter((c) => listVendors({ category: c.slug }).length > 0);
}
