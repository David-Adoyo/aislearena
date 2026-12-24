import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { eventAction } from "@/lib/actions/business";
import { eventForOrganiser, MAX_RECAP_PHOTOS, photosFor, ticketPricingFor, ticketSalesByEvent } from "@/lib/server/organisations";
import { TicketCosting } from "@/components/app/ticket-costing";
import { ticketCost, type FeeModel } from "@/lib/ticket-costing";
import { PhotoManager } from "@/components/app/photo-manager";
import { attendance, eventSeats } from "@/lib/server/ticketing";
import { loadOrg } from "@/lib/server/portal";
import { organiserNav } from "@/components/app/nav";
import { Card, dateTime, Field, Flash, Input, money, Notice, PortalShell, SampleTag, Select, Stat, Status, Table, Td, Textarea } from "@/components/app/ui";
import { AutoRefresh, Submit } from "@/components/app/client";
import { ButtonLink } from "@/components/ui";
import { cn } from "@/lib/cn";
import { BarChart } from "@/components/app/bar-chart";
import { eventSalesByDay } from "@/lib/server/analytics";
import { daysBetween, todayIn } from "@/lib/calendar";
import { eventPath } from "@/lib/urls";
import QRCode from "qrcode";
import { TicketDesigner } from "@/components/app/ticket-designer";
import { photoAction } from "@/lib/actions/business";

export const metadata = { title: "Manage event" };

