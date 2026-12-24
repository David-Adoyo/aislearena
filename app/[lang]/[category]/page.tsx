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
  // One intro plus one plain line on what you can do here; the group text often restates the intro.
  const description = locale === "sw"
    ? `${g.description.sw} Linganisha ${c.name.sw.toLowerCase()} Nairobi, Mombasa na kote Kenya, omba nukuu na ulipe amana kwa M-Pesa.`
    : `${c.intro} Compare ${c.name.en.toLowerCase()} across Kenya, request itemised quotes and pay deposits by M-Pesa.`;
  return pageMetadata({
    title: locale === "sw" ? `${c.name.sw} Kenya — Linganisha Nukuu` : `${c.name.en} in Kenya — Compare Quotes`,
    description: description.length > 160 ? `${description.slice(0, 157).replace(/\s+\S*$/, "")}…` : description,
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
