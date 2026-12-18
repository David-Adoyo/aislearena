import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, groups } from "@/config/categories";
import { cities, citiesInCountry, cityCountry, getCity } from "@/config/markets";
import { fill } from "@/i18n";
import { locales } from "@/i18n/config";
import { EventCard, VendorCard } from "@/components/cards";
import { JsonLd } from "@/components/json-ld";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { Breadcrumbs, Container, Section, TextLink } from "@/components/ui";
import { listEvents, listVendors } from "@/lib/data";
import { breadcrumbLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => cities.map((c) => ({ lang, city: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/locations/[city]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const city = getCity((await params).city);
  if (!city) return {};
  const country = cityCountry(city);
  return pageMetadata({
    title: `Events, venues & event professionals in ${city.name}, ${country.name}`,
    description: city.blurb.slice(0, 158),
    path: `/locations/${city.slug}`,
    locale,
  });
}

export default async function CityPage({ params }: PageProps<"/[lang]/locations/[city]">) {
  const { locale, t, L } = await resolveLocale(params);
  const city = getCity((await params).city);
  if (!city) notFound();
  const country = cityCountry(city);
  const events = (await listEvents({ city: city.slug })).slice(0, 3);
  const vendors = (await listVendors({ city: city.slug })).slice(0, 4);
  const siblings = citiesInCountry(country.code).filter((c) => c.slug !== city.slug);
  const crumbs = [{ name: t.common.home, path: L("/") }, { name: t.locations.title, path: L("/locations") }, { name: city.name, path: L(`/locations/${city.slug}`) }];
  const placeLd = {
    "@context": "https://schema.org", "@type": "City", name: city.name,
    containedInPlace: { "@type": "Country", name: country.name },
    geo: { "@type": "GeoCoordinates", latitude: city.lat, longitude: city.lng },
  };
  return (
    <>
      <JsonLd data={[breadcrumbLd(crumbs), placeLd]} />
      <header className="border-b hairline">
        <Container className="grid gap-10 pb-14 pt-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <Breadcrumbs items={crumbs.map((c) => ({ name: c.name, href: c.path }))} />
            <p className="eyebrow mb-4 mt-10">{country.name} · {t.regions[country.region]}</p>
            <h1 className="display text-[3rem] leading-none sm:text-[4.6rem]">{city.name}</h1>
            <p className="mt-6 max-w-2xl text-xl leading-relaxed text-ink-2" lang="en">{city.blurb}</p>
            <dl className="mt-8 grid max-w-2xl grid-cols-2 gap-6 border-t border-sand pt-6 text-sm sm:grid-cols-3">
              <div><dt className="text-ink-3">{t.locations.currency}</dt><dd className="mt-1 font-semibold">{country.currency}</dd></div>
              <div><dt className="text-ink-3">{t.locations.timezone}</dt><dd className="mt-1 font-semibold">{city.timezone.replace(/_/g, " ")}</dd></div>
              <div className="col-span-2 sm:col-span-1"><dt className="text-ink-3">{t.locations.payments}</dt><dd className="mt-1 font-semibold">{country.payments.join(" · ")}</dd><dd className="mt-1 text-xs text-ink-3">{t.locations.paymentsNote}</dd></div>
            </dl>
          </div>
          <Plate photo={slotPhoto(`city.${city.slug}`)?.src} label={slotPhoto(`city.${city.slug}`)?.alt} sizes="(min-width: 1024px) 40vw, 1px" motif="arch" tone="charcoal" className="hidden aspect-[4/5] rounded-t-[240px] rounded-b-[var(--radius-xl)] lg:block" />
        </Container>
      </header>

      <Section labelledBy="services">
        <Container>
          <h2 id="services" className="display text-3xl sm:text-4xl">{fill(t.locations.servicesIn, { city: city.name })}</h2>
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {groups.map((g) => (
              <div key={g.id}>
                <h3 className="text-xs font-semibold text-gold-text">{g.name[locale]}</h3>
                <ul className="mt-3 space-y-1.5">
                  {categories.filter((c) => c.group === g.id).map((c) => (
                    <li key={c.slug}><Link href={L(`/${c.slug}/${city.slug}`)} className="text-ink-2 hover:text-charcoal hover:underline underline-offset-4">{c.name[locale]}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {vendors.length > 0 && <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{vendors.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}</div>}
        </Container>
      </Section>

      <Section tone="champagne" labelledBy="events">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="events" className="display text-3xl sm:text-4xl">{fill(t.locations.eventsIn, { city: city.name })}</h2>
            <TextLink href={L(`/events/${city.slug}`)}>{t.common.viewAll}</TextLink>
          </div>
          {events.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <EventCard key={e.slug} event={e} locale={locale} t={t} />)}</div>
          ) : (
            <p className="mt-6 max-w-xl text-ink-2">{t.home.launchingBody} <Link href={L("/organise")} className="font-semibold underline underline-offset-4">{t.home.joinOrganiser}</Link></p>
          )}
          <div className="mt-10"><TextLink href={L(`/venues/${city.slug}`)}>{fill(t.locations.venuesIn, { city: city.name })}</TextLink></div>
        </Container>
      </Section>

      {siblings.length > 0 && (
        <Container className="py-14">
          <h2 className="text-sm font-semibold text-ink-3">{country.name}</h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">{siblings.map((c) => <li key={c.slug}><Link href={L(`/locations/${c.slug}`)} className="display text-xl hover:text-gold-text">{c.name}</Link></li>)}</ul>
        </Container>
      )}
    </>
  );
}
