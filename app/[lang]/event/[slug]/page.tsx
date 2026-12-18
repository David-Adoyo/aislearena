import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Accessibility, CalendarDays, Clock, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { commercial } from "@/config/site";
import { getEventType } from "@/config/occasions";
import { EventCard, intlLocale } from "@/components/cards";
import { JsonLd } from "@/components/json-ld";
import { AddToCalendar, ShareButton } from "@/components/misc-client";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { Gallery } from "@/components/gallery";
import { TicketPanel } from "@/components/ticket-panel";
import { Badge, Breadcrumbs, Container } from "@/components/ui";
import { availability, eventCity, eventPhotos, getEvent, getOrganiser, isPast, listEvents } from "@/lib/data";
import { formatEventDate, formatEventTime, isoWithOffset } from "@/lib/dates";
import { ticketPrice } from "@/lib/fees";
import { absoluteUrl, breadcrumbLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";
import { dbConfigured } from "@/lib/server/db";
import { getEventBySlug } from "@/lib/server/ticketing";
import { DbEventPage } from "@/components/app/db-event";

/** Events created by organisers live only in the database. */
async function dbEvent(slug: string) {
  if (!dbConfigured || (await getEvent(slug))) return null;
  const r = await getEventBySlug(slug).catch(() => null);
  return r && ["published", "postponed", "cancelled", "ended"].includes(r.event.status) ? r : null;
}

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/event/[slug]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const e = (await getEvent((await params).slug));
  if (!e) {
    const d = await dbEvent((await params).slug);
    if (!d) return {};
    return pageMetadata({ title: `${d.event.title} — tickets`, description: d.event.summary.slice(0, 158), path: `/event/${d.event.slug}`, locale, noindex: d.event.is_demo || d.event.status === "cancelled" });
  }
  const { city } = eventCity(e);
  const endedLongAgo = Date.now() - new Date(e.end).getTime() > commercial.pastEventNoindexDays * 86400000;
  return pageMetadata({
    title: `${e.title} — ${city.name}, ${formatEventDate(e.start, city.timezone, "en-GB")}`,
    description: `${e.summary} ${e.venueName}, ${city.name}. Tickets with all-in prices.`.slice(0, 158),
    path: `/event/${e.slug}`,
    locale,
    noindex: e.isDemo || endedLongAgo,
  });
}

