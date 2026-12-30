import type { Metadata } from "next";
import { BadgeCheck, Eye, Lock, Megaphone, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { site } from "@/config/site";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/trust">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: t.footer.trust, description: `${t.trust.verifiedBody} ${t.trust.genuineBody}`.slice(0, 158), path: "/trust", locale });
}

export default async function TrustPage({ params }: PageProps<"/[lang]/trust">) {
  const { t, L } = await resolveLocale(params);
  const badges = [
    { name: "Identity checked", body: "The business owner's identity has been confirmed against an official document." },
    { name: "Business registered", body: "Registration with the relevant national business registry has been confirmed." },
    { name: "Portfolio reviewed", body: "Our team reviewed real work samples for consistency and authenticity." },
    { name: "Track record", body: "Completed a minimum number of bookings on Aisle & Arena without unresolved disputes." },
  ];
  const principles = [
    { icon: BadgeCheck, title: t.trust.verifiedTitle, body: t.trust.verifiedBody },
    { icon: ShieldCheck, title: t.trust.protectedTitle, body: t.trust.protectedBody },
    { icon: Star, title: t.trust.genuineTitle, body: t.trust.genuineBody },
    { icon: Megaphone, title: "Sponsored means sponsored", body: "Paid placements are always labelled “Sponsored” and never disguised as organic ranking." },
    { icon: Eye, title: "All-in prices", body: "Ticket prices include booking fees the first time you see them, with a full breakdown before you pay." },
    { icon: Lock, title: "Your data, minimised", body: "We collect only what an event needs, explain why, and never put personal data inside ticket QR codes." },
  ];
  const deep = [
    { title: "How your money is protected", points: [
      "Every payment goes through licensed payment providers (Paystack and M-Pesa). We never see or store your full card number.",
      "Professionals are paid only after the service, and organisers 3 days after the event, so there is time to put things right.",
      "The quotation, payment schedule and cancellation policy you accept are saved with your booking and can't be changed afterwards.",
      "If an event is cancelled, every ticket holder is refunded automatically, booking fee included.",
      "Payments made outside the site aren't covered, so always pay through Aisle & Arena.",
    ] },
    { title: "Tickets that can't be faked", points: [
      "Every ticket has its own QR code carrying a digital signature that only we can create. Copied, edited or made-up codes are refused at the gate.",
      "Each ticket admits one person once. If two gates scan the same code at the same moment, only one is accepted.",
      "When a ticket is transferred it gets a new code, and the old one stops working straight away.",
      "Organisers can brand their codes with their colours and logo; the signature check works exactly the same.",
      "Gate scanners keep working without signal and settle any conflicts when they reconnect.",
    ] },
    { title: "How we check businesses and events", points: [
      "Events are reviewed by our team before tickets go on sale, usually within one working day.",
      "Businesses submit registration and identity documents, which we check by hand. Only verified businesses can receive payouts.",
      "Badges appear only after the check behind them passes, and we remove listings that mislead.",
      "New or changed payout details are held for 48 hours and large payouts need a second approval, to stop account takeovers.",
    ] },
    { title: "Staying safe", points: [
      "We'll never ask for your sign-in code, M-Pesa PIN or card details by phone, text or social media.",
      "Only pay on aislearena.co.ke or on the secure payment page it opens.",
      "Keep your QR code to yourself: whoever scans it first gets in.",
      "Buy and transfer tickets only through the site. Tickets resold elsewhere may be cancelled.",
    ] },
  ];
  return (
    <>
      <PageHero title={t.footer.trust} lead={t.trust.verifiedBody} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.footer.trust }]} />} />
      <Container className="grid gap-6 py-14 sm:grid-cols-2 lg:grid-cols-3">
        {principles.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-[var(--radius-lg)] border border-sand bg-white p-7"><Icon className="h-7 w-7 text-gold-text" strokeWidth={1.5} aria-hidden /><h2 className="mt-4 text-lg font-semibold">{title}</h2><p className="mt-2 text-ink-2">{body}</p></div>
        ))}
      </Container>
      <Container className="pb-20" lang="en">
        <h2 className="display text-3xl">What each badge means</h2>
        <p className="mt-2 max-w-2xl text-ink-2">A badge appears only after the check behind it has passed. Every badge on a profile links here.</p>
        <dl className="mt-8 divide-y divide-sand border-y border-sand">
          {badges.map((b) => <div key={b.name} id={b.name.toLowerCase().replace(/\s+/g, "-")} className="grid gap-1 py-5 sm:grid-cols-[240px_1fr]"><dt className="font-semibold">{b.name}</dt><dd className="text-ink-2">{b.body}</dd></div>)}
        </dl>
      </Container>
      <Container className="grid gap-10 pb-20 lg:grid-cols-2" lang="en">
        {deep.map((d) => (
          <section key={d.title} className="rounded-[var(--radius-lg)] bg-mist p-7">
            <h2 className="display text-2xl text-navy">{d.title}</h2>
            <ul className="mt-4 list-disc space-y-2 ps-5 text-ink-2">{d.points.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        ))}
      </Container>
      <Container className="pb-24" lang="en">
        <div className="rounded-[var(--radius-lg)] bg-navy p-8 text-white">
          <h2 className="display text-2xl">Report a problem</h2>
          <p className="mt-3 max-w-2xl text-white/85">Seen a fake listing, a suspicious event, a resold ticket or someone asking you to pay outside the site? Email <a href={`mailto:${site.supportEmail}`} className="font-bold text-apricot underline underline-offset-4">{site.supportEmail}</a> with a link and what happened. We review every report and act within 2 working days, and sooner when someone&rsquo;s safety is at risk.</p>
          <p className="mt-4 text-sm text-white/70">See also our <Link href={L("/legal/terms")} className="underline">Terms of use</Link>, <Link href={L("/legal/refunds")} className="underline">Refund policy</Link> and <Link href={L("/legal/privacy")} className="underline">Privacy notice</Link>.</p>
        </div>
      </Container>
    </>
  );
}
