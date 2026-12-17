import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cities, cityCountry, getCity } from "@/config/markets";
import { eventTypes, getEventType } from "@/config/occasions";
import { fill } from "@/i18n";
import { locales } from "@/i18n/config";
import { EventsListing } from "@/components/events-listing";
import { Breadcrumbs, PageHero } from "@/components/ui";
import { listEvents, withSponsoredEvents } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const revalidate = 300;
export const dynamicParams = false;
export function generateStaticParams() {
  const facets = [...eventTypes.map((e) => e.slug), ...cities.map((c) => c.slug)];
  return locales.flatMap((lang) => facets.map((facet) => ({ lang, facet })));
}

function resolve(facet: string) {
  const type = getEventType(facet);
  const city = getCity(facet);
  return { type, city };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/events/[facet]">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  const { type, city } = resolve((await params).facet);
  if (!type && !city) return {};
  const name = type ? type.name[locale] : fill(t.locations.eventsIn, { city: city!.name });
  const events = (await listEvents(type ? { type: type.slug } : { city: city!.slug })).filter((e) => !e.isDemo);
  return pageMetadata({
    title: type ? `${name} — tickets worldwide` : `${name}, ${cityCountry(city!).name} — tickets & what's on`,
    description: city ? `${city.blurb} Find upcoming concerts, festivals and conferences with all-in ticket prices.` : t.home.eventsLead,
    path: `/events/${(await params).facet}`,
    locale,
    noindex: events.length === 0, // thin-page rule: no live events, no index
  });
}

export default async function EventFacetPage({ params }: PageProps<"/[lang]/events/[facet]">) {
  const { locale, t, L } = await resolveLocale(params);
  const { type, city } = resolve((await params).facet);
  if (!type && !city) notFound();
  const title = type ? type.name[locale] : fill(t.locations.eventsIn, { city: city!.name });
  const found = await listEvents(type ? { type: type.slug } : { city: city!.slug });
  const events = city ? await withSponsoredEvents(found, { city: city.slug }) : found;
  return (
    <>
      <PageHero eyebrow="Arena" title={title} lead={city ? city.blurb : t.home.eventsLead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.events, href: L("/events") }, { name: title }]} />} />
      <EventsListing events={events} locale={locale} t={t} active={type?.slug} />
    </>
  );
}