export default async function EventPage({ params, searchParams }: PageProps<"/[lang]/event/[slug]">) {
  const { locale, t, L } = await resolveLocale(params);
  const e = (await getEvent((await params).slug));
  if (!e) {
    const d = await dbEvent((await params).slug);
    if (!d) notFound();
    return <DbEventPage e={d.event} types={d.types} sp={await searchParams} home={L("/")} />;
  }
  const { city, country } = eventCity(e);
  const organiser = (await getOrganiser(e.organiser));
  const photos = await eventPhotos(e.slug);
  const il = intlLocale(locale, country.code);
  const ended = isPast(e);
  const type = getEventType(e.type);
  const tickets = e.ticketTypes.map((tt) => {
    const b = ticketPrice({ amount: tt.price, currency: e.currency }, e.feeModel);
    return { id: tt.id, name: tt.name, description: tt.description, face: b.face, fee: b.fee, allIn: b.allIn, maxPerOrder: tt.maxPerOrder, state: availability(tt) };
  });
  const more = (await listEvents({ organiser: e.organiser })).filter((x) => x.slug !== e.slug).slice(0, 3);
  const crumbs = [
    { name: t.common.home, path: L("/") },
    { name: t.nav.events, path: L("/events") },
    { name: city.name, path: L(`/events/${city.slug}`) },
    { name: e.title, path: L(`/event/${e.slug}`) },
  ];
  const statusMap = { scheduled: "EventScheduled", postponed: "EventPostponed", cancelled: "EventCancelled" } as const;
  const ld = {
    "@context": "https://schema.org",
    "@type": e.type === "music" ? "MusicEvent" : e.type === "festivals" ? "Festival" : e.type === "comedy" ? "ComedyEvent" : e.type === "food-and-drink" ? "FoodEvent" : "Event",
    name: e.title,
    description: e.summary,
    startDate: isoWithOffset(e.start, city.timezone),
    endDate: isoWithOffset(e.end, city.timezone),
    eventStatus: `https://schema.org/${statusMap[e.status]}`,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: e.venueName, address: { "@type": "PostalAddress", streetAddress: e.address, addressLocality: city.name, addressCountry: country.code }, geo: { "@type": "GeoCoordinates", latitude: city.lat, longitude: city.lng } },
    image: [absoluteUrl(`${L(`/event/${e.slug}`)}/opengraph-image`)],
    organizer: organiser ? { "@type": "Organization", name: organiser.name, url: absoluteUrl(L(`/organisers/${organiser.slug}`)) } : undefined,
    offers: tickets.map((tk) => ({
      "@type": "Offer",
      name: tk.name,
      price: (tk.allIn / 10 ** (new Intl.NumberFormat("en", { style: "currency", currency: e.currency }).resolvedOptions().maximumFractionDigits ?? 2)).toFixed(2),
      priceCurrency: e.currency,
      availability: tk.state === "sold_out" ? "https://schema.org/SoldOut" : tk.state === "few_left" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock",
      url: absoluteUrl(L(`/event/${e.slug}`)),
    })),
    ...(e.ageRestriction ? { typicalAgeRange: e.ageRestriction.replace(/[^\d+-]/g, "") || undefined } : {}),
  };

  return (
    <>
      <JsonLd data={e.isDemo ? [breadcrumbLd(crumbs)] : [breadcrumbLd(crumbs), ld]} />
      <Container className="pt-8">
        <Breadcrumbs items={crumbs.map((c) => ({ name: c.name, href: c.path }))} />
        {e.isDemo && <p className="mt-6 rounded-[var(--radius-md)] border border-dashed border-gold-text/50 bg-champagne/60 p-3 text-sm text-gold-text">{t.common.sampleNotice}</p>}
        {(ended || e.status !== "scheduled") && (
          <p role="status" className="mt-4 rounded-[var(--radius-md)] bg-warning/10 p-4 font-semibold text-warning">
            {ended ? t.event.ended : e.status === "postponed" ? t.event.postponed : t.event.cancelled}
          </p>
        )}
      </Container>

      <Container className="mt-6 grid gap-10 lg:grid-cols-[1fr_420px] lg:gap-14">
        <div>
          {photos.length > 0 ? <Gallery photos={photos} /> : <Plate photo={e.isDemo ? slotPhoto(`event.${e.slug}`)?.src : undefined} sizes="(min-width: 1024px) 66vw, 100vw" priority motif={e.motif} tone={e.tone} seed={e.slug} label={e.title} className="aspect-[16/10] rounded-[var(--radius-xl)]" />}
          <div className="mt-8 flex flex-wrap gap-2">
            {e.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}
            {type && <Badge>{type.name[locale]}</Badge>}
          </div>
          <h1 className="display mt-4 text-[2.4rem] leading-[1.05] sm:text-[3.4rem]">{e.title}</h1>
          <p className="mt-3 text-lg text-ink-2">{e.summary}</p>

          <dl className="mt-8 grid gap-5 border-y border-sand py-6 sm:grid-cols-2">
            <div className="relative ps-8"><dt className="text-xs font-semibold uppercase tracking-wider text-ink-3"><CalendarDays className="absolute start-0 top-0 h-5 w-5 text-gold-text" aria-hidden />{t.event.when}</dt><dd className="mt-1 font-semibold">{formatEventDate(e.start, city.timezone, il)}</dd><dd className="text-sm text-ink-2"><Clock className="me-1 inline h-3.5 w-3.5" aria-hidden />{formatEventTime(e.start, city.timezone, il)} – {formatEventTime(e.end, city.timezone, il)}</dd></div>
            <div className="relative ps-8"><dt className="text-xs font-semibold uppercase tracking-wider text-ink-3"><MapPin className="absolute start-0 top-0 h-5 w-5 text-gold-text" aria-hidden />{t.event.where}</dt><dd className="mt-1 font-semibold">{e.venueName}</dd><dd className="text-sm text-ink-2">{e.address}, {country.name}</dd></div>
            {organiser && <div className="relative ps-8"><dt className="text-xs font-semibold uppercase tracking-wider text-ink-3"><UserRound className="absolute start-0 top-0 h-5 w-5 text-gold-text" aria-hidden />{t.event.organiser}</dt><dd className="mt-1"><Link href={L(`/organisers/${organiser.slug}`)} className="font-semibold underline underline-offset-4">{organiser.name}</Link></dd></div>}
          </dl>
          <p className="mt-3 text-xs text-ink-3">{t.event.timezoneNote} ({city.timezone.replace(/_/g, " ")})</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <AddToCalendar title={e.title} start={e.start} end={e.end} location={`${e.venueName}, ${e.address}`} description={e.summary} label={t.event.addToCalendar} />
            <ShareButton title={e.title} label={t.event.share} copied={t.event.copied} />
          </div>

          <section className="mt-12" aria-labelledby="about"><h2 id="about" className="display text-3xl">{t.event.about}</h2>
            <div className="prose-editorial mt-4">{e.description.map((p) => <p key={p}>{p}</p>)}</div>
          </section>
          <section className="mt-10" aria-labelledby="programme"><h2 id="programme" className="display text-3xl">{t.event.programme}</h2>
            <ol className="mt-5 divide-y divide-sand border-y border-sand">{e.programme.map((p) => <li key={p.time + p.item} className="grid grid-cols-[80px_1fr] py-3"><span className="tabular font-semibold">{p.time}</span><span className="text-ink-2">{p.item}</span></li>)}</ol>
          </section>
          <section className="mt-10 grid gap-6 sm:grid-cols-2" aria-label={t.event.refundPolicy}>
            <div className="rounded-[var(--radius-lg)] bg-champagne p-6"><ShieldCheck className="h-5 w-5 text-gold-text" aria-hidden /><h2 className="mt-3 font-semibold">{t.event.refundPolicy}</h2><p className="mt-1 text-sm text-ink-2">{e.refundPolicy}</p></div>
            {(e.accessibility || e.ageRestriction) && <div className="rounded-[var(--radius-lg)] bg-champagne p-6"><Accessibility className="h-5 w-5 text-gold-text" aria-hidden />
              {e.accessibility && <><h2 className="mt-3 font-semibold">{t.event.accessibility}</h2><p className="mt-1 text-sm text-ink-2">{e.accessibility}</p></>}
              {e.ageRestriction && <><h2 className="mt-3 font-semibold">{t.event.age}</h2><p className="mt-1 text-sm text-ink-2">{e.ageRestriction}</p></>}
            </div>}
          </section>
        </div>

        <aside id="tickets" className="lg:sticky lg:top-24 lg:h-fit">
          <TicketPanel
            tickets={tickets}
            currency={e.currency}
            intlLocale={il}
            checkoutHref={L(`/checkout/${e.slug}`)}
            disabled={ended || e.status === "cancelled"}
            labels={{ ...t.event, soldOut: t.common.soldOut, fewLeft: t.common.fewLeft, free: t.common.free, inclFees: t.common.inclFees }}
          />
        </aside>
      </Container>

      {more.length > 0 && (
        <Container className="mt-20 border-t border-sand py-16">
          <h2 className="display text-3xl">{t.event.moreFrom}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{more.map((m) => <EventCard key={m.slug} event={m} locale={locale} t={t} />)}</div>
        </Container>
      )}
      <div className="sticky bottom-0 z-30 border-t border-sand bg-ivory/95 p-3 backdrop-blur lg:hidden">
        <a href="#tickets" className="flex h-12 items-center justify-center rounded-xl bg-charcoal font-semibold text-ivory">{t.common.getTickets}</a>
      </div>
    </>
  );
}
