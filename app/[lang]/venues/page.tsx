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
  const venues = listVendors({ venuesOnly: true });
  return (
    <>
      <PageHero title={t.home.venuesTitle} lead={t.home.venuesLead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.venues }]} />}>
        <div className="mt-6 flex flex-wrap gap-2">
          {categoriesInGroup("venues").map((c) => <Link key={c.slug} href={L(`/${c.slug}`)} className="rounded-full border border-sand px-4 py-2 text-sm font-semibold hover:border-charcoal">{c.name[locale]}</Link>)}
        </div>
      </PageHero>
      <Container className="py-12">
        {venues.length ? (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{venues.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}</div>
        ) : (
          <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/become-a-vendor")}>{t.home.joinVendor}</ButtonLink>} />
        )}
        <div className="mt-16 border-t border-sand pt-10">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-3">{t.nav.locations}</h2>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {cities.map((c) => <li key={c.slug}><Link href={L(`/venues/${c.slug}`)} className="text-ink-2 hover:text-charcoal hover:underline underline-offset-4">{c.name}</Link></li>)}
          </ul>
        </div>
      </Container>
    </>
  );
}
