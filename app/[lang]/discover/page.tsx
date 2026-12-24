import type { Metadata } from "next";
import { DEMO_ENABLED } from "@/lib/demo";
import Link from "next/link";
import { categories, getCategory } from "@/config/categories";
import { cities, cityCountry, getCity } from "@/config/markets";
import { eventTypes, getEventType } from "@/config/occasions";
import { fill } from "@/i18n";
import { EventCard, VendorCard } from "@/components/cards";
import { Breadcrumbs, ButtonLink, Container, EmptyState, PageHero } from "@/components/ui";
import { listEvents, listVendors } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";
import { cn } from "@/lib/cn";
import { ResultsMap, type MapPoint } from "@/components/results-map";

export async function generateMetadata({ params }: PageProps<"/[lang]/discover">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  // Search results are useful to visitors but are not landing pages: keep them out of the index.
  return pageMetadata({ title: t.discover.title, description: t.discover.lead, path: "/discover", locale, noindex: true });
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Discover({ params, searchParams }: PageProps<"/[lang]/discover">) {
  const { locale, t, L } = await resolveLocale(params);
  const sp = await searchParams;
  const type = (["services", "venues", "events"].includes(one(sp.type)) ? one(sp.type) : "all") as "all" | "services" | "venues" | "events";
  const q = one(sp.q).slice(0, 100);
  const category = getCategory(one(sp.category))?.slug ?? "";
  const city = getCity(one(sp.city))?.slug ?? "";
  const kind = getEventType(one(sp.kind))?.slug ?? "";

  const vendors = type === "events" ? [] : (await listVendors({ category: category || undefined, city: city || undefined, venuesOnly: type === "venues", q }));
  const events = type === "services" || type === "venues" ? [] : (await listEvents({ city: city || undefined, type: kind || undefined, q }));
  const count = vendors.length + events.length;
  const view = one(sp.view) === "map" ? "map" : "list";
  const points: MapPoint[] = cities.flatMap((c) => {
    const services = vendors.filter((v) => v.city === c.slug).length;
    const evs = events.filter((e) => e.city === c.slug).length;
    if (!services && !evs) return [];
    const u = new URLSearchParams();
    if (type !== "all") u.set("type", type);
    if (q) u.set("q", q);
    if (category) u.set("category", category);
    u.set("city", c.slug);
    return [{ slug: c.slug, name: `${c.name}, ${cityCountry(c).name}`, lat: c.lat, lng: c.lng, services, events: evs, href: `${L("/discover")}?${u}` }];
  });
  const viewHref = (vw: "list" | "map") => {
    const u = new URLSearchParams();
    for (const [k, val] of Object.entries(sp)) if (k !== "view" && typeof val === "string" && val) u.set(k, val);
    if (vw === "map") u.set("view", "map");
    return `${L("/discover")}${u.size ? `?${u}` : ""}`;
  };

  const tabHref = (tp: string) => {
    const u = new URLSearchParams();
    if (tp !== "all") u.set("type", tp);
    if (q) u.set("q", q);
    if (city) u.set("city", city);
    return `${L("/discover")}${u.size ? `?${u}` : ""}`;
  };
  const select = "h-12 w-full rounded-full border-0 bg-white px-5 text-sm ring-1 ring-apricot/60 focus:ring-2 focus:ring-navy";

  return (
    <>
      <PageHero title={t.discover.title} lead={t.discover.lead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.discover.title }]} />} />
      <Container className="py-10">
        <nav aria-label={t.discover.title} className="flex flex-wrap gap-2">
          {(["all", "services", "venues", "events"] as const).map((tp) => (
            <Link key={tp} href={tabHref(tp)} aria-current={type === tp ? "page" : undefined} className={cn("rounded-full px-5 py-2.5 text-sm font-semibold transition-colors", type === tp ? "bg-navy text-apricot" : "bg-mist text-navy hover:bg-apricot")}>
              {t.discover[tp]}
            </Link>
          ))}
        </nav>
        <form method="get" action={L("/discover")} className="mt-6 grid gap-3 bg-mist p-4 ring-1 ring-apricot/60 sm:grid-cols-2 sm:p-5 lg:grid-cols-[2fr_1.4fr_1.4fr_auto_auto]">
          {type !== "all" && <input type="hidden" name="type" value={type} />}
          <label className="block">
            <span className="sr-only">{t.discover.keyword}</span>
            <input name="q" defaultValue={q} placeholder={t.discover.keyword} className={select} />
          </label>
          {type !== "events" ? (
            <label className="block">
              <span className="sr-only">{t.discover.category}</span>
              <select name="category" defaultValue={category} className={select}>
                <option value="">{t.discover.anyCategory}</option>
                {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name[locale]}</option>)}
              </select>
            </label>
          ) : (
            <label className="block">
              <span className="sr-only">{t.home.fieldKind}</span>
              <select name="kind" defaultValue={kind} className={select}>
                <option value="">{t.discover.anyCategory}</option>
                {eventTypes.map((c) => <option key={c.slug} value={c.slug}>{c.name[locale]}</option>)}
              </select>
            </label>
          )}
          <label className="block">
            <span className="sr-only">{t.discover.city}</span>
            <select name="city" defaultValue={city} className={select}>
              <option value="">{t.discover.anyCity}</option>
              {cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}, {cityCountry(c).name}</option>)}
            </select>
          </label>
          <button type="submit" className="h-12 rounded-full bg-navy px-7 text-sm font-semibold text-white transition-colors hover:bg-apricot hover:text-navy">{t.discover.apply}</button>
          <Link href={L("/discover")} className="inline-flex h-12 items-center justify-center px-3 text-sm font-semibold text-ink-2 underline underline-offset-4">{t.discover.clear}</Link>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-3" role="status">{fill(t.discover.results, { n: count })}</p>
          <div className="flex gap-1 rounded-full bg-mist p-1 text-sm font-bold">
            <Link href={viewHref("list")} aria-current={view === "list" ? "page" : undefined} className={cn("rounded-full px-4 py-1.5", view === "list" ? "bg-navy text-white" : "text-navy")}>List</Link>
            <Link href={viewHref("map")} aria-current={view === "map" ? "page" : undefined} className={cn("rounded-full px-4 py-1.5", view === "map" ? "bg-navy text-white" : "text-navy")}>Map</Link>
          </div>
        </div>

        {view === "map" && count > 0 ? (
          <div className="mt-6">
            <ResultsMap points={points} labels={{ services: t.discover.services.toLowerCase(), events: t.discover.events.toLowerCase(), show: t.discover.apply }} />
            <p className="mt-2 text-xs text-ink-3">Places are shown by city. Exact addresses are shared once you book.</p>
          </div>
        ) : count === 0 ? (
          <div className="mt-6">
            <EmptyState title={t.discover.noResults} body={t.discover.noResultsBody} action={<span className="flex flex-wrap gap-3"><ButtonLink href={L("/plan")}>{t.home.ctaPlan}</ButtonLink>{DEMO_ENABLED && <ButtonLink href={L("/demo")} variant="secondary">{t.demo.teaserCta}</ButtonLink>}</span>} />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vendors.map((v) => <div key={v.slug} className="lift"><VendorCard vendor={v} locale={locale} t={t} /></div>)}
            {events.map((e) => <div key={e.slug} className="lift"><EventCard event={e} locale={locale} t={t} /></div>)}
          </div>
        )}
      </Container>
    </>
  );
}
