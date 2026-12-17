import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { commercial } from "@/config/site";
import { categoriesInGroup } from "@/config/categories";
import { cityCountry, getCity } from "@/config/markets";
import { fill } from "@/i18n";
import { VendorCard } from "@/components/cards";
import { Breadcrumbs, ButtonLink, Container, EmptyState, PageHero } from "@/components/ui";
import { listVendors } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/[lang]/venues/[location]">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  const city = getCity((await params).location);
  if (!city) return {};
  const live = (await listVendors({ venuesOnly: true, city: city.slug })).filter((v) => !v.isDemo).length;
  return pageMetadata({
    title: `${fill(t.locations.venuesIn, { city: city.name })}, ${cityCountry(city).name}`,
    description: `${city.blurb} Compare venues by capacity, catering rules and exclusivity.`.slice(0, 158),
    path: `/venues/${city.slug}`,
    locale,
    noindex: live < commercial.minListingsForIndex,
  });
}

export default async function VenuesCityPage({ params }: PageProps<"/[lang]/venues/[location]">) {
  const { locale, t, L } = await resolveLocale(params);
  const city = getCity((await params).location);
  if (!city) notFound();
  const venues = (await listVendors({ venuesOnly: true, city: city.slug }));
  const title = fill(t.locations.venuesIn, { city: city.name });
  return (
    <>
      <PageHero title={title} lead={city.blurb} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.venues, href: L("/venues") }, { name: city.name }]} />}>
        <div className="mt-6 flex flex-wrap gap-2">
          {categoriesInGroup("venues").map((c) => <Link key={c.slug} href={L(`/${c.slug}/${city.slug}`)} className="rounded-full border border-sand px-4 py-2 text-sm font-semibold hover:border-charcoal">{c.name[locale]}</Link>)}
        </div>
      </PageHero>
      <Container className="py-12">
        {venues.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{venues.map((v) => <VendorCard key={v.slug} vendor={v} locale={locale} t={t} />)}</div>
        ) : (
          <EmptyState title={t.home.launchingTitle} body={t.home.launchingBody} action={<ButtonLink href={L("/become-a-vendor")}>{t.home.joinVendor}</ButtonLink>} />
        )}
      </Container>
    </>
  );
}
