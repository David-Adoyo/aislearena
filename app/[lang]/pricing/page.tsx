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
      items: ["Choose who pays the fee: buyer, organiser, or fee-inclusive pricing", "Unlimited ticket types, promo codes and gates", "Secure QR tickets and multi-gate scanning on any phone", "Live sales and attendance dashboards"] },
    { name: "For planners", price: "Free", unit: "always", cta: { href: L("/plan"), label: t.home.ctaPlan },
      items: ["Checklist and budget planner", "Request and compare quotations", "Shared planning with your partner or family", "Clear payment schedules for every booking"] },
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
      <Container className="pb-20 text-sm text-ink-3" lang="en">
        <p>Payment provider charges and applicable taxes are shown on every statement. Platform revenue is the fee only — never the value of your bookings or ticket sales. Launch pricing is subject to confirmation per market.</p>
      </Container>
    </>
  );
}
