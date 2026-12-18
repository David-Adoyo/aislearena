import type { Locale } from "@/i18n/config";

/**
 * Market registry. Aisle & Arena launches in Kenya only (see docs/adr/0001);
 * the shape stays multi-country so more markets can be added later.
 * Countries carry currency, formatting locale and the
 * local ways people expect to pay; cities carry timezone and editorial context.
 *
 * Payment methods listed here describe what checkout is *designed* to support in a
 * market. They are not claims that a provider is live — see /docs/integrations.md.
 */

export type RegionId = "africa" | "europe" | "middle-east" | "asia-pacific" | "americas";

export const regions: { id: RegionId; name: string }[] = [{ id: "africa", name: "Africa" }];

export type Country = {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  region: RegionId;
  currency: string; // ISO 4217
  formatLocale: string; // BCP 47, used for Intl number/date formatting
  siteLocale: Locale; // best default site language
  dialCode: string;
  payments: string[];
};

export const countries: Country[] = [
  { code: "KE", name: "Kenya", region: "africa", currency: "KES", formatLocale: "en-KE", siteLocale: "en", dialCode: "+254", payments: ["M-Pesa", "Cards", "Bank transfer"] },
];

export type City = {
  slug: string;
  name: string;
  country: string; // ISO alpha-2
  timezone: string; // IANA
  lat: number;
  lng: number;
  /** One or two sentences of unique editorial context. Never statistics we cannot source. */
  blurb: string;
  /** Occasions this city is known for hosting — used for internal linking and copy. */
  known: string[];
};

export const cities: City[] = [
  { slug: "nairobi", name: "Nairobi", country: "KE", timezone: "Africa/Nairobi", lat: -1.2921, lng: 36.8219, blurb: "Garden weddings in Karen, ruracios that fill a compound, rooftop launches in Westlands and gospel concerts that run late — Nairobi celebrates at every scale.", known: ["weddings", "ruracio", "corporate", "concerts"] },
  { slug: "mombasa", name: "Mombasa", country: "KE", timezone: "Africa/Nairobi", lat: -4.0435, lng: 39.6682, blurb: "Ocean-front ceremonies, Swahili-coast cuisine and Old Town backdrops make Mombasa a favourite for destination weddings and festive escapes.", known: ["destination-weddings", "beach", "festivals"] },
  { slug: "kisumu", name: "Kisumu", country: "KE", timezone: "Africa/Nairobi", lat: -0.0917, lng: 34.768, blurb: "Lakeside sunsets on Victoria give Kisumu celebrations a setting few cities can match, from intimate dinners to full-day weddings.", known: ["weddings", "private-dinners"] },
  { slug: "nakuru", name: "Nakuru", country: "KE", timezone: "Africa/Nairobi", lat: -0.3031, lng: 36.08, blurb: "A fast-growing city in the Rift Valley, with lakeside gardens, country estates and space for big family celebrations.", known: ["weddings", "corporate"] },
  { slug: "naivasha", name: "Naivasha", country: "KE", timezone: "Africa/Nairobi", lat: -0.7167, lng: 36.4333, blurb: "Lakeshore lawns and resort venues an easy drive from Nairobi make Naivasha a favourite for weekend weddings and company retreats.", known: ["weddings", "retreats", "corporate"] },
  { slug: "eldoret", name: "Eldoret", country: "KE", timezone: "Africa/Nairobi", lat: 0.5143, lng: 35.2698, blurb: "The highland home of Kenya's running champions, with a busy calendar of weddings, church events and community celebrations.", known: ["weddings", "faith"] },
  { slug: "diani", name: "Diani", country: "KE", timezone: "Africa/Nairobi", lat: -4.3167, lng: 39.5833, blurb: "A long white-sand beach south of Mombasa, chosen for barefoot weddings, beach parties and destination celebrations.", known: ["destination-weddings", "beach"] },
  { slug: "nanyuki", name: "Nanyuki", country: "KE", timezone: "Africa/Nairobi", lat: 0.0167, lng: 37.0667, blurb: "On the equator at the foot of Mount Kenya, with ranch and garden venues for intimate weddings and retreats.", known: ["weddings", "retreats"] },
];

const countryByCode = new Map(countries.map((c) => [c.code, c]));
const cityBySlug = new Map(cities.map((c) => [c.slug, c]));

export function getCountry(code: string | undefined | null): Country | undefined {
  return code ? countryByCode.get(code.toUpperCase()) : undefined;
}
export function getCity(slug: string | undefined | null): City | undefined {
  return slug ? cityBySlug.get(slug) : undefined;
}
export function cityCountry(city: City): Country {
  const country = countryByCode.get(city.country);
  if (!country) throw new Error(`Unknown country ${city.country} for ${city.slug}`);
  return country;
}
export function citiesInRegion(region: RegionId): City[] {
  return cities.filter((c) => countryByCode.get(c.country)?.region === region);
}
export function citiesInCountry(code: string): City[] {
  return cities.filter((c) => c.country === code);
}

/** Fallback market when geolocation is unavailable. */
export const defaultCountry = "KE";
