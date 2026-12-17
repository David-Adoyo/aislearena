import { createOrderAction } from "@/lib/actions/tickets";
import type { DbEvent, DbTicketType } from "@/lib/server/ticketing";
import { Card, dateTime, Field, Flash, Input, money, SampleTag } from "./ui";
import { Submit } from "./client";

/** Real checkout (database-backed): holds inventory atomically, then moves to payment. */
export function DbCheckout({ event, lines, sel, sp, viewer }: {
  event: DbEvent; lines: { type: DbTicketType; quantity: number }[]; sel: string;
  sp: Record<string, string | string[] | undefined>; viewer: { name: string; email: string } | null;
}) {
  const subtotal = lines.reduce((s, l) => s + l.type.price * l.quantity, 0);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <Card title="Your details">
        <Flash sp={sp} />
        <form action={createOrderAction} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="event" value={event.slug} /><input type="hidden" name="sel" value={sel} />
          <Field label="Name on tickets"><Input name="name" required autoComplete="name" defaultValue={viewer?.name.includes("@") ? "" : viewer?.name} /></Field>
          <Field label="Email" hint="Tickets are sent here"><Input type="email" name="email" required autoComplete="email" defaultValue={viewer?.email} /></Field>
          <Field label="Phone (optional)"><Input type="tel" name="phone" autoComplete="tel" /></Field>
          <Field label="Promo code"><Input name="promo" maxLength={30} className="uppercase" /></Field>
          <label className="flex gap-2 text-sm sm:col-span-2"><input type="checkbox" name="terms" required className="mt-1" /> I accept the terms of sale and the organiser's refund policy{event.refund_policy ? `: ${event.refund_policy}` : "."}</label>
          <div className="sm:col-span-2"><Submit>Reserve tickets</Submit></div>
          <p className="text-xs text-ink-3 sm:col-span-2">Your tickets are held while you pay. No account needed — we'll link them to your account automatically if you sign in with this email.</p>
        </form>
      </Card>
      <aside>
        <Card title="Order summary">
          <p className="font-bold">{event.title}<SampleTag show={event.is_demo} /></p>
          <p className="text-sm text-ink-2">{dateTime(event.starts_at, event.timezone)} · {event.venue_name}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {lines.map((l) => <li key={l.type.id} className="flex justify-between gap-3"><span>{l.quantity} × {l.type.name}</span><span>{l.type.price === 0 ? "Free" : money(l.type.price * l.quantity, event.currency)}</span></li>)}
          </ul>
          <p className="mt-4 flex justify-between border-t border-line pt-3 font-extrabold text-navy"><span>Tickets</span><span>{money(subtotal, event.currency)}</span></p>
          {event.fee_model === "buyer_pays" && subtotal > 0 && <p className="mt-1 text-xs text-ink-3">A booking fee is added and shown before you pay.</p>}
          {event.is_demo && <p className="mt-3 text-xs font-bold text-error">Sample event — tickets are not valid for entry and no real money is taken.</p>}
        </Card>
      </aside>
    </div>
  );
}
