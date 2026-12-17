import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { commercial } from "@/config/site";
import { Checkout } from "@/components/checkout";
import { intlLocale } from "@/components/cards";
import { Breadcrumbs, Container } from "@/components/ui";
import { availability, eventCity, getEvent, isPast } from "@/lib/data";
import { ticketPrice } from "@/lib/fees";
import { resolveLocale } from "@/lib/page";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function CheckoutPage({ params, searchParams }: PageProps<"/[lang]/checkout/[slug]">) {
  const { locale, t, L } = await resolveLocale(params);
  const e = getEvent((await params).slug);
  if (!e) notFound();
  const eventHref = L(`/event/${e.slug}`);
  if (isPast(e) || e.status === "cancelled") redirect(eventHref);
  const raw = (await searchParams).sel;
  const sel = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  // Re-validate the selection server-side against inventory and per-order limits.
  const lines = sel.split(",").flatMap((pair) => {
    const [id, q] = pair.split(":");
    const tt = e.ticketTypes.find((x) => x.id === id);
    const qty = Math.floor(Number(q));
    if (!tt || !Number.isFinite(qty) || qty < 1 || availability(tt) === "sold_out") return [];
    const b = ticketPrice({ amount: tt.price, currency: e.currency }, e.feeModel);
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
