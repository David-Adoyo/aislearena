import type { Metadata } from "next";
import { BadgeCheck, Eye, Lock, Megaphone, ShieldCheck, Star } from "lucide-react";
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
    </>
  );
}
