import type { Metadata } from "next";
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

  const vendors = type === "events" ? [] : listVendors({ category: category || undefined, city: city || undefined, venuesOnly: type === "venues", q });
  const events = type === "services" || type === "venues" ? [] : listEvents({ city: city || undefined, type: kind || undefined, q });
  const count = vendors.length + events.length;

  const tabHref = (tp: string) => {
    const u = new URLSearchParams();
    if (tp !== "all") u.set("type", tp);
    if (q) u.set("q", q);
    if (city) u.set("city", city);
    return `${L("/discover")}${u.size ? `?${u}` : ""}`;
  };
  const select = "h-12 w-full rounded-[var(--radius-md)] border border-sand bg-white px-3 text-sm";

  return (
    <>
      <PageHero title={t.discover.title} lead={t.discover.lead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.discover.title }]} />} />
      <Container className="py-10">
        <nav aria-label={t.discover.title} className="flex flex-wrap gap-2">
          {(["all", "services", "venues", "events"] as const).map((tp) => (
            <Link key={tp} href={tabHref(tp)} aria-current={type === tp ? "page" : undefined} className={cn("rounded-full border px-4 py-2 text-sm font-semibold", type === tp ? "border-charcoal bg-charcoal text-ivory" : "border-sand hover:border-charcoal")}>
              {t.discover[tp]}
            </Link>
          ))}
        </nav>
        <form method="get" action={L("/discover")} className="mt-6 grid gap-3 rounded-[var(--radius-lg)] border border-sand bg-champagne/50 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.4fr_1.4fr_auto_auto]">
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
          <button type="submit" className="h-12 rounded-full bg-charcoal px-6 text-sm font-semibold text-ivory">{t.discover.apply}</button>
          <Link href={L("/discover")} className="inline-flex h-12 items-center justify-center px-3 text-sm font-semibold text-ink-2 underline underline-offset-4">{t.discover.clear}</Link>
        </form>

        <p className="mt-8 text-sm text-ink-3" role="status">{fill(t.discover.results, { n: count })}</p>

        {count === 0 ? (
          <div className="mt-6">
            <EmptyState title={t.discover.noResults} body={t.discover.noResultsBody} action={<ButtonLink href={L("/plan")}>{t.home.ctaPlan}</ButtonLink>} />
          </div>
        ) : (
          <div className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vendors.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}
            {events.map((e) => <EventCard key={e.slug} event={e} locale={locale} t={t} />)}
          </div>
        )}
      </Container>
    </>
  );
}
