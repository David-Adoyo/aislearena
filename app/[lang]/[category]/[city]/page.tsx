import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { commercial } from "@/config/site";
import { getCategory } from "@/config/categories";
import { cityCountry, getCity } from "@/config/markets";
import { CategoryLanding } from "@/components/category-landing";
import { liveListingCount } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

// Rendered on demand and cached; thousands of category × city combinations exist.
export const revalidate = 3600;

/** Thin-page rule (masterplan E5): indexable only with enough live, non-demo listings. */
async function indexable(category: string, city: string) {
  return (await liveListingCount(category, city)) >= commercial.minListingsForIndex;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]/[city]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const p = await params;
  const c = getCategory(p.category);
  const city = getCity(p.city);
  if (!c || !city) return {};
  return pageMetadata({
    title: `${c.name[locale]} in ${city.name}, ${cityCountry(city).name}`,
    description: `${c.intro} ${city.blurb}`.slice(0, 158),
    path: `/${c.slug}/${city.slug}`,
    locale,
    noindex: !(await indexable(c.slug, city.slug)),
  });
}

export default async function CategoryCityPage({ params }: PageProps<"/[lang]/[category]/[city]">) {
  const { locale, t } = await resolveLocale(params);
  const p = await params;
  const c = getCategory(p.category);
  const city = getCity(p.city);
  if (!c || !city) notFound();
  return <CategoryLanding category={c} city={city} locale={locale} t={t} indexable={await indexable(c.slug, city.slug)} />;
}
