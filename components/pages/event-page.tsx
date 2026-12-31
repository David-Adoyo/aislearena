import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { eventPath } from "@/lib/urls";
import { Accessibility, CalendarDays, Clock, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { commercial } from "@/config/site";
import { getEventType } from "@/config/occasions";
import { EventCard, intlLocale } from "@/components/cards";
import { JsonLd } from "@/components/json-ld";
import { AddToCalendar, ShareButton } from "@/components/misc-client";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { DetailHero, SectionTitle, Stub, Thumbs } from "@/components/detail-hero";
import { TicketPanel } from "@/components/ticket-panel";
import { Badge, Breadcrumbs, Container } from "@/components/ui";
import { availability, eventCity, eventPhotos, eventRecapPhotos, getEvent, getOrganiser, isPast, listEvents } from "@/lib/data";
import { formatDateParts, formatEventDate, formatEventTime, isoWithOffset } from "@/lib/dates";
import { ticketPrice } from "@/lib/fees";
import { absoluteUrl, breadcrumbLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";
import { dbConfigured } from "@/lib/server/db";
import { getEventBySlug } from "@/lib/server/ticketing";
import { DbEventPage } from "@/components/app/db-event";
import { RecordView } from "@/components/recently-viewed";
import { SaveButton } from "@/components/save-button";

/** Events created by organisers live only in the database. */
async function dbEvent(slug: string) {
  if (!dbConfigured || (await getEvent(slug))) return null;
  const r = await getEventBySlug(slug).catch(() => null);
  return r && ["published", "postponed", "cancelled", "ended"].includes(r.event.status) ? r : null;
}

export type EventParams = Promise<{ lang: string; slug: string }>;

export async function eventMetadata(params: EventParams): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const e = (await getEvent((await params).slug));
  if (!e) {
    const d = await dbEvent((await params).slug);
    if (!d) return {};
    return pageMetadata({ title: `${d.event.title} — tickets`, description: d.event.summary.slice(0, 158), path: eventPath(d.event), locale, noindex: d.event.is_demo || d.event.status === "cancelled" });
  }
  const { city } = eventCity(e);
  const endedLongAgo = Date.now() - new Date(e.end).getTime() > commercial.pastEventNoindexDays * 86400000;
  return pageMetadata({
    title: `${e.title} — ${city.name}, ${formatEventDate(e.start, city.timezone, "en-GB")}`,
    description: `${e.summary} ${e.venueName}, ${city.name}. Tickets with all-in prices.`.slice(0, 158),
    path: eventPath(e),
    locale,
    noindex: e.isDemo || endedLongAgo,
  });
}

/** Renders an event; `at` is the address it was requested on, redirected if not canonical. */
export async function EventPage({ params, searchParams, at }: { params: EventParams; searchParams: Promise<Record<string, string | string[] | undefined>>; at: string }) {
  const { locale, t, L } = await resolveLocale(params);
  const e = (await getEvent((await params).slug));
  if (!e) {
    const d = await dbEvent((await params).slug);
    if (!d) notFound();
    if (at !== eventPath(d.event)) permanentRedirect(L(eventPath(d.event)));
    return <DbEventPage e={d.event} types={d.types} sp={await searchParams} home={L("/")} />;
  }
  const path = eventPath(e);
  if (at !== path) permanentRedirect(L(path));
  const { city, country } = eventCity(e);
  const organiser = (await getOrganiser(e.organiser));
  const [photos, recap] = await Promise.all([eventPhotos(e.slug), eventRecapPhotos(e.slug)]);
  const il = intlLocale(locale, country.code);
  const ended = isPast(e);
  const dp = formatDateParts(e.start, city.timezone, il);
  const type = getEventType(e.type);
  const tickets = e.ticketTypes.map((tt) => {
    const b = ticketPrice({ amount: tt.price, currency: e.currency }, e.feeModel, e.feePct);
    return { id: tt.id, name: tt.name, description: tt.description, face: b.face, fee: b.fee, allIn: b.allIn, maxPerOrder: tt.maxPerOrder, salesStart: tt.salesStart,
      state: tt.salesStart && Date.parse(tt.salesStart) > Date.now() ? ("not_yet" as const) : tt.salesEnd && Date.parse(tt.salesEnd) < Date.now() ? ("closed" as const) : availability(tt) };
  });
  const more = (await listEvents({ organiser: e.organiser, demo: e.isDemo ? "include" : "exclude" })).filter((x) => x.slug !== e.slug).slice(0, 3);
  const crumbs = [
    { name: t.common.home, path: L("/") },
    { name: t.nav.events, path: L("/events") },
    { name: city.name, path: L(`/events/${city.slug}`) },
    { name: e.title, path: L(path) },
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
    image: [absoluteUrl(`${L(path)}/opengraph-image`)],
    organizer: organiser ? { "@type": "Organization", name: organiser.name, url: absoluteUrl(L(`/organisers/${organiser.slug}`)) } : undefined,
    offers: tickets.map((tk) => ({
      "@type": "Offer",
      name: tk.name,
      price: (tk.allIn / 10 ** (new Intl.NumberFormat("en", { style: "currency", currency: e.currency }).resolvedOptions().maximumFractionDigits ?? 2)).toFixed(2),
      priceCurrency: e.currency,
      availability: tk.state === "sold_out" ? "https://schema.org/SoldOut" : tk.state === "few_left" ? "https://schema.org/LimitedAvailability" : tk.state === "not_yet" ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
      url: absoluteUrl(L(path)),
      ...(tk.salesStart ? { validFrom: tk.salesStart } : {}),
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

      <DetailHero
        className="mt-6"
        media={<Plate photo={photos[0]?.src ?? (e.isDemo ? slotPhoto(`event.${e.slug}`)?.src : undefined)} sizes="100vw" priority tone={e.tone} label={photos[0]?.alt ?? e.title} className="absolute inset-0" />}
        stub={<Stub top={dp.weekday} big={dp.day} bottom={dp.month} />}
        eyebrow={<>
          {e.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}
          {type && <Badge tone="dark">{type.name[locale]}</Badge>}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[0.72rem] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md"><MapPin className="h-3.5 w-3.5" aria-hidden />{city.name}</span>
        </>}
        title={e.title}
        summary={e.summary}
      />

      <Container className="mt-12 grid gap-10 lg:grid-cols-[1fr_420px] lg:gap-14">
        <div>
          <RecordView item={{ kind: "event", slug: e.slug, name: e.title, href: L(path), photo: (e.cover ?? photos[0] ?? (e.isDemo ? slotPhoto(`event.${e.slug}`) : undefined))?.src }} />
          {photos.length > 1 && <div className="mb-10"><Thumbs photos={photos.slice(1)} /></div>}
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className=" bg-navy p-6 text-white"><dt className="flex items-center gap-2 font-mono text-[0.72rem] uppercase tracking-[0.12em] text-apricot"><CalendarDays className="h-4 w-4" aria-hidden />{t.event.when}</dt><dd className="display mt-3 text-2xl">{formatEventDate(e.start, city.timezone, il)}</dd><dd className="mt-1 text-sm text-white/80"><Clock className="me-1 inline h-3.5 w-3.5" aria-hidden />{formatEventTime(e.start, city.timezone, il)} – {formatEventTime(e.end, city.timezone, il)}</dd></div>
            <div className=" bg-apricot p-6 text-navy"><dt className="flex items-center gap-2 font-mono text-[0.72rem] uppercase tracking-[0.12em]"><MapPin className="h-4 w-4" aria-hidden />{t.event.where}</dt><dd className="display mt-3 text-2xl">{e.venueName}</dd><dd className="mt-1 text-sm text-ink-2">{e.address}, {country.name}</dd></div>
            {organiser && <div className=" bg-mist p-6 sm:col-span-2"><dt className="flex items-center gap-2 font-mono text-[0.72rem] uppercase tracking-[0.12em] text-ink-2"><UserRound className="h-4 w-4" aria-hidden />{t.event.organiser}</dt><dd className="mt-2"><Link href={L(`/organisers/${organiser.slug}`)} className="display text-2xl underline decoration-apricot decoration-2 underline-offset-[6px] hover:decoration-navy">{organiser.name}</Link></dd></div>}
          </dl>
          <p className="mt-3 text-xs text-ink-3">{t.event.timezoneNote} ({city.timezone.replace(/_/g, " ")})</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <AddToCalendar title={e.title} start={e.start} end={e.end} location={`${e.venueName}, ${e.address}`} description={e.summary} label={t.event.addToCalendar} />
            <ShareButton title={e.title} label={t.event.share} copied={t.event.copied} />
            <SaveButton kind="event" slug={e.slug} labels={{ save: t.saved.save, saved: t.saved.saved, signIn: t.saved.signInToSave }} next={L(path)} />
          </div>

          {ended && recap.length > 0 && (
            <section className="mt-16" aria-labelledby="recap">
              <SectionTitle n="00" id="recap">{t.event.fromTheEvent}</SectionTitle>
              <p className="mt-2 text-sm text-ink-2">{t.event.fromTheEventNote}</p>
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {recap.map((p, i) => (
                  <li key={p.src} className={i === 0 ? "relative col-span-2 row-span-2 aspect-square overflow-hidden bg-navy" : "relative aspect-square overflow-hidden bg-navy"}>
                    <a href={p.src} target="_blank" rel="noopener"><Image src={p.src} alt={p.alt} fill sizes={i === 0 ? "(min-width: 1024px) 480px, 100vw" : "(min-width: 1024px) 240px, 50vw"} className="object-cover transition duration-300 hover:scale-[1.03]" /></a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="mt-16" aria-labelledby="about"><SectionTitle n="01" id="about">{t.event.about}</SectionTitle>
            <div className="prose-editorial mt-4">{e.description.map((p) => <p key={p}>{p}</p>)}</div>
          </section>
          <section className="mt-16" aria-labelledby="programme"><SectionTitle n="02" id="programme">{t.event.programme}</SectionTitle>
            <ol className="relative mt-8 space-y-6 border-s-2 border-dashed border-apricot ps-8">{e.programme.map((p) => <li key={p.time + p.item} className="relative"><span aria-hidden className="absolute -start-[41px] top-1 h-4 w-4 rounded-full bg-apricot ring-4 ring-white" /><span className="tabular inline-block rounded-full bg-navy px-3 py-0.5 font-mono text-sm text-apricot">{p.time}</span><span className="mt-1 block text-lg">{p.item}</span></li>)}</ol>
          </section>
          <section className="mt-16 grid gap-5 sm:grid-cols-2" aria-label={t.event.refundPolicy}>
            <div className=" bg-mist p-6"><span className="grid h-11 w-11 place-items-center rounded-full bg-navy text-apricot"><ShieldCheck className="h-5 w-5" aria-hidden /></span><h2 className="mt-3 font-semibold">{t.event.refundPolicy}</h2><p className="mt-1 text-sm text-ink-2">{e.refundPolicy}</p></div>
            {(e.accessibility || e.ageRestriction) && <div className=" bg-mist p-6"><span className="grid h-11 w-11 place-items-center rounded-full bg-apricot text-navy"><Accessibility className="h-5 w-5" aria-hidden /></span>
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
        <section className="mt-24 bg-navy pb-20" aria-labelledby="more">
          <Container className="pt-14">
            <SectionTitle n="03" id="more" dark>{t.event.moreFrom}</SectionTitle>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{more.map((m) => <div key={m.slug} className="lift"><EventCard event={m} locale={locale} t={t} /></div>)}</div>
          </Container>
        </section>
      )}
      <div className="sticky bottom-0 z-30 border-t border-sand bg-ivory/95 p-3 backdrop-blur lg:hidden">
        <a href="#tickets" className="flex h-12 items-center justify-center rounded-full bg-apricot font-semibold text-navy">{t.common.getTickets}</a>
      </div>
    </>
  );
}
