import Link from "next/link";
import { Check, HelpCircle } from "lucide-react";
import { categoriesInGroup, getGroup, type Category } from "@/config/categories";
import { cities, citiesInRegion, cityCountry, type City } from "@/config/markets";
import { fill, type Dictionary } from "@/i18n";
import { localePath, type Locale } from "@/i18n/config";
import { VendorCard } from "./cards";
import { JsonLd } from "./json-ld";
import { slotPhoto } from "@/config/photos";
import { Plate } from "./plate";
import { Badge, Breadcrumbs, ButtonLink, Container, EmptyState, Section } from "./ui";
import { DetailHero, SectionTitle } from "./detail-hero";
import { KangaBorder } from "./flair";
import { listVendors, withSponsoredVendors } from "@/lib/data";
import { breadcrumbLd, faqLd, itemListLd } from "@/lib/seo";

export async function CategoryLanding({ category, city, locale, t, indexable }: { category: Category; city?: City; locale: Locale; t: Dictionary; indexable: boolean }) {
  const L = (p: string) => localePath(locale, p);
  const group = getGroup(category.group);
  const name = category.name[locale];
  const country = city ? cityCountry(city) : undefined;
  const title = city ? `${name} · ${city.name}` : name;
  const found = await listVendors({ category: category.slug, city: city?.slug });
  const vendors = city ? await withSponsoredVendors(found, { category: category.slug, city: city.slug }) : found;
  const related = categoriesInGroup(group.id).filter((c) => c.slug !== category.slug);
  const nearby = city ? citiesInRegion(country!.region).filter((c) => c.slug !== city.slug) : cities;
  const crumbs = [
    { name: t.common.home, path: L("/") },
    { name, path: L(`/${category.slug}`) },
    ...(city ? [{ name: city.name, path: L(`/${category.slug}/${city.slug}`) }] : []),
  ];
  const en = locale === "en";

  return (
    <>
      <JsonLd data={[breadcrumbLd(crumbs), ...(indexable ? [faqLd(group.faqs)] : []), ...(vendors.some((v) => !v.isDemo) ? [itemListLd(title, vendors.filter((v) => !v.isDemo).map((v) => ({ name: v.name, path: L(`/vendors/${v.slug}`) })))] : [])]} />
      <Container className="pt-8"><Breadcrumbs items={crumbs.map((c) => ({ name: c.name, href: c.path }))} /></Container>
      <DetailHero
        className="mt-6"
        media={<Plate photo={slotPhoto(`category.${category.slug}`)?.src} label={slotPhoto(`category.${category.slug}`)?.alt} sizes="100vw" priority tone="charcoal" className="absolute inset-0" />}
        sticker="Karibu · Compare quotes · Karibu · Compare quotes · "
        eyebrow={<Badge tone="dark">{group.name[locale]}</Badge>}
        title={city ? <>{name} <span className="script text-apricot">{en ? "in " : "· "}{city.name}</span></> : name}
        summary={group.description[locale]}
      >
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75" lang="en">{category.intro}{city ? ` ${city.blurb}` : ""}</p>
        {city && country && (
          <p className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-white/15 px-3 py-1 text-white ring-1 ring-white/25 backdrop-blur-md">{t.locations.currency}: <strong>{country.currency}</strong></span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-white ring-1 ring-white/25 backdrop-blur-md">{t.locations.timezone}: <strong>{city.timezone.replace(/_/g, " ")}</strong></span>
          </p>
        )}
        <div className="mt-6"><ButtonLink href={L("/plan")} variant="gold" size="lg">{t.home.ctaPlan}</ButtonLink></div>
      </DetailHero>

      <Section labelledBy="listings">
        <Container>
          <div className="mb-10"><SectionTitle n="01" id="listings">{t.category.listings}</SectionTitle></div>
          {vendors.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {vendors.map((v) => <div key={v.slug} className="lift"><VendorCard vendor={v} locale={locale} t={t} /></div>)}
            </div>
          ) : (
            <EmptyState
              title={fill(t.category.emptyTitle, { category: name })}
              body={t.category.emptyBody}
              motif={<Plate motif={group.motif} tone="champagne" seed={category.slug} className="h-24 w-24 shrink-0 rounded-full" />}
              action={
                <div className="flex flex-wrap gap-3">
                  <ButtonLink href={L(`/plan`)}>{t.home.ctaPlan}</ButtonLink>
                  <ButtonLink href={L("/become-a-vendor")} variant="secondary">{t.home.joinVendor}</ButtonLink>
                </div>
              }
            />
          )}
        </Container>
      </Section>

      <section className="bg-navy pb-20 text-white sm:pb-28" aria-labelledby="guidance">
        <KangaBorder tone="navy" />
        <Container className="grid gap-12 pt-16 sm:pt-20 lg:grid-cols-2">
          <div lang="en">
            {!en && <p className="mb-4 text-sm text-white/70" lang={locale}>{t.common.englishOnly}</p>}
            <SectionTitle n="02" id="guidance" dark>{t.category.lookFor}</SectionTitle>
            <ul className="mt-8 space-y-4">
              {group.lookFor.map((x) => (
                <li key={x} className="flex gap-3 leading-relaxed text-white/85"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-apricot text-navy"><Check className="h-3.5 w-3.5" aria-hidden /></span>{x}</li>
              ))}
            </ul>
            <h3 className="mt-12 font-mono text-[0.75rem] uppercase tracking-[0.12em] text-apricot">{t.category.askBefore}</h3>
            <ul className="mt-4 space-y-3">
              {group.ask.map((x) => (
                <li key={x} className="flex gap-3 text-white/85"><HelpCircle className="mt-1 h-4 w-4 shrink-0 text-apricot" aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="rounded-[28px] bg-apricot p-7 text-navy">
              <h2 className="font-mono text-[0.75rem] uppercase tracking-[0.12em]">{t.category.pricing}</h2>
              <p className="display mt-3 text-2xl leading-snug">{t.category.pricingModels[category.pricing]}</p>
            </div>
            <div className="mt-10" lang="en">
              <h2 className="display text-[2rem] text-white">{t.category.faqs}</h2>
              <div className="mt-4 divide-y divide-white/15 border-y border-white/15">
                {group.faqs.map((f) => (
                  <details key={f.q} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                      {f.q}
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-apricot text-lg text-navy transition-transform group-open:rotate-45" aria-hidden>+</span>
                    </summary>
                    <p className="mt-3 leading-relaxed text-white/80">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      <Section labelledBy="cities">
        <Container className="grid gap-12 lg:grid-cols-[2fr_1fr]">
          <div>
            <SectionTitle n="03" id="cities">{fill(t.category.inCities, { category: name })}</SectionTitle>
            <ul className="mt-8 flex flex-wrap gap-2">
              {nearby.slice(0, 30).map((c) => (
                <li key={c.slug}>
                  <Link href={L(`/${category.slug}/${c.slug}`)} className="inline-flex rounded-full bg-mist px-4 py-2 text-sm transition-colors hover:bg-apricot">{name} · {c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          {related.length > 0 && (
            <div>
              <SectionTitle n="04">{t.category.related}</SectionTitle>
              <ul className="mt-8 flex flex-wrap gap-2">
                {related.map((c) => (
                  <li key={c.slug}>
                    <Link href={L(`/${c.slug}${city ? `/${city.slug}` : ""}`)} className="inline-flex rounded-full bg-navy px-4 py-2 text-sm text-white transition-colors hover:bg-apricot hover:text-navy">{c.name[locale]}{city ? ` · ${city.name}` : ""}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
