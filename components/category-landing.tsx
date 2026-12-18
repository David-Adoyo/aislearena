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
import { Breadcrumbs, ButtonLink, Container, EmptyState, Section } from "./ui";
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
      <header className="border-b hairline">
        <Container className="grid gap-10 pb-14 pt-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <Breadcrumbs items={crumbs.map((c) => ({ name: c.name, href: c.path }))} />
            <p className="eyebrow mb-4 mt-10">{group.name[locale]}</p>
            <h1 className="display text-[2.6rem] leading-[1.02] sm:text-[3.8rem]">{city ? <>{name} <span className="italic text-gold-text">{en ? "in " : "· "}{city.name}</span></> : name}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-2">{group.description[locale]}</p>
            <p className="mt-3 max-w-2xl leading-relaxed text-ink-2" lang="en">{category.intro}{city ? ` ${city.blurb}` : ""}</p>
            {city && country && (
              <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-3">
                <span>{t.locations.currency}: <strong className="text-charcoal">{country.currency}</strong></span>
                <span>{t.locations.timezone}: <strong className="text-charcoal">{city.timezone.replace(/_/g, " ")}</strong></span>
              </p>
            )}
          </div>
          <Plate photo={slotPhoto(`category.${category.slug}`)?.src} label={slotPhoto(`category.${category.slug}`)?.alt} sizes="(min-width: 1024px) 40vw, 1px" motif={group.motif} tone={city ? "terracotta" : "charcoal"} seed={category.slug + (city?.slug ?? "")} className="hidden aspect-[4/3] rounded-[var(--radius-xl)] lg:block" />
        </Container>
      </header>

      <Section labelledBy="listings">
        <Container>
          <h2 id="listings" className="display mb-8 text-3xl">{t.category.listings}</h2>
          {vendors.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {vendors.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}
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

      <Section tone="champagne" labelledBy="guidance">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div lang="en">
            {!en && <p className="mb-4 text-sm text-ink-3" lang={locale}>{t.common.englishOnly}</p>}
            <h2 id="guidance" className="display text-3xl">{t.category.lookFor}</h2>
            <ul className="mt-6 space-y-4">
              {group.lookFor.map((x) => (
                <li key={x} className="flex gap-3 leading-relaxed text-ink-2"><Check className="mt-1 h-4 w-4 shrink-0 text-olive" aria-hidden />{x}</li>
              ))}
            </ul>
            <h3 className="mt-10 text-lg font-semibold">{t.category.askBefore}</h3>
            <ul className="mt-4 space-y-3">
              {group.ask.map((x) => (
                <li key={x} className="flex gap-3 text-ink-2"><HelpCircle className="mt-1 h-4 w-4 shrink-0 text-gold-text" aria-hidden />{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="rounded-[var(--radius-lg)] bg-ivory p-7">
              <h2 className="text-lg font-semibold">{t.category.pricing}</h2>
              <p className="mt-2 text-ink-2">{t.category.pricingModels[category.pricing]}</p>
            </div>
            <div className="mt-8" lang="en">
              <h2 className="display text-3xl">{t.category.faqs}</h2>
              <div className="mt-4 divide-y divide-sand border-y border-sand">
                {group.faqs.map((f) => (
                  <details key={f.q} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                      {f.q}
                      <span className="text-xl text-gold-text transition-transform group-open:rotate-45" aria-hidden>+</span>
                    </summary>
                    <p className="mt-3 leading-relaxed text-ink-2">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section labelledBy="cities">
        <Container className="grid gap-12 lg:grid-cols-[2fr_1fr]">
          <div>
            <h2 id="cities" className="display text-3xl">{fill(t.category.inCities, { category: name })}</h2>
            <ul className="mt-6 columns-2 gap-6 sm:columns-3">
              {nearby.slice(0, 30).map((c) => (
                <li key={c.slug} className="mb-2 break-inside-avoid">
                  <Link href={L(`/${category.slug}/${c.slug}`)} className="text-ink-2 hover:text-charcoal hover:underline underline-offset-4">{name} · {c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          {related.length > 0 && (
            <div>
              <h2 className="display text-3xl">{t.category.related}</h2>
              <ul className="mt-6 space-y-2">
                {related.map((c) => (
                  <li key={c.slug}>
                    <Link href={L(`/${c.slug}${city ? `/${city.slug}` : ""}`)} className="text-ink-2 hover:text-charcoal hover:underline underline-offset-4">{c.name[locale]}{city ? ` · ${city.name}` : ""}</Link>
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
