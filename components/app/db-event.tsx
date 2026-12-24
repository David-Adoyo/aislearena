import { selectTicketsAction } from "@/lib/actions/tickets";
import { eventPath } from "@/lib/urls";
import type { DbEvent, DbTicketType } from "@/lib/server/ticketing";
import { JsonLd } from "@/components/json-ld";
import { Breadcrumbs, Container } from "@/components/ui";
import { absoluteUrl } from "@/lib/seo";
import { getCity } from "@/config/markets";
import { Card, dateTime, Flash, money, SampleTag } from "./ui";
import { Submit } from "./client";

/** Public page for events that exist only in the database (created by organisers). */
export function DbEventPage({ e, types, sp, home }: { e: DbEvent; types: DbTicketType[]; sp: Record<string, string | string[] | undefined>; home: string }) {
  const city = getCity(e.city);
  const onSale = e.status === "published" && !e.sales_paused && e.ends_at > new Date();
  const visible = types.filter((t) => t.visibility === "public");
  const ld = {
    "@context": "https://schema.org", "@type": "Event", name: e.title, description: e.summary, startDate: e.starts_at.toISOString(), endDate: e.ends_at.toISOString(),
    eventStatus: e.status === "cancelled" ? "https://schema.org/EventCancelled" : e.status === "postponed" ? "https://schema.org/EventPostponed" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: e.venue_name, address: { "@type": "PostalAddress", streetAddress: e.address, addressLocality: city?.name ?? e.city, addressCountry: e.country_code } },
    organizer: { "@type": "Organization", name: e.org_name },
    offers: visible.map((t) => ({ "@type": "Offer", name: t.name, price: (t.price / 100).toFixed(2), priceCurrency: e.currency, availability: t.sold + t.held >= t.capacity ? "https://schema.org/SoldOut" : "https://schema.org/InStock", url: absoluteUrl(eventPath(e)) })),
  };
  return (
    <Container className="py-10">
      {!e.is_demo && <JsonLd data={ld} />}
      <Breadcrumbs items={[{ name: "Home", href: home }, { name: "Events", href: "/events" }, { name: e.title }]} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="eyebrow mb-2">{city?.name ?? e.city} · {e.org_name}</p>
          <h1 className="display text-4xl sm:text-5xl">{e.title}<SampleTag show={e.is_demo} /></h1>
          <p className="mt-4 text-lg text-ink-2">{e.summary}</p>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            <div><dt className="text-sm text-ink-3">When</dt><dd className="font-bold">{dateTime(e.starts_at, e.timezone)}</dd></div>
            <div><dt className="text-sm text-ink-3">Where</dt><dd className="font-bold">{e.venue_name}{e.address ? `, ${e.address}` : ""}</dd></div>
          </dl>
          {e.description && <div className="mt-8 whitespace-pre-line leading-relaxed">{e.description}</div>}
          {e.refund_policy && <p className="mt-6 text-sm text-ink-2"><strong>Refunds:</strong> {e.refund_policy}</p>}
        </div>
        <aside>
          <Card title="Tickets">
            <Flash sp={sp} />
            {!onSale ? <p className="text-ink-2">{e.status === "cancelled" ? "This event has been cancelled." : e.status === "postponed" ? "This event has been postponed." : "Tickets are not on sale."}</p> : (
              <form action={selectTicketsAction} className="space-y-3">
                <input type="hidden" name="event" value={e.slug} />
                {visible.map((t) => {
                  const left = t.capacity - t.sold - t.held;
                  const now = Date.now();
                  const notYet = t.sales_start && t.sales_start.getTime() > now;
                  const closed = t.sales_end && t.sales_end.getTime() < now;
                  return (
                    <label key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                      <span><span className="font-bold">{t.name}</span><br /><span className="text-sm text-ink-2">{t.price === 0 ? "Free" : money(t.price, e.currency)}{e.fee_model === "buyer_pays" && t.price > 0 ? " + fee" : ""}</span></span>
                      {notYet ? <span className="text-end text-sm font-bold text-ink-3">On sale {dateTime(t.sales_start, e.timezone)}</span> : closed ? <span className="text-sm font-bold text-ink-3">Sales closed</span> : left <= 0 ? <span className="text-sm font-bold text-ink-3">Sold out</span> : <input type="number" name={`q_${t.id}`} min={0} max={Math.min(t.max_per_order, left)} defaultValue={0} aria-label={`Quantity of ${t.name}`} className="w-16 rounded-lg border-2 border-navy/15 px-2 py-1.5" />}
                    </label>
                  );
                })}
                <Submit>Continue</Submit>
              </form>
            )}
          </Card>
        </aside>
      </div>
    </Container>
  );
}
