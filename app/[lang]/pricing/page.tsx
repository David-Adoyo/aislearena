import type { Metadata } from "next";
import { Check } from "lucide-react";
import { commercial } from "@/config/site";
import { Breadcrumbs, ButtonLink, Container, PageHero } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/pricing">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.footer.pricing} — simple fees for professionals and organisers`, description: "Free to list. A commission only when you're booked, and a transparent per-ticket fee for organisers — no set-up costs.", path: "/pricing", locale });
}

export default async function PricingPage({ params }: PageProps<"/[lang]/pricing">) {
  const { t, L } = await resolveLocale(params);
  const plans = [
    { name: "For professionals", price: `${commercial.serviceCommissionPct}%`, unit: "commission on completed bookings", cta: { href: L("/become-a-vendor"), label: t.home.joinVendor },
      items: ["Free storefront with packages and portfolio", "Unlimited enquiries and structured quotations", "Deposits and milestone payments tracked for you", `Founding professionals: ${commercial.foundingVendorCommissionPct}% for the first ${commercial.foundingPeriodMonths} months`] },
    { name: "For organisers", price: `${commercial.ticketFeePct}%`, unit: "per paid ticket · free events are free", cta: { href: L("/sell-tickets"), label: t.home.joinOrganiser }, featured: true,
      items: [`Founding organisers: ${commercial.foundingTicketFeePct}% for your first ${commercial.foundingPeriodMonths} months`, "Choose who pays the fee: buyer, organiser, or fee-inclusive pricing", "Unlimited ticket types, promo codes and gates", "Secure QR tickets and multi-gate scanning on any phone", "Live sales and attendance dashboards"] },
    { name: "For planners", price: "Free", unit: "always", cta: { href: L("/plan"), label: t.home.ctaPlan },
      items: ["Checklist and budget planner", "Request and compare quotations", "Shared planning with your partner or family", "Clear payment schedules for every booking"] },
  ];
  const k = (n: number) => `KSh ${n.toLocaleString("en-KE")}`;
  const fee = (n: number, pct: number) => Math.round((n * pct) / 100);
  const T = 1500, B = 100000;
  const examples = [
    { title: `A ${k(T)} ticket, fee passed to the buyer`, rows: [["Buyer pays", k(T + fee(T, commercial.ticketFeePct))], [`Fee (${commercial.ticketFeePct}%)`, k(fee(T, commercial.ticketFeePct))], ["Organiser receives", k(T)]] },
    { title: `A ${k(T)} ticket, fee absorbed by the organiser`, rows: [["Buyer pays", k(T)], [`Fee (${commercial.ticketFeePct}%)`, k(fee(T, commercial.ticketFeePct))], ["Organiser receives", k(T - fee(T, commercial.ticketFeePct))]] },
    { title: `A ${k(B)} booking`, rows: [["Client pays", k(B)], [`Commission (${commercial.serviceCommissionPct}%)`, k(fee(B, commercial.serviceCommissionPct))], ["Professional receives", k(B - fee(B, commercial.serviceCommissionPct))], [`Founding rate (${commercial.foundingVendorCommissionPct}%)`, k(B - fee(B, commercial.foundingVendorCommissionPct))]] },
  ];
  const faq = [
    { q: "When is commission charged?", a: "Only on bookings that are completed through Aisle & Arena. Enquiries, quotations and bookings cancelled before any payment cost nothing." },
    { q: "When do I get paid?", a: "Professionals receive their share 3 days after a booking is completed. Organisers receive ticket revenue, less fees and refunds, 3 days after the event ends. Payouts go to an M-Pesa or bank account once your business is verified." },
    { q: "Who pays the ticket fee?", a: "You choose for each event: add it on top for the buyer, absorb it yourself, or set an all-inclusive price. Buyers always see the full price, fee included, before they pay." },
    { q: "What is the founding rate?", a: `Professionals who join during our launch pay ${commercial.foundingVendorCommissionPct}% instead of ${commercial.serviceCommissionPct}% on bookings for their first ${commercial.foundingPeriodMonths} months. Organisers who join during the launch pay ${commercial.foundingTicketFeePct}% instead of ${commercial.ticketFeePct}% per paid ticket for the same period. The rate applies automatically from the day your business account is created.` },
    { q: "Will prices change?", a: "If we ever increase fees, we tell businesses at least 30 days in advance. Bookings and tickets keep the fee that applied when they were paid." },
  ];
  return (
    <>
      <PageHero title={t.footer.pricing} lead="Free to join. You pay only when you earn — no set-up fees and no monthly minimums." crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.footer.pricing }]} />} />
      <Container className="grid gap-6 py-14 lg:grid-cols-3" lang="en">
        {plans.map((p) => (
          <div key={p.name} className={p.featured ? "on-dark flex flex-col rounded-[var(--radius-xl)] bg-charcoal p-8 text-ivory" : "flex flex-col rounded-[var(--radius-xl)] border border-sand bg-white p-8"}>
            <h2 className="font-semibold">{p.name}</h2>
            <p className="display mt-6 text-6xl">{p.price}</p>
            <p className={p.featured ? "mt-2 text-sand" : "mt-2 text-ink-3"}>{p.unit}</p>
            <ul className="mt-8 flex-1 space-y-3">{p.items.map((i) => <li key={i} className="flex gap-3"><Check className={p.featured ? "mt-0.5 h-4 w-4 shrink-0 text-gold" : "mt-0.5 h-4 w-4 shrink-0 text-olive"} aria-hidden />{i}</li>)}</ul>
            <ButtonLink href={p.cta.href} variant={p.featured ? "gold" : "primary"} className="mt-8">{p.cta.label}</ButtonLink>
          </div>
        ))}
      </Container>
      <Container className="pb-14" lang="en">
        <h2 className="display text-3xl text-navy">What it looks like in shillings</h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {examples.map((x) => (
            <div key={x.title} className="rounded-[var(--radius-lg)] bg-mist p-6">
              <h3 className="font-bold text-navy">{x.title}</h3>
              <dl className="mt-4 space-y-2 text-sm">{x.rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-ink-2">{k}</dt><dd className="font-semibold tabular-nums text-navy">{v}</dd></div>)}</dl>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-3">Card and M-Pesa processing costs are paid by Aisle &amp; Arena out of the fee, not deducted from your share. Where VAT applies to our fee, it is shown on your statement.</p>
      </Container>
      <Container className="pb-14" lang="en">
        <h2 className="display text-3xl text-navy">Optional Pro plans</h2>
        <p className="mt-2 max-w-2xl text-ink-2">Everything above works on the free plan. Pro is for growing teams, paid monthly in advance with nothing renewing automatically. Fees and commission stay the same on every plan.</p>
        <div className="mt-6 overflow-x-auto rounded-[var(--radius-lg)] border border-line" tabIndex={0} role="region" aria-label="Plan comparison">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-mist text-navy"><tr><th scope="col" className="px-4 py-3">Plan</th><th scope="col" className="px-4 py-3">Price</th><th scope="col" className="px-4 py-3">What you get</th></tr></thead>
            <tbody className="divide-y divide-line">
              <tr><th scope="row" className="px-4 py-3 font-semibold text-navy">Professionals · Free</th><td className="px-4 py-3">KSh 0</td><td className="px-4 py-3 text-ink-2">2 listings, 12 portfolio photos, 1 team seat, basic insights</td></tr>
              <tr><th scope="row" className="px-4 py-3 font-semibold text-navy">Professionals · Pro</th><td className="px-4 py-3">KSh 2,500 / month</td><td className="px-4 py-3 text-ink-2">15 listings, 100 portfolio photos, 5 team seats, advanced insights</td></tr>
              <tr><th scope="row" className="px-4 py-3 font-semibold text-navy">Organisers · Free</th><td className="px-4 py-3">KSh 0</td><td className="px-4 py-3 text-ink-2">3 live events at a time, 2 team seats, basic insights</td></tr>
              <tr><th scope="row" className="px-4 py-3 font-semibold text-navy">Organisers · Pro</th><td className="px-4 py-3">KSh 3,500 / month</td><td className="px-4 py-3 text-ink-2">50 live events, 10 team seats, advanced insights, 20% off sponsored placements</td></tr>
            </tbody>
          </table>
        </div>
      </Container>
      <Container className="pb-20" lang="en">
        <h2 className="display text-3xl text-navy">Questions about fees</h2>
        <div className="mt-6 max-w-3xl divide-y divide-line border-y border-line">
          {faq.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-navy">{f.q}<span className="text-2xl leading-none text-gold-text transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
              <p className="mt-3 text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </>
  );
}
