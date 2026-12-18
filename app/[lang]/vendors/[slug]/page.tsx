import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, Globe2, MapPin, Users } from "lucide-react";
import { getCategory } from "@/config/categories";
import { getCity } from "@/config/markets";
import { intlLocale } from "@/components/cards";
import { EnquiryForm } from "@/components/forms";
import { dbConfigured } from "@/lib/server/db";
import { JsonLd } from "@/components/json-ld";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { Gallery } from "@/components/gallery";
import { Badge, Breadcrumbs, ButtonLink, Container } from "@/components/ui";
import { getVendor, vendorCity, vendorPhotos } from "@/lib/data";
import { formatMoney } from "@/lib/money";
import { absoluteUrl, breadcrumbLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/[lang]/vendors/[slug]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const v = (await getVendor((await params).slug));
  if (!v) return {};
  const { city, country } = vendorCity(v);
  return pageMetadata({
    title: `${v.name} — ${getCategory(v.category)?.name[locale]} in ${city.name}`,
    description: `${v.tagline} ${v.about}`.slice(0, 158),
    path: `/vendors/${v.slug}`,
    locale,
    noindex: v.isDemo || !country,
  });
}

export default async function VendorPage({ params }: PageProps<"/[lang]/vendors/[slug]">) {
  const { locale, t, L } = await resolveLocale(params);
  const v = (await getVendor((await params).slug));
  if (!v) notFound();
  const { city, country } = vendorCity(v);
  const category = getCategory(v.category)!;
  const photos = await vendorPhotos(v.slug);
  const il = intlLocale(locale, country.code);
  const money = (n: number) => formatMoney({ amount: n, currency: v.currency }, il);
  const crumbs = [
    { name: t.common.home, path: L("/") },
    { name: category.name[locale], path: L(`/${category.slug}`) },
    { name: city.name, path: L(`/${category.slug}/${city.slug}`) },
    { name: v.name, path: L(`/vendors/${v.slug}`) },
  ];
  const ld = {
    "@context": "https://schema.org",
    "@type": v.venue ? "EventVenue" : "ProfessionalService",
    name: v.name,
    description: v.about,
    url: absoluteUrl(L(`/vendors/${v.slug}`)),
    address: { "@type": "PostalAddress", addressLocality: city.name, addressCountry: country.code },
    areaServed: v.serviceAreas.map((s) => getCity(s)?.name).filter(Boolean),
    knowsLanguage: v.languages,
    currenciesAccepted: v.currency,
    ...(v.venue ? { maximumAttendeeCapacity: v.venue.standing } : {}),
  };

  return (
    <>
      <JsonLd data={v.isDemo ? [breadcrumbLd(crumbs)] : [breadcrumbLd(crumbs), ld]} />
      <Container className="pt-8">
        <Breadcrumbs items={crumbs.map((c) => ({ name: c.name, href: c.path }))} />
        {v.isDemo && <p className="mt-6 rounded-[var(--radius-md)] border border-dashed border-gold-text/50 bg-champagne/60 p-3 text-sm text-gold-text">{t.common.sampleNotice}</p>}
      </Container>
      <Container className="mt-6">
        {photos.length > 0 ? <Gallery photos={photos} /> : <Plate photo={v.isDemo ? slotPhoto(`vendor.${v.slug}`)?.src : undefined} sizes="(min-width: 1024px) 66vw, 100vw" priority motif={v.motif} tone={v.tone} seed={v.slug} label={v.name} className="aspect-[16/9] rounded-[var(--radius-xl)] sm:aspect-[21/8]" />}
      </Container>
      <Container className="grid gap-12 py-12 lg:grid-cols-[1fr_420px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {v.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}
            <Badge>{t.common.newOnPlatform}</Badge>
            <Badge>{t.common.verifiedPending}</Badge>
          </div>
          <p className="eyebrow mt-6">{category.name[locale]}</p>
          <h1 className="display mt-2 text-[2.4rem] leading-tight sm:text-[3.2rem]">{v.name}</h1>
          <p className="mt-3 text-lg text-ink-2">{v.tagline}</p>
          <dl className="mt-6 grid gap-4 border-y border-sand py-6 text-sm sm:grid-cols-2">
            <div><dt className="sr-only">{t.vendor.serviceAreas}</dt><dd className="relative ps-7"><MapPin className="absolute start-0 top-0.5 h-4 w-4 text-ink-3" aria-hidden />{city.name}, {country.name} · {v.serviceAreas.map((s) => getCity(s)?.name).join(", ")}</dd></div>
            {v.responseTime && <div><dt className="sr-only">{t.vendor.responseTime}</dt><dd className="relative ps-7"><Clock className="absolute start-0 top-0.5 h-4 w-4 text-ink-3" aria-hidden />{v.responseTime}</dd></div>}
            <div><dt className="sr-only">{t.vendor.languages}</dt><dd className="relative ps-7"><Globe2 className="absolute start-0 top-0.5 h-4 w-4 text-ink-3" aria-hidden />{v.languages.join(" · ")}</dd></div>
            {v.venue && <div><dt className="sr-only">{t.vendor.capacity}</dt><dd className="relative ps-7"><Users className="absolute start-0 top-0.5 h-4 w-4 text-ink-3" aria-hidden />{v.venue.seated} {t.vendor.seated} · {v.venue.standing} {t.vendor.standing}</dd></div>}
          </dl>

          <section className="mt-10" aria-labelledby="about"><h2 id="about" className="display text-3xl">{t.vendor.about}</h2><p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{v.about}</p>
            {v.venue && <p className="mt-3 text-ink-2"><strong className="text-charcoal">{t.vendor.catering}:</strong> {v.venue.catering}</p>}
          </section>

          <section className="mt-12" aria-labelledby="packages">
            <h2 id="packages" className="display text-3xl">{t.vendor.packages}</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {v.packages.map((p) => (
                <div key={p.name} className="flex flex-col rounded-[var(--radius-lg)] border border-sand bg-white p-6">
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className="mt-1"><span className="tabular display text-3xl">{money(p.price)}</span>{p.unit && <span className="text-sm text-ink-3"> · {p.unit}</span>}</p>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-3">{t.vendor.includes}</p>
                  <ul className="mt-2 space-y-2 text-sm">{p.includes.map((i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-olive" aria-hidden />{i}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-12" aria-labelledby="policies">
            <h2 id="policies" className="display text-3xl">{t.vendor.policies}</h2>
            <dl className="mt-6 divide-y divide-sand border-y border-sand">
              <div className="grid gap-1 py-4 sm:grid-cols-[200px_1fr]"><dt className="font-semibold">{t.vendor.cancellation}</dt><dd className="text-ink-2">{v.policies.cancellation}</dd></div>
              <div className="grid gap-1 py-4 sm:grid-cols-[200px_1fr]"><dt className="font-semibold">{t.vendor.deposit}</dt><dd className="text-ink-2">{v.policies.deposit}</dd></div>
              {v.policies.travel && <div className="grid gap-1 py-4 sm:grid-cols-[200px_1fr]"><dt className="font-semibold">{t.vendor.travel}</dt><dd className="text-ink-2">{v.policies.travel}</dd></div>}
            </dl>
          </section>

          {v.faqs.length > 0 && (
            <section className="mt-12" aria-labelledby="faqs">
              <h2 id="faqs" className="display text-3xl">{t.vendor.faqs}</h2>
              <div className="mt-4 divide-y divide-sand border-y border-sand">
                {v.faqs.map((f) => <details key={f.q} className="py-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-ink-2">{f.a}</p></details>)}
              </div>
            </section>
          )}

          <section className="mt-12" aria-labelledby="reviews">
            <h2 id="reviews" className="display text-3xl">{t.vendor.reviews}</h2>
            <p className="mt-3 font-semibold">{t.common.noReviewsYet}</p>
            <p className="mt-1 text-ink-2">{t.vendor.reviewsEmpty} <Link href={L("/trust")} className="underline underline-offset-4">{t.trust.readMore}</Link></p>
          </section>
        </div>

        <aside id="enquire" className="h-fit rounded-[var(--radius-xl)] border border-sand bg-white p-6 shadow-[0_24px_60px_-30px_rgba(31,28,25,0.35)] lg:sticky lg:top-24">
          <h2 className="display text-2xl">{t.enquiry.title}</h2>
          <p className="mb-6 mt-2 text-sm text-ink-2">{t.enquiry.lead}</p>
          {dbConfigured ? (
            <>
              <ButtonLink href={`/account/enquiries/new?vendor=${v.slug}`} className="w-full justify-center">{t.common.requestQuote}</ButtonLink>
              <p className="mt-3 text-xs text-ink-3">Sign in with your email to send a tracked enquiry, compare quotations and pay a protected deposit.</p>
            </>
          ) : (
            <EnquiryForm vendor={v.slug} labels={t.enquiry} />
          )}
        </aside>
      </Container>
      <div className="sticky bottom-0 z-30 border-t border-sand bg-ivory/95 p-3 backdrop-blur lg:hidden">
        <a href="#enquire" className="flex h-12 items-center justify-center rounded-xl bg-charcoal font-semibold text-ivory">{t.common.requestQuote}</a>
      </div>
    </>
  );
}
