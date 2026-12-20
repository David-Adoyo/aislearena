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
import { Breadcrumbs, ButtonLink, Container, Section, TextLink } from "@/components/ui";
import { SectionTitle } from "@/components/detail-hero";
import { KangaBorder, Star, Sticker } from "@/components/flair";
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
  const photo = slotPhoto(`city.${city.slug}`);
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
      <Container className="pt-8"><Breadcrumbs items={crumbs.map((c) => ({ name: c.name, href: c.path }))} /></Container>
      <section className="relative mt-6 px-3 sm:px-5" aria-labelledby="city-title">
        <div className="relative overflow-hidden rounded-[30px] bg-navy text-white sm:rounded-[40px]">
          <Star className="pointer-events-none absolute -end-24 -top-24 h-[420px] w-[420px] text-white/[0.04]" />
          <div className={`relative grid gap-10 p-7 pb-12 sm:p-12 lg:items-center lg:p-16 ${photo ? "lg:grid-cols-[1.4fr_1fr]" : ""}`}>
            <div>
              <p className="font-mono text-[0.75rem] uppercase tracking-[0.14em] text-apricot">{country.name} · {t.regions[country.region]}</p>
              <p className="script mt-6 text-[2.6rem] leading-none text-apricot sm:text-[3.6rem]" lang="sw">Karibu</p>
              <h1 id="city-title" className="display mt-1 text-[3.6rem] leading-[0.95] sm:text-[6rem] lg:text-[7.5rem]">{city.name}</h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85" lang="en">{city.blurb}</p>
              <dl className="mt-8 flex flex-wrap gap-2 text-sm">
                <div className="rounded-full bg-apricot px-4 py-2 text-navy"><dt className="inline">{t.locations.currency}: </dt><dd className="inline font-semibold">{country.currency}</dd></div>
                <div className="rounded-full bg-white/10 px-4 py-2 ring-1 ring-white/20"><dt className="inline">{t.locations.timezone}: </dt><dd className="inline font-semibold">{city.timezone.replace(/_/g, " ")}</dd></div>
                <div className="rounded-full bg-white/10 px-4 py-2 ring-1 ring-white/20"><dt className="inline">{t.locations.payments}: </dt><dd className="inline font-semibold">{country.payments.join(" · ")}</dd></div>
              </dl>
              <p className="mt-3 text-xs text-white/70">{t.locations.paymentsNote}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href={L("/plan")} variant="gold" size="lg">{t.home.ctaPlan}</ButtonLink>
                <ButtonLink href={L(`/events/${city.slug}`)} variant="light" size="lg">{fill(t.locations.eventsIn, { city: city.name })}</ButtonLink>
              </div>
            </div>
            {photo && <Plate photo={photo.src} label={photo.alt} sizes="(min-width: 1024px) 40vw, 1px" className="hidden aspect-square rounded-full ring-8 ring-apricot lg:block" />}
          </div>
          <KangaBorder tone="navy" />
        </div>
        <Sticker text={`Karibu ${city.name} · Sherehe · `.repeat(2)} className="wiggle absolute end-8 top-8 hidden w-32 md:grid lg:end-12 lg:w-40">
          <Star className="h-9 w-9 text-navy" />
        </Sticker>
      </section>

      <Section labelledBy="services">
        <Container>
          <SectionTitle n="01" id="services">{fill(t.locations.servicesIn, { city: city.name })}</SectionTitle>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {groups.map((g, i) => (
              <div key={g.id} className={`lift rounded-[26px] p-6 ${i % 4 === 1 ? "bg-navy text-white" : i % 4 === 2 ? "bg-apricot" : "bg-mist"}`}>
                <h3 className={`font-mono text-[0.72rem] uppercase tracking-[0.12em] ${i % 4 === 1 ? "text-apricot" : ""}`}>{g.name[locale]}</h3>
                <ul className="mt-4 space-y-1.5">
                  {categories.filter((c) => c.group === g.id).map((c) => (
                    <li key={c.slug}><Link href={L(`/${c.slug}/${city.slug}`)} className="underline-offset-4 hover:underline">{c.name[locale]}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {vendors.length > 0 && <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{vendors.map((v) => <div key={v.slug} className="lift"><VendorCard vendor={v} locale={locale} t={t} /></div>)}</div>}
        </Container>
      </Section>

      <section className="bg-navy pb-20 text-white" aria-labelledby="events">
        <KangaBorder tone="navy" />
        <Container className="pt-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle n="02" id="events" dark>{fill(t.locations.eventsIn, { city: city.name })}</SectionTitle>
            <ButtonLink href={L(`/events/${city.slug}`)} variant="gold">{t.common.viewAll}</ButtonLink>
          </div>
          {events.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <div key={e.slug} className="lift"><EventCard event={e} locale={locale} t={t} /></div>)}</div>
          ) : (
            <p className="mt-6 max-w-xl text-white/80">{t.home.launchingBody} <Link href={L("/organise")} className="font-semibold text-apricot underline underline-offset-4">{t.home.joinOrganiser}</Link></p>
          )}
          <div className="mt-10"><ButtonLink href={L(`/venues/${city.slug}`)} variant="light">{fill(t.locations.venuesIn, { city: city.name })}</ButtonLink></div>
        </Container>
      </section>

      {siblings.length > 0 && (
        <Container className="py-14">
          <SectionTitle n="03">{country.name}</SectionTitle>
          <ul className="mt-8 flex flex-wrap gap-3">{siblings.map((c) => <li key={c.slug}><Link href={L(`/locations/${c.slug}`)} className="display inline-flex rounded-full bg-mist px-6 py-3 text-2xl transition-colors hover:bg-apricot">{c.name}</Link></li>)}</ul>
        </Container>
      )}
    </>
  );
}
