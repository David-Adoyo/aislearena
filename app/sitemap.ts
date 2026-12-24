import { eventPath, vendorPath } from "@/lib/urls";
import type { MetadataRoute } from "next";
import { categories } from "@/config/categories";
import { cities } from "@/config/markets";
import { commercial } from "@/config/site";
import { eventTypes } from "@/config/occasions";
import { guides } from "@/content/guides";
import { defaultLocale, localeMeta, localePath, locales } from "@/i18n/config";
import { liveListingCount, listEvents, listOrganisers, listVendors } from "@/lib/data";
import { absoluteUrl } from "@/lib/seo";

/**
 * Only indexable URLs go in the sitemap: no demo records, no noindex (thin) pages,
 * no checkout/discover. Translated pages carry their hreflang alternates.
 */
type Entry = MetadataRoute.Sitemap[number];

function translated(path: string, opts: Partial<Entry> = {}): Entry[] {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[localeMeta[l].hreflang] = absoluteUrl(localePath(l, path));
  languages["x-default"] = absoluteUrl(localePath(defaultLocale, path));
  return locales.map((l) => ({ url: absoluteUrl(localePath(l, path)), alternates: { languages }, ...opts }));
}
const englishOnly = (path: string, opts: Partial<Entry> = {}): Entry => ({ url: absoluteUrl(path), ...opts });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const out: Entry[] = [];
  out.push(...translated("/", { changeFrequency: "daily", priority: 1 }));
  for (const p of ["/events", "/venues", "/locations", "/plan", "/plan/assistant", "/how-it-works", "/trust", "/pricing", "/become-a-vendor", "/sell-tickets"])
    out.push(...translated(p, { changeFrequency: "weekly", priority: 0.7 }));
  for (const p of ["/guides", "/inspiration", "/help", "/legal/terms", "/legal/privacy", "/legal/cookies", "/legal/refunds"])
    out.push(englishOnly(p, { changeFrequency: "monthly", priority: 0.4 }));
  for (const g of guides) out.push(englishOnly(`/guides/${g.slug}`, { lastModified: g.updated, changeFrequency: "monthly", priority: 0.6 }));
  for (const c of categories) {
    out.push(...translated(`/${c.slug}`, { changeFrequency: "weekly", priority: 0.8 }));
    for (const city of cities)
      if ((await liveListingCount(c.slug, city.slug)) >= commercial.minListingsForIndex) out.push(...translated(`/${c.slug}/${city.slug}`, { changeFrequency: "daily", priority: 0.8 }));
  }
  for (const city of cities) {
    out.push(...translated(`/locations/${city.slug}`, { changeFrequency: "weekly", priority: 0.6 }));
    if ((await listVendors({ city: city.slug, venuesOnly: true })).filter((v) => !v.isDemo).length >= commercial.minListingsForIndex)
      out.push(...translated(`/venues/${city.slug}`, { changeFrequency: "daily", priority: 0.7 }));
    if ((await listEvents({ city: city.slug })).some((e) => !e.isDemo)) out.push(...translated(`/events/${city.slug}`, { changeFrequency: "daily", priority: 0.7 }));
  }
  for (const t of eventTypes) if ((await listEvents({ type: t.slug })).some((e) => !e.isDemo)) out.push(...translated(`/events/${t.slug}`, { changeFrequency: "daily", priority: 0.7 }));
  for (const v of (await listVendors())) if (!v.isDemo) out.push(...translated(vendorPath(v), { changeFrequency: "weekly", priority: 0.6 }));
  for (const e of (await listEvents())) if (!e.isDemo) out.push(...translated(eventPath(e), { changeFrequency: "daily", priority: 0.8 }));
  for (const o of (await listOrganisers())) if (!o.isDemo) out.push(...translated(`/organisers/${o.slug}`, { changeFrequency: "weekly", priority: 0.5 }));
  return out;
}
