import { createOrderAction } from "@/lib/actions/tickets";
import type { DbEvent, DbTicketType, SeatView } from "@/lib/server/ticketing";
import { cn } from "@/lib/cn";
import { Card, dateTime, Field, Flash, Input, money, SampleTag } from "./ui";
import { Submit } from "./client";
import { EN, type T as Tr } from "@/lib/app-i18n";

/** Real checkout (database-backed): holds inventory atomically, then moves to payment. */
export function DbCheckout({ event, lines, sel, sp, viewer, seats = [], T = EN }: {
  T?: Tr; event: DbEvent; lines: { type: DbTicketType; quantity: number }[]; sel: string;
  sp: Record<string, string | string[] | undefined>; viewer: { name: string; email: string } | null; seats?: SeatView[];
}) {
  const subtotal = lines.reduce((s, l) => s + l.type.price * l.quantity, 0);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <Card title={T("Your details")}>
        <Flash sp={sp} T={T} />
        <form action={createOrderAction} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="event" value={event.slug} /><input type="hidden" name="sel" value={sel} />
          <Field label={T("Name on tickets")}><Input name="name" required autoComplete="name" defaultValue={viewer?.name.includes("@") ? "" : viewer?.name} /></Field>
          <Field label={T("Email")} hint={T("Tickets are sent here")}><Input type="email" name="email" required autoComplete="email" defaultValue={viewer?.email} /></Field>
          <Field label={T("Phone (optional)")}><Input type="tel" name="phone" autoComplete="tel" /></Field>
          <Field label={T("Promo code")}><Input name="promo" maxLength={30} className="uppercase" /></Field>
          {lines.reduce((n, l) => n + l.quantity * l.type.admissions_per_ticket, 0) > 1 && (
            <Field label={T("Names on each ticket (optional)")} hint={T("One name per line, in order. Leave blank to use your name on every ticket.")} className="sm:col-span-2">
              <textarea name="attendees" rows={Math.min(6, lines.reduce((n, l) => n + l.quantity * l.type.admissions_per_ticket, 0))} maxLength={8000}
                className="w-full rounded-2xl border border-sand bg-white px-4 py-3 text-sm focus:outline-2 focus:outline-navy" />
            </Field>
          )}
          {lines.filter((l) => l.type.seated).map((l) => {
            const mine = seats.filter((x) => x.ticket_type_id === l.type.id);
            const rows = Object.entries(Object.groupBy(mine, (x) => `${x.section} · ${T("Row {row}", { row: x.row_label })}`));
            const need = l.quantity * l.type.admissions_per_ticket;
            return (
              <fieldset key={l.type.id} className="rounded-2xl border border-sand p-4 sm:col-span-2">
                <legend className="px-1 font-bold text-navy">{need > 1 ? T("Choose {n} seats for {type}", { n: need, type: l.type.name }) : T("Choose 1 seat for {type}", { type: l.type.name })}</legend>
                <p className="text-xs text-ink-3">{T("Optional — leave them all unticked and we'll give you the best available seats together where possible.")}</p>
                <div className="mt-3 space-y-2 overflow-x-auto">
                  {rows.map(([row, rs]) => (
                    <div key={row} className="flex items-center gap-1.5">
                      <span className="w-28 shrink-0 text-xs font-bold text-ink-3">{row}</span>
                      {rs!.map((x) => (
                        <label key={x.id} title={`${T("Seat")} ${x.row_label}${x.seat_number}${x.accessible ? ` (${T("accessible")})` : ""}${x.taken ? ` — ${T("taken")}` : ""}`}
                          className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-md border text-[0.65rem] font-bold has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white has-[:focus-visible]:outline-2",
                            x.taken ? "cursor-not-allowed border-transparent bg-navy/10 text-ink-3 line-through" : x.accessible ? "cursor-pointer border-success bg-success/10" : "cursor-pointer border-sand bg-white")}>
                          <input type="checkbox" name="seat" value={x.id} disabled={x.taken} className="sr-only" aria-label={`${T("Row {row}", { row: x.row_label })}, ${T("Seat")} ${x.seat_number}${x.accessible ? `, ${T("accessible")}` : ""}`} />
                          {x.seat_number}
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              </fieldset>
            );
          })}
          <label className="flex gap-2 text-sm sm:col-span-2"><input type="checkbox" name="terms" required className="mt-1" /> {T("I accept the terms of sale and the organiser's refund policy")}{event.refund_policy ? `: ${event.refund_policy}` : "."}</label>
          <label className="flex gap-2 text-sm sm:col-span-2"><input type="checkbox" name="news" className="mt-1" /> {T("Email me about new events and offers. Unsubscribe any time.")}</label>
          <div className="sm:col-span-2"><Submit>{T("Reserve tickets")}</Submit></div>
          <p className="text-xs text-ink-3 sm:col-span-2">{T("Your tickets are held while you pay. No account needed — we'll link them to your account automatically if you sign in with this email.")}</p>
        </form>
      </Card>
      <aside>
        <Card title={T("Order summary")}>
          <p className="font-bold">{event.title}<SampleTag show={event.is_demo} T={T} /></p>
          <p className="text-sm text-ink-2">{dateTime(event.starts_at, event.timezone, T.locale)} · {event.venue_name}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {lines.map((l) => <li key={l.type.id} className="flex justify-between gap-3"><span>{l.quantity} × {l.type.name}</span><span>{l.type.price === 0 ? T("Free") : money(l.type.price * l.quantity, event.currency)}</span></li>)}
          </ul>
          <p className="mt-4 flex justify-between border-t border-line pt-3 font-semibold text-navy"><span>{T("Tickets")}</span><span>{money(subtotal, event.currency)}</span></p>
          {event.fee_model === "buyer_pays" && subtotal > 0 && <p className="mt-1 text-xs text-ink-3">{T("A booking fee is added and shown before you pay.")}</p>}
          {event.is_demo && <p className="mt-3 rounded-lg bg-mist px-3 py-2 text-xs text-navy">{T("Sample event: you can test checkout here, but tickets aren't valid for entry and no real money is taken.")}</p>}
        </Card>
      </aside>
    </div>
  );
}
