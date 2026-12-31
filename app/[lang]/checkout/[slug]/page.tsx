import type { Metadata } from "next";
import { eventPath } from "@/lib/urls";
import { notFound, redirect } from "next/navigation";
import { commercial } from "@/config/site";
import { Checkout } from "@/components/checkout";
import { intlLocale } from "@/components/cards";
import { Breadcrumbs, Container } from "@/components/ui";
import { availability, eventCity, getEvent, isPast } from "@/lib/data";
import { ticketPrice } from "@/lib/fees";
import { resolveLocale } from "@/lib/page";
import { dbConfigured } from "@/lib/server/db";
import { eventSeats, getEventBySlug } from "@/lib/server/ticketing";
import { getViewer } from "@/lib/server/session";
import { demoTicketTypeId } from "@/lib/demo-ids";
import { DbCheckout } from "@/components/app/db-checkout";
import { translator } from "@/lib/app-i18n";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function CheckoutPage({ params, searchParams }: PageProps<"/[lang]/checkout/[slug]">) {
  const { locale, t, L } = await resolveLocale(params);
  const slug = (await params).slug;
  const sp = await searchParams;
  if (dbConfigured) {
    const db = await getEventBySlug(slug);
    if (db && db.event.status === "published" && !db.event.sales_paused && db.event.ends_at > new Date()) {
      const sel = String(Array.isArray(sp.sel) ? sp.sel[0] : sp.sel ?? "");
      const lines = sel.split(",").flatMap((pair) => {
        const [tid = "", q] = pair.split(":");
        const id = /^[0-9a-f-]{36}$/.test(tid) ? tid : demoTicketTypeId(slug, tid);
        const type = db.types.find((x) => x.id === id && x.visibility === "public");
        const qty = Math.floor(Number(q));
        return type && qty > 0 ? [{ type, quantity: Math.min(qty, type.max_per_order) }] : [];
      });
      if (lines.length === 0) redirect(L(eventPath(db.event)));
      const v = await getViewer();
      return (
        <Container className="py-10">
          <Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: db.event.title, href: L(eventPath(db.event)) }, { name: t.checkout.title }]} />
          <h1 className="display mb-8 mt-6 text-4xl">{t.checkout.title}</h1>
          <DbCheckout T={translator(locale)} event={db.event} lines={lines} sel={sel} sp={sp} viewer={v ? { name: v.name, email: v.email } : null}
            seats={lines.some((l) => l.type.seated) ? await eventSeats(db.event.id) : []} />
        </Container>
      );
    }
  }
  const e = (await getEvent(slug));
  if (!e) notFound();
  const eventHref = L(eventPath(e));
  if (isPast(e) || e.status === "cancelled") redirect(eventHref);
  const raw = sp.sel;
  const sel = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  // Re-validate the selection server-side against inventory and per-order limits.
  const lines = sel.split(",").flatMap((pair) => {
    const [id, q] = pair.split(":");
    const tt = e.ticketTypes.find((x) => x.id === id);
    const qty = Math.floor(Number(q));
    if (!tt || !Number.isFinite(qty) || qty < 1 || availability(tt) === "sold_out") return [];
    const b = ticketPrice({ amount: tt.price, currency: e.currency }, e.feeModel, e.feePct);
    return [{ id: tt.id, name: tt.name, qty: Math.min(qty, tt.maxPerOrder, tt.capacity - tt.sold), face: b.face, fee: b.fee, allIn: b.allIn }];
  });
  if (lines.length === 0) redirect(eventHref);
  const { country } = eventCity(e);
  return (
    <Container className="py-10">
      <Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: e.title, href: eventHref }, { name: t.checkout.title }]} />
      <h1 className="display mb-8 mt-6 text-4xl">{t.checkout.title}</h1>
      <Checkout
        eventTitle={e.title}
        eventHref={eventHref}
        lines={lines}
        currency={e.currency}
        intlLocale={intlLocale(locale, country.code)}
        holdMinutes={commercial.checkoutHoldMinutes}
        payments={country.payments}
        dialCode={country.dialCode}
        labels={{ ...t.checkout, subtotal: t.event.subtotal, fees: t.event.fees, total: t.event.total, free: t.common.free }}
      />
    </Container>
  );
}