/** A UTC instant as the "YYYY-MM-DDTHH:mm" value a datetime-local input expects, in the event's time zone. */
function localInput(d: Date, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

const tabs = [["overview", "Overview"], ["tickets", "Tickets"], ["design", "Ticket design"], ["seating", "Seating"], ["photos", "Photos"], ["after", "After the event"], ["gates", "Gates & staff"], ["promos", "Promo codes"], ["orders", "Orders"], ["attendance", "Live attendance"], ["announce", "Announcements"], ["danger", "Postpone / cancel"]] as const;
type Tab = (typeof tabs)[number][0];

function Op({ org, event, tab, op, children, className }: { org: string; event: string; tab: Tab; op: string; children: ReactNode; className?: string }) {
  return (
    <form action={eventAction} className={className}>
      <input type="hidden" name="org" value={org} /><input type="hidden" name="event" value={event} /><input type="hidden" name="tab" value={tab} /><input type="hidden" name="op" value={op} />
      {children}
    </form>
  );
}

export default async function ManageEvent({ params, searchParams }: PageProps<"/[lang]/organiser/[org]/events/[id]">) {
  const { org: slug, id } = await params;
  const { v, org } = await loadOrg(slug, "organiser", `/organiser/${slug}/events/${id}`);
  const sp = await searchParams;
  const d = await eventForOrganiser(v.id, id);
  if (!d || d.event.organisation_id !== org.id) notFound();
  const e = d.event;
  const tab: Tab = tabs.find(([k]) => k === sp.tab)?.[0] ?? "overview";
  const live = e.status === "published";
  const pricing = await ticketPricingFor(org.id, e.currency, org.country_code);
  const eventSales = tab === "overview" ? (await ticketSalesByEvent(v.id, org.id)).find((x) => x.id === e.id) : undefined;
  const att = tab === "attendance" || tab === "overview" ? await attendance(v.id, e.id) : null;
  const seats = tab === "seating" ? await eventSeats(e.id) : [];
  const photos = tab === "photos" ? await photosFor(v.id, { eventId: e.id }) : tab === "after" ? await photosFor(v.id, { eventId: e.id }, "recap") : [];
  const salesDays = tab === "tickets" ? await eventSalesByDay(e.id) : [];
  const salesSeries = (() => {
    if (salesDays.length === 0) return [];
    const last = [todayIn(e.timezone), new Date(e.ends_at).toISOString().slice(0, 10)].sort()[0]!;
    const all = daysBetween(salesDays[0]!.day, last > salesDays[0]!.day ? last : salesDays[0]!.day, 400) ?? salesDays.map((x) => x.day);
    const shown = all.slice(-120);
    const by = new Map(salesDays.map((x) => [x.day, x.tickets]));
    const before = salesDays.filter((x) => x.day < shown[0]!).reduce((n, x) => n + x.tickets, 0);
    const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
    return shown.map((day, i) => ({ label: fmt(day, { weekday: "short", day: "numeric", month: "short" }), short: fmt(day, { day: "numeric", month: "short" }), value: (by.get(day) ?? 0) + (i === 0 ? before : 0) }));
  })();
  const started = new Date(e.starts_at).getTime() <= Date.now();
  const base = `/organiser/${org.slug}/events/${e.id}`;
  const typeCapacity = d.types.reduce((s, t) => s + t.capacity * t.admissions_per_ticket, 0);

  return (
    <PortalShell eyebrow={org.name} title={e.title} nav={organiserNav(org.slug, "")}
      subtitle={<span className="flex flex-wrap items-center gap-2"><Status value={e.status} />{e.sales_paused && live && <Status value="pending" label="sales paused" />} {dateTime(e.starts_at)} · {e.venue_name}<SampleTag show={e.is_demo} /></span>}
      actions={e.status !== "draft" && e.status !== "in_review" ? <ButtonLink href={eventPath(e)} variant="secondary" size="sm">View public page</ButtonLink> : undefined}>
      <Flash sp={sp} />
      {e.review_note && e.status === "draft" && <div className="mb-4"><Notice tone="warning">Review feedback: {e.review_note}</Notice></div>}
      <nav aria-label="Event sections" className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1">
        {tabs.map(([k, label]) => <Link key={k} href={`${base}?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-sm font-bold", tab === k ? "bg-apricot text-navy" : "text-navy hover:bg-champagne")}>{label}</Link>)}
      </nav>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <Stat label="Tickets sold" value={e.sold} hint={`of ${e.capacity} capacity`} />
            <Stat label="On hold at checkout" value={e.held} />
            <Stat label="Gross sales" value={money(d.sales.gross, e.currency)} hint={`${d.sales.orders} orders`} />
            <Stat label="Checked in" value={att ? `${att.checked_in}/${att.issued}` : "—"} />
          </div>
          {eventSales && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Buyers paid" value={money(eventSales.buyersPaid, e.currency)} />
              <Stat label="Platform commission" value={money(eventSales.commission, e.currency)} hint={`${pricing.feeBps / 100}% per paid ticket`} />
              <Stat label="Your share" value={money(eventSales.sellerGets, e.currency)} hint="before refunds" />
            </div>
          )}
          <Card title="Status & sales">
            {e.status === "draft" && (
              <Op org={org.slug} event={e.id} tab="overview" op="submit" className="space-y-3">
                <p className="text-sm text-ink-2">When your ticket types, gates and details are ready, submit the event for review. We check organiser identity and event details before tickets go on sale.</p>
                {d.types.length === 0 && <Notice tone="warning">Add at least one ticket type first.</Notice>}
                <Submit>Submit for review</Submit>
              </Op>
            )}
            {e.status === "in_review" && <p className="text-sm text-ink-2">In review. You'll get an email when it's approved.</p>}
            {live && (
              <Op org={org.slug} event={e.id} tab="overview" op={e.sales_paused ? "resume" : "pause"} className="space-y-3">
                <p className="text-sm text-ink-2">{e.sales_paused ? "Sales are paused — existing tickets stay valid." : "Tickets are on sale."}</p>
                <Submit variant="secondary">{e.sales_paused ? "Resume sales" : "Pause sales"}</Submit>
              </Op>
            )}
            {["cancelled", "postponed", "ended", "settled"].includes(e.status) && <p className="text-sm text-ink-2">This event is {e.status}.</p>}
          </Card>
        </div>
      )}

      {tab === "tickets" && (
        <Card title="Ticket types">
          {typeCapacity > e.capacity && <div className="mb-4"><Notice tone="warning">Ticket type allocations ({typeCapacity}) exceed venue capacity ({e.capacity}). Sales always stop at venue capacity.</Notice></div>}
          <Table head={["Name", "Price", "Buyer pays", "You receive", "Sold", "Held", "Allocation", "Per order", "Visibility", "On sale"]} empty="No ticket types yet.">
            {d.types.map((t) => <tr key={t.id}><Td className="font-bold">{t.name}{t.admissions_per_ticket > 1 ? ` (admits ${t.admissions_per_ticket})` : ""}</Td><Td>{t.price === 0 ? "Free" : money(t.price, e.currency)}</Td><Td>{money(ticketCost(t.price, e.fee_model as FeeModel, pricing.feeBps).buyerPays, e.currency)}</Td><Td className="font-bold">{money(ticketCost(t.price, e.fee_model as FeeModel, pricing.feeBps).sellerGets, e.currency)}</Td><Td>{t.sold}</Td><Td>{t.held}</Td><Td>{t.capacity}</Td><Td>{t.max_per_order}</Td><Td>{t.visibility}</Td>
              <Td>
                <p className="whitespace-nowrap text-xs">{t.sales_start ? `From ${dateTime(t.sales_start, e.timezone)}` : "Now"}{t.sales_end ? ` · until ${dateTime(t.sales_end, e.timezone)}` : ""}</p>
                {["draft", "in_review", "published", "postponed"].includes(e.status) && (
                  <details className="mt-1 text-xs"><summary className="cursor-pointer font-bold text-navy underline">Change</summary>
                    <Op org={org.slug} event={e.id} tab="tickets" op="sales_window" className="mt-2 grid gap-2">
                      <input type="hidden" name="type" value={t.id} />
                      <Field label="Opens"><Input type="datetime-local" name="sales_start" defaultValue={t.sales_start ? localInput(t.sales_start, e.timezone) : ""} /></Field>
                      <Field label="Closes"><Input type="datetime-local" name="sales_end" defaultValue={t.sales_end ? localInput(t.sales_end, e.timezone) : ""} /></Field>
                      <Submit variant="secondary" className="!h-8 !px-3 !text-xs">Save</Submit>
                    </Op>
                  </details>
                )}
              </Td></tr>)}
          </Table>
          {["draft", "in_review", "published", "postponed"].includes(e.status) && (
            <Op org={org.slug} event={e.id} tab="tickets" op="ticket_type" className="mt-5 grid items-end gap-3 rounded-xl bg-champagne/50 p-4 sm:grid-cols-4">
              <Field label="Name"><Input name="name" required maxLength={80} placeholder="Early bird" /></Field>
              <Field label={`Price (${e.currency})`}><Input name="price" inputMode="decimal" required placeholder="0 for free" /></Field>
              <Field label="Allocation"><Input type="number" name="capacity" min={1} required /></Field>
              <Field label="Max per order"><Input type="number" name="max_per_order" min={1} max={20} defaultValue={10} /></Field>
              <Field label="Admits"><Input type="number" name="admissions" min={1} max={20} defaultValue={1} /></Field>
              <Field label="Visibility"><Select name="visibility"><option value="public">Public</option><option value="hidden">Hidden (link / promo only)</option></Select></Field>
              <Field label="Description" className="sm:col-span-2"><Input name="description" maxLength={300} /></Field>
              <Field label="On sale from" hint="Optional. Event's local time."><Input type="datetime-local" name="sales_start" /></Field>
              <Field label="On sale until" hint="Optional, e.g. early bird ends"><Input type="datetime-local" name="sales_end" /></Field>
              <Submit>Add ticket type</Submit>
              <TicketCosting className="sm:col-span-4" currency={e.currency} feeBps={pricing.feeBps} vatBps={pricing.vatBps} model={e.fee_model as FeeModel} watch={{ price: "price", quantity: "capacity" }} />
            </Op>
          )}
        </Card>
      )}

      {tab === "tickets" && (
        <Card title="Sales over time" className="mt-6">
          {salesSeries.length === 0 ? <p className="text-sm text-ink-2">No paid tickets yet. Once sales start, this shows tickets sold to date, day by day (complimentary tickets are not counted).</p>
            : <BarChart title="Tickets sold to date" data={salesSeries} format="count" cumulative />}
        </Card>
      )}

      {tab === "tickets" && d.types.length > 0 && ["draft", "in_review", "published", "postponed"].includes(e.status) && (
        <Card title="Complimentary tickets" className="mt-6">
          <p className="text-sm text-ink-2">Free tickets for guests, press or performers. No fees are charged and they count towards capacity. The guest sees them in their account when they sign in with this email.</p>
          <Op org={org.slug} event={e.id} tab="tickets" op="comps" className="mt-4 grid items-end gap-3 sm:grid-cols-5">
            <Field label="Ticket type"><Select name="type" required>{d.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
            <Field label="Guest name"><Input name="name" required minLength={2} maxLength={80} /></Field>
            <Field label="Guest email"><Input type="email" name="email" required /></Field>
            <Field label="Quantity"><Input type="number" name="quantity" min={1} max={50} defaultValue={1} required /></Field>
            <Submit>Issue tickets</Submit>
          </Op>
          {d.orders.some((o) => o.source === "complimentary") && (
            <ul className="mt-5 divide-y divide-sand text-sm">
              {d.orders.filter((o) => o.source === "complimentary").map((o) => <li key={o.id} className="flex flex-wrap justify-between gap-2 py-2"><span><strong>{o.buyer_name}</strong> · {o.buyer_email}</span><span>{o.tickets} ticket{o.tickets === 1 ? "" : "s"} · {dateTime(o.created_at, e.timezone)}</span></li>)}
            </ul>
          )}
        </Card>
      )}

      {tab === "seating" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Card title="Seat map">
            {seats.length === 0 ? <p className="text-ink-2">No reserved seating yet. General admission tickets work without a seat map.</p> : (
              <div className="space-y-6">
                {Object.entries(Object.groupBy(seats, (x) => `${x.ticket_type_id}|${x.section}`)).map(([key, list]) => {
                  const [typeId, section] = key.split("|");
                  const rows = Object.entries(Object.groupBy(list!, (x) => x.row_label));
                  return (
                    <div key={key}>
                      <p className="font-bold text-navy">{section} <span className="font-normal text-ink-3">· {d.types.find((t) => t.id === typeId)?.name} · {list!.filter((x) => x.taken).length}/{list!.length} taken</span></p>
                      <div className="mt-2 space-y-1 overflow-x-auto">
                        {rows.map(([row, rs]) => (
                          <div key={row} className="flex items-center gap-1">
                            <span className="w-5 text-xs font-bold text-ink-3">{row}</span>
                            {rs!.map((x) => <span key={x.id} title={`${row}${x.seat_number}${x.accessible ? " (accessible)" : ""}${x.taken ? " — taken" : ""}`} className={cn("h-4 w-4 shrink-0 rounded-sm", x.taken ? "bg-navy" : x.accessible ? "bg-success/60" : "bg-sand")} />)}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-ink-3"><span className="mr-1 inline-block h-3 w-3 rounded-sm bg-sand align-middle" /> available <span className="ml-3 mr-1 inline-block h-3 w-3 rounded-sm bg-success/60 align-middle" /> accessible <span className="ml-3 mr-1 inline-block h-3 w-3 rounded-sm bg-navy align-middle" /> held or sold</p>
              </div>
            )}
          </Card>
          <Card title="Add a block of seats">
            {d.types.length === 0 ? <p className="text-ink-2">Add a ticket type first.</p> : (
              <Op org={org.slug} event={e.id} tab="seating" op="seats" className="grid gap-3">
                <Field label="Ticket type"><Select name="type" required>{d.types.map((t) => <option key={t.id} value={t.id}>{t.name}{t.seats ? ` (${t.seats} seats)` : ""}</option>)}</Select></Field>
                <Field label="Section"><Input name="section" required maxLength={40} placeholder="Stalls" /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Rows (A–Z)"><Input type="number" name="rows" min={1} max={26} required defaultValue={5} /></Field>
                  <Field label="Seats per row"><Input type="number" name="per_row" min={1} max={100} required defaultValue={12} /></Field>
                </div>
                <Field label="Accessible rows" hint="Letters, e.g. A"><Input name="accessible" maxLength={60} /></Field>
                <p className="text-xs text-ink-3">The ticket type's allocation becomes its number of seats. Buyers pick seats at checkout, or get the best available seats automatically.</p>
                <Submit>Lay out seats</Submit>
              </Op>
            )}
          </Card>
        </div>
      )}

      {tab === "design" && !d.brandingReady && <Notice>Ticket design is being switched on. Your tickets use the standard Aisle &amp; Arena design until then; check back shortly.</Notice>}
      {tab === "design" && d.brandingReady && (
        <>
          <Card title="Ticket design" className="mb-6">
            <p className="mb-6 max-w-2xl text-ink-2">Make tickets look like your event: your colours, your logo and a short note for guests. It&rsquo;s free, and it updates every ticket for this event straight away, including ones already sold. Buyers see it on their ticket in their account.</p>
            <Op org={org.slug} event={e.id} tab="design" op="design">
              <TicketDesigner
                initial={{ bg: e.ticket_bg, accent: e.ticket_accent, message: e.ticket_message, showCover: e.ticket_show_cover, logo: e.ticket_logo, cover: e.cover }}
                event={{ title: e.title, when: dateTime(e.starts_at, e.timezone), venue: e.venue_name, typeName: d.types[0]?.name ?? "General admission", orgName: e.org_name }}
                sampleQr={await QRCode.toString("SAMPLE-NOT-A-TICKET", { type: "svg", margin: 1 })} />
              <div className="mt-6 flex flex-wrap gap-3"><Submit>Save ticket design</Submit></div>
            </Op>
            <Op org={org.slug} event={e.id} tab="design" op="design" className="mt-3"><input type="hidden" name="reset" value="1" /><button className="text-sm font-bold text-navy underline">Reset to the Aisle &amp; Arena default</button></Op>
          </Card>
          <Card title="Logo on the ticket">
            {e.ticket_logo ? (
              <div className="mb-4 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/${e.ticket_logo}`} alt={`${e.org_name} logo`} className="h-16 w-16 rounded-lg bg-white object-contain p-1 ring-1 ring-line" />
                <form action={photoAction}><input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value="organiser" /><input type="hidden" name="event" value={e.id} /><input type="hidden" name="gallery" value="ticket_logo" /><input type="hidden" name="op" value="remove" /><input type="hidden" name="media" value={e.ticket_logo} />
                  <button className="text-sm font-bold text-error underline">Remove logo</button></form>
              </div>
            ) : <p className="mb-4 text-ink-2">No logo yet. A square logo on a plain background looks best; it sits on a small white tile.</p>}
            <form action={photoAction} className="grid items-end gap-3 rounded-xl bg-champagne/50 p-4 sm:grid-cols-[1fr_auto]">
              <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value="organiser" /><input type="hidden" name="event" value={e.id} /><input type="hidden" name="gallery" value="ticket_logo" /><input type="hidden" name="op" value="add" />
              <input type="hidden" name="alt" value={`${e.org_name} logo`} />
              <Field label={e.ticket_logo ? "Replace logo" : "Upload logo"} hint="PNG, JPEG or WebP, up to 5 MB. Use your own logo or one you have permission to use."><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="block w-full text-sm" /></Field>
              <Submit>Upload</Submit>
            </form>
          </Card>
        </>
      )}
      {tab === "photos" && <Card title="Event photos"><PhotoManager org={org.slug} portal="organiser" eventId={e.id} photos={photos} /></Card>}
      {tab === "after" && (
        <Card title="Photos from the event">
          <p className="mb-4 max-w-2xl text-sm text-ink-2">
            Share the best moments once your event has happened. They appear in a &ldquo;From the event&rdquo; gallery on the public event page, which helps sell your next one.
            Up to {MAX_RECAP_PHOTOS} photos, one at a time.
          </p>
          <PhotoManager org={org.slug} portal="organiser" eventId={e.id} photos={photos} gallery="recap"
            locked={["draft", "in_review", "cancelled"].includes(e.status) ? "Post-event photos are for events that went ahead." : !started ? `You can add photos here once the event starts (${dateTime(e.starts_at)}).` : undefined} />
        </Card>
      )}

      {tab === "gates" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Gates">
            <ul className="mb-4 space-y-1 text-sm">{d.gates.map((g) => <li key={g.id} className="font-bold">{g.name}</li>)}{d.gates.length === 0 && <li className="text-ink-2">No gates yet.</li>}</ul>
            <Op org={org.slug} event={e.id} tab="gates" op="gate" className="flex items-end gap-2"><Field label="Gate name"><Input name="name" required maxLength={60} /></Field><Submit>Add</Submit></Op>
          </Card>
          <Card title="Gate staff">
            <ul className="mb-4 space-y-1 text-sm">{d.staff.map((s) => <li key={s.user_id}>{s.email} · {s.gate ?? "any gate"}</li>)}{d.staff.length === 0 && <li className="text-ink-2">No staff yet.</li>}</ul>
            <Op org={org.slug} event={e.id} tab="gates" op="staff" className="grid items-end gap-2 sm:grid-cols-[1fr_auto_auto]">
              <Field label="Email (they must have signed in once)"><Input type="email" name="email" required /></Field>
              <Field label="Gate"><Select name="gate"><option value="">Any</option>{d.gates.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
              <Submit>Add</Submit>
            </Op>
          </Card>
          <Card title="Scanner devices" className="lg:col-span-2">
            <Table head={["Device", "Pairing code", "Paired"]} empty="Staff can scan from any phone by signing in at /scan. Register devices to track which phone scanned each ticket.">
              {d.devices.map((x) => <tr key={x.id}><Td>{x.label}</Td><Td className="font-mono">{x.pairing_code}</Td><Td>{x.paired_at ? dateTime(x.paired_at) : "Not yet"}</Td></tr>)}
            </Table>
            <Op org={org.slug} event={e.id} tab="gates" op="device" className="mt-4 flex items-end gap-2"><Field label="Device label"><Input name="label" maxLength={60} placeholder="Gate A phone 1" /></Field><Submit variant="secondary">Register device</Submit></Op>
          </Card>
        </div>
      )}

      {tab === "promos" && (
        <Card title="Promo codes">
          <Table head={["Code", "Discount", "Used", "Limit"]} empty="No promo codes.">
            {d.promos.map((p) => <tr key={p.id}><Td className="font-mono font-bold">{p.code}</Td><Td>{p.kind === "percent" ? `${p.value}%` : money(p.value, e.currency)}</Td><Td>{p.used}</Td><Td>{p.max_uses ?? "∞"}</Td></tr>)}
          </Table>
          <Op org={org.slug} event={e.id} tab="promos" op="promo" className="mt-5 grid items-end gap-3 sm:grid-cols-5">
            <Field label="Code"><Input name="code" required maxLength={30} className="uppercase" /></Field>
            <Field label="Type"><Select name="kind"><option value="percent">Percent off</option><option value="fixed">Amount off</option></Select></Field>
            <Field label="Value"><Input name="value" inputMode="decimal" required /></Field>
            <Field label="Max uses"><Input type="number" name="max_uses" min={1} /></Field>
            <Submit>Create</Submit>
          </Op>
        </Card>
      )}

      {tab === "orders" && (
        <Card title={`Orders · ${d.orders.length}`}>
          <Table head={["Reference", "Buyer", "Tickets", "Total", "Status", "Placed"]} empty="No orders yet.">
            {d.orders.map((o) => <tr key={o.id}><Td className="font-mono">{o.reference}</Td><Td>{o.buyer_name}<br /><span className="text-xs text-ink-3">{o.buyer_email}</span></Td><Td>{o.tickets}</Td><Td>{o.source === "complimentary" ? "Complimentary" : money(o.total, e.currency)}</Td><Td><Status value={o.status} /></Td><Td>{dateTime(o.created_at)}</Td></tr>)}
          </Table>
        </Card>
      )}

      {tab === "attendance" && att && (
        <div className="space-y-6">
          <AutoRefresh seconds={5} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Checked in" value={`${att.checked_in} / ${att.issued}`} hint={att.issued ? `${Math.round((att.checked_in / att.issued) * 100)}%` : undefined} />
            <Stat label="Scans last minute" value={att.perMinute} />
            <Stat label="Still to arrive" value={att.issued - att.checked_in} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="By gate"><Table head={["Gate", "Admitted"]} empty="No check-ins yet.">{att.byGate.map((g) => <tr key={g.gate}><Td>{g.gate}</Td><Td>{g.n}</Td></tr>)}</Table></Card>
            <Card title="By ticket type"><Table head={["Type", "Admitted", "Issued"]}>{att.byType.map((t) => <tr key={t.name}><Td>{t.name}</Td><Td>{t.checked_in}</Td><Td>{t.issued}</Td></tr>)}</Table></Card>
          </div>
          <Card title="Recent scans">
            <Table head={["Time", "Result", "Holder", "Gate"]} empty="No scans yet.">
              {att.recent.map((s, i) => <tr key={i}><Td>{dateTime(s.at)}</Td><Td>{s.accepted ? <Status value="accepted" /> : <Status value="rejected" label={s.reason.replace(/_/g, " ")} />}</Td><Td>{s.holder ?? "—"}</Td><Td>{s.gate ?? "—"}</Td></tr>)}
            </Table>
          </Card>
        </div>
      )}

      {tab === "announce" && (
        <Card title="Message ticket holders">
          <Op org={org.slug} event={e.id} tab="announce" op="announce" className="space-y-3">
            <Field label="Title"><Input name="title" required maxLength={120} /></Field>
            <Field label="Message"><Textarea name="body" required maxLength={2000} rows={4} placeholder="Gate times, parking, weather…" /></Field>
            <Submit>Save announcement</Submit>
          </Op>
          <p className="mt-2 text-xs text-ink-3">Announcements are recorded and shown to ticket holders. Email/SMS delivery runs when a messaging provider is configured.</p>
          <ul className="mt-6 divide-y divide-line">{d.announcements.map((a) => <li key={a.id} className="py-3"><p className="font-bold">{a.title}</p><p className="text-sm text-ink-2">{a.body}</p><p className="text-xs text-ink-3">{dateTime(a.created_at)} · {a.recipients} recipients</p></li>)}</ul>
        </Card>
      )}

      {tab === "danger" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Postpone">
            <Op org={org.slug} event={e.id} tab="danger" op="postpone" className="space-y-3">
              <p className="text-sm text-ink-2">Tickets stay valid. Holders can request a refund under your policy. Announce the new date afterwards.</p>
              <Submit variant="secondary" confirm="Mark this event as postponed?">Postpone event</Submit>
            </Op>
          </Card>
          <Card title="Cancel event">
            {e.status === "cancelled" ? <p className="text-sm">This event is cancelled.</p> : (
              <Op org={org.slug} event={e.id} tab="danger" op="cancel" className="space-y-3">
                <p className="text-sm text-ink-2">Every ticket holder is refunded in full, including booking fees. This cannot be undone.</p>
                <Field label={`Type “${e.title}” to confirm`}><Input name="confirm_title" required autoComplete="off" /></Field>
                <Submit variant="danger" confirm="Cancel the event and refund everyone?">Cancel and refund all</Submit>
              </Op>
            )}
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
