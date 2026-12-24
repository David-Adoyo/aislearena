import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { isVenueCategory, vendorPath } from "@/lib/urls";
import { publicBusyDays } from "@/lib/server/availability";
import { AvailabilityLegend, AvailabilityMonth } from "@/components/availability-month";
import { monthRange, shiftMonth, todayIn, type DayState } from "@/lib/calendar";
import { Check, Clock, Globe2, MapPin, Users } from "lucide-react";
import { getCategory } from "@/config/categories";
import { getCity } from "@/config/markets";
import { intlLocale } from "@/components/cards";
import { EnquiryForm } from "@/components/forms";
import { dbConfigured } from "@/lib/server/db";
import { JsonLd } from "@/components/json-ld";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { DetailHero, SectionTitle, Stub, Thumbs } from "@/components/detail-hero";
import { Badge, Breadcrumbs, ButtonLink, Container } from "@/components/ui";
import { getVendor, vendorCity, vendorPhotos } from "@/lib/data";
import { loadVendorReviews } from "@/lib/server/catalogue";
import { Stars } from "@/components/stars";
import { RecordView } from "@/components/recently-viewed";
import { SaveButton } from "@/components/save-button";
import { formatMoney } from "@/lib/money";
import { absoluteUrl, breadcrumbLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export type VendorParams = Promise<{ lang: string; slug: string }>;

export async function vendorMetadata(params: VendorParams): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const v = (await getVendor((await params).slug));
  if (!v) return {};
  const { city, country } = vendorCity(v);
  return pageMetadata({
    title: `${v.name} — ${getCategory(v.category)?.name[locale]} in ${city.name}`,
    description: `${v.tagline} ${v.about}`.slice(0, 158),
    path: vendorPath(v),
    locale,
    noindex: v.isDemo || !country,
  });
}

