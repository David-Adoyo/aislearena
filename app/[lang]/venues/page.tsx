import type { Metadata } from "next";
import Link from "next/link";
import { categoriesInGroup } from "@/config/categories";
import { cities } from "@/config/markets";
import { VendorCard } from "@/components/cards";
import { Breadcrumbs, ButtonLink, Container, EmptyState, PageHero } from "@/components/ui";
import { listVendors } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/venues">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.home.venuesTitle} — wedding, party & conference venues`, description: t.home.venuesLead, path: "/venues", locale });
}

export default async function VenuesPage({ params }: PageProps<"/[lang]/venues">) {
  const { locale, t, L } = await resolveLocale(params);
  const venues = (await listVendors({ venuesOnly: true }));
  return (
    <>
      <PageHero title={t.home.venuesTitle} lead={t.home.venuesLead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.venues }]} />}>
        <div className="mt-6 flex flex-wrap gap-2">
          {categoriesInGroup("venues").map((c) => <Link key={c.slug} href={L(`/${c.slug}`)} className="rounded-full border border-sand px-4 py-2 text-sm font-semibold hover:border-charcoal">{c.name[locale]}</Link>)}
        </div>
      </PageHero>
      <Container className="py-12">
        {venues.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{venues.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}</div>
        ) : (
          <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/become-a-vendor")}>{t.home.joinVendor}</ButtonLink>} />
        )}
        <section className="mt-16 grid gap-8 lg:grid-cols-[1fr_1fr]" lang="en" aria-labelledby="venue-checklist">
          <div>
            <h2 id="venue-checklist" className="display text-3xl text-navy">What to compare before you book a venue</h2>
            <p className="mt-3 text-ink-2">Ask every venue the same questions and get the answers in the quotation, so you can compare like for like.</p>
            <Link href={L("/guides/how-to-choose-a-wedding-venue-in-nairobi")} className="mt-4 inline-block font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4">Read the full venue guide</Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              ["Capacity", "Seated and standing numbers, and where guests go if it rains."],
              ["Catering rules", "In-house only, approved caterers, or bring your own, and any corkage."],
              ["Exclusivity", "Whether another event shares the grounds or the parking."],
              ["Times and curfew", "Access for set-up, the latest time for music, and overtime charges."],
              ["What's included", "Tables, chairs, tents, power, generator back-up, toilets and security."],
              ["Payment and cancellation", "Deposit, balance dates and refund terms, saved with your booking."],
            ].map(([h, b]) => <li key={h} className="rounded-[var(--radius-md)] bg-mist p-4"><p className="font-bold text-navy">{h}</p><p className="mt-1 text-sm text-ink-2">{b}</p></li>)}
          </ul>
        </section>
        <div className="mt-16 border-t border-sand pt-10">
          <h2 className="text-sm font-semibold text-ink-3">{t.nav.locations}</h2>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {cities.map((c) => <li key={c.slug}><Link href={L(`/venues/${c.slug}`)} className="text-ink-2 hover:text-charcoal hover:underline underline-offset-4">{c.name}</Link></li>)}
          </ul>
        </div>
      </Container>
    </>
  );
}
