import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, getCategory, getGroup } from "@/config/categories";
import { locales } from "@/i18n/config";
import { CategoryLanding } from "@/components/category-landing";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => categories.map((c) => ({ lang, category: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const c = getCategory((await params).category);
  if (!c) return {};
  const g = getGroup(c.group);
  return pageMetadata({
    title: `${c.name[locale]} — compare quotes worldwide`,
    description: `${c.intro} ${g.description[locale]}`.slice(0, 158),
    path: `/${c.slug}`,
    locale,
  });
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/[category]">) {
  const { locale, t } = await resolveLocale(params);
  const c = getCategory((await params).category);
  if (!c) notFound();
  return <CategoryLanding category={c} locale={locale} t={t} indexable />;
}