/** Renders a professional or venue profile; `at` is the address it was requested on, redirected if not canonical. */
export async function VendorPage({ params, at }: { params: VendorParams; at: string }) {
  const { locale, t, L } = await resolveLocale(params);
  const v = (await getVendor((await params).slug));
  if (!v) notFound();
  const path = vendorPath(v);
  if (at !== path) permanentRedirect(L(path));
  const { city, country } = vendorCity(v);
  const category = getCategory(v.category)!;
  const venue = isVenueCategory(v.category);
  const today = todayIn(city.timezone);
  const months = [0, 1, 2].map((i) => shiftMonth(+today.slice(0, 4), +today.slice(5, 7), i));
  const [photos, reviews, busy] = await Promise.all([
    vendorPhotos(v.slug),
    v.isDemo ? Promise.resolve([]) : loadVendorReviews(v.slug),
    venue ? publicBusyDays(v.slug, today, monthRange(months[2]!.y, months[2]!.m).to) : Promise.resolve({} as Record<string, DayState>),
  ]);
  const availLabels: Record<DayState, string> = { available: t.vendor.availAvailable, booked: t.vendor.availBooked, tentative: t.vendor.availTentative, blocked: t.vendor.availBlocked };
  const il = intlLocale(locale, country.code);
  const money = (n: number) => formatMoney({ amount: n, currency: v.currency }, il);
  const cheapest = v.packages.length ? v.packages.reduce((a, b) => (b.price < a.price ? b : a)) : undefined;
  const fromPrice = cheapest ? cheapest.price : null;
  const crumbs = [
    { name: t.common.home, path: L("/") },
    { name: category.name[locale], path: L(`/${category.slug}`) },
    { name: city.name, path: L(`/${category.slug}/${city.slug}`) },
    { name: v.name, path: L(path) },
  ];
  const ld = {
    "@context": "https://schema.org",
    "@type": v.venue ? "EventVenue" : "ProfessionalService",
    name: v.name,
    description: v.about,
    url: absoluteUrl(L(path)),
    address: { "@type": "PostalAddress", addressLocality: city.name, addressCountry: country.code },
    areaServed: v.serviceAreas.map((s) => getCity(s)?.name).filter(Boolean),
    knowsLanguage: v.languages,
    currenciesAccepted: v.currency,
    ...(v.venue ? { maximumAttendeeCapacity: v.venue.standing } : {}),
    ...(v.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: v.rating.avg, reviewCount: v.rating.count, bestRating: 5, worstRating: 1 } } : {}),
  };

  return (
    <>
      <JsonLd data={v.isDemo ? [breadcrumbLd(crumbs)] : [breadcrumbLd(crumbs), ld]} />
      <Container className="pt-8">
        <Breadcrumbs items={crumbs.map((c) => ({ name: c.name, href: c.path }))} />
        {v.isDemo && <p className="mt-6 rounded-[var(--radius-md)] border border-dashed border-gold-text/50 bg-champagne/60 p-3 text-sm text-gold-text">{t.common.sampleNotice}</p>}
      </Container>
      <DetailHero
        className="mt-6"
        media={<Plate photo={photos[0]?.src ?? (v.isDemo ? slotPhoto(`vendor.${v.slug}`)?.src : undefined)} sizes="100vw" priority tone={v.tone} label={photos[0]?.alt ?? v.name} className="absolute inset-0" />}
        stub={fromPrice !== null ? <Stub top={t.common.from} big={money(fromPrice)} bottom={cheapest?.unit} compact /> : undefined}
        eyebrow={<>
          {v.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}
          <Badge tone="dark">{category.name[locale]}</Badge>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[0.72rem] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md">{t.common.newOnPlatform}</span>
          {v.verified
            ? <span className="inline-flex items-center gap-1.5 rounded-full bg-apricot px-3 py-0.5 text-[0.72rem] font-semibold text-navy"><Check className="h-3.5 w-3.5" aria-hidden />{t.vendor.verifiedBusiness}</span>
            : <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[0.72rem] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md">{t.common.verifiedPending}</span>}
          {v.rating && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[0.72rem] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md">★ {v.rating.avg.toFixed(1)} · {v.rating.count} {t.vendor.reviewCount}</span>}
        </>}
        title={v.name}
        summary={v.tagline}
      />
      <Container className="grid gap-12 py-14 lg:grid-cols-[1fr_420px]">
        <div>
          <RecordView item={{ kind: "vendor", slug: v.slug, name: v.name, href: L(path), photo: photos[0]?.src ?? (v.isDemo ? slotPhoto(`vendor.${v.slug}`)?.src : undefined) }} />
          <div className="mb-8"><SaveButton kind="vendor" slug={v.slug} labels={{ save: t.saved.save, saved: t.saved.saved, signIn: t.saved.signInToSave }} next={L(path)} /></div>
          {photos.length > 1 && <div className="mb-10"><Thumbs photos={photos.slice(1)} /></div>}
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className=" bg-navy p-5 text-white"><dt className="sr-only">{t.vendor.serviceAreas}</dt><dd className="relative ps-7"><MapPin className="absolute start-0 top-0.5 h-4 w-4 text-apricot" aria-hidden />{city.name}, {country.name} · {v.serviceAreas.map((s) => getCity(s)?.name).join(", ")}</dd></div>
            {v.responseTime && <div className=" bg-apricot p-5"><dt className="sr-only">{t.vendor.responseTime}</dt><dd className="relative ps-7"><Clock className="absolute start-0 top-0.5 h-4 w-4" aria-hidden />{v.responseTime}</dd></div>}
            <div className=" bg-mist p-5"><dt className="sr-only">{t.vendor.languages}</dt><dd className="relative ps-7"><Globe2 className="absolute start-0 top-0.5 h-4 w-4 text-apricot-deep" aria-hidden />{v.languages.join(" · ")}</dd></div>
            {v.venue && <div className=" bg-mist p-5"><dt className="sr-only">{t.vendor.capacity}</dt><dd className="relative ps-7"><Users className="absolute start-0 top-0.5 h-4 w-4 text-apricot-deep" aria-hidden />{v.venue.seated} {t.vendor.seated} · {v.venue.standing} {t.vendor.standing}</dd></div>}
          </dl>

          <section className="mt-16" aria-labelledby="about"><SectionTitle n="01" id="about">{t.vendor.about}</SectionTitle><p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{v.about}</p>
            {v.venue && <p className="mt-3 text-ink-2"><strong className="text-charcoal">{t.vendor.catering}:</strong> {v.venue.catering}</p>}
          </section>

          <section className="mt-16" aria-labelledby="packages">
            <SectionTitle n="02" id="packages">{t.vendor.packages}</SectionTitle>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {v.packages.map((p, i) => {
                const dark = i % 2 === 1;
                return (
                  <div key={p.name} className={`lift flex flex-col p-7 ${dark ? "bg-navy text-white" : "bg-apricot text-navy"}`}>
                    <h3 className="font-mono text-[0.75rem] uppercase tracking-[0.12em]">{p.name}</h3>
                    <p className="mt-3"><span className="tabular display text-[2.4rem] leading-none">{money(p.price)}</span>{p.unit && <span className={`text-sm ${dark ? "text-white/75" : "text-ink-2"}`}> · {p.unit}</span>}</p>
                    <p className={`mt-6 font-mono text-[0.7rem] uppercase tracking-[0.12em] ${dark ? "text-apricot" : ""}`}>{t.vendor.includes}</p>
                    <ul className="mt-3 space-y-2 text-sm">{p.includes.map((x) => <li key={x} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${dark ? "text-apricot" : ""}`} aria-hidden />{x}</li>)}</ul>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-16" aria-labelledby="policies">
            <SectionTitle n="03" id="policies">{t.vendor.policies}</SectionTitle>
            <dl className="mt-6 divide-y divide-apricot/50 bg-mist px-6">
              <div className="grid gap-1 py-4 sm:grid-cols-[200px_1fr]"><dt className="font-semibold">{t.vendor.cancellation}</dt><dd className="text-ink-2">{v.policies.cancellation}</dd></div>
              <div className="grid gap-1 py-4 sm:grid-cols-[200px_1fr]"><dt className="font-semibold">{t.vendor.deposit}</dt><dd className="text-ink-2">{v.policies.deposit}</dd></div>
              {v.policies.travel && <div className="grid gap-1 py-4 sm:grid-cols-[200px_1fr]"><dt className="font-semibold">{t.vendor.travel}</dt><dd className="text-ink-2">{v.policies.travel}</dd></div>}
            </dl>
          </section>

          {v.faqs.length > 0 && (
            <section className="mt-16" aria-labelledby="faqs">
              <SectionTitle n="04" id="faqs">{t.vendor.faqs}</SectionTitle>
              <div className="mt-6 divide-y divide-sand border-y border-sand">
                {v.faqs.map((f) => <details key={f.q} className="py-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-ink-2">{f.a}</p></details>)}
              </div>
            </section>
          )}

          <section className="mt-16 bg-navy p-8 text-white" aria-labelledby="reviews">
            <SectionTitle n={v.faqs.length > 0 ? "05" : "04"} id="reviews" dark>{t.vendor.reviews}</SectionTitle>
            {reviews.length === 0 ? (
              <>
                <p className="mt-4 font-semibold">{t.common.noReviewsYet}</p>
                <p className="mt-1 text-white/80">{t.vendor.reviewsEmpty} <Link href={L("/trust")} className="text-apricot underline underline-offset-4">{t.trust.readMore}</Link></p>
              </>
            ) : (
              <>
                {v.rating && (
                  <p className="mt-4 flex flex-wrap items-center gap-3">
                    <span className="text-4xl font-bold text-apricot tabular">{v.rating.avg.toFixed(1)}</span>
                    <Stars value={v.rating.avg} label={`${v.rating.avg.toFixed(1)} / 5`} />
                    <span className="text-white/80">{v.rating.count} {t.vendor.reviewCount}</span>
                  </p>
                )}
                <ul className="mt-6 divide-y divide-white/15">
                  {reviews.map((r) => (
                    <li key={r.id} className="py-5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Stars value={r.rating} label={`${r.rating} / 5`} />
                        <span className="font-semibold">{r.author}</span>
                        <span className="text-xs uppercase tracking-wide text-apricot">{r.kind === "booking" ? t.vendor.reviewVerifiedBooking : t.vendor.reviewTicketHolder}</span>
                        <time className="text-sm text-white/70" dateTime={r.created_at.toISOString()}>{r.created_at.toLocaleDateString(il, { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" })}</time>
                      </div>
                      {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                      <p className="mt-1 whitespace-pre-line text-white/90">{r.body}</p>
                      {r.reply && <p className="mt-3 border-s-2 border-apricot ps-4 text-sm text-white/80"><span className="font-semibold text-white">{t.vendor.ownerReply}:</span> {r.reply}</p>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        <aside id="enquire" className="h-fit overflow-hidden bg-white p-6 shadow-[0_24px_60px_-30px_rgba(7,13,34,0.45)] ring-2 ring-apricot lg:sticky lg:top-24">
          {venue && dbConfigured && (
            <section aria-labelledby="availability" className="mb-8 border-b border-sand pb-8">
              <h2 id="availability" className="display text-2xl">{t.vendor.availability}</h2>
              <p className="mb-4 mt-2 text-sm text-ink-2">{t.vendor.availabilityHint}</p>
              <AvailabilityLegend labels={availLabels} />
              <div className="mt-5 space-y-6">
                {months.map((mo) => <AvailabilityMonth key={`${mo.y}-${mo.m}`} y={mo.y} m={mo.m} states={busy} today={today} locale={il} labels={availLabels} compact />)}
              </div>
            </section>
          )}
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
        <a href="#enquire" className="flex h-12 items-center justify-center rounded-full bg-apricot font-semibold text-navy">{t.common.requestQuote}</a>
      </div>
    </>
  );
}
