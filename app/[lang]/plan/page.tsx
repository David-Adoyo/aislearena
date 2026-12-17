import type { Metadata } from "next";
import { Suspense } from "react";
import { getCategory } from "@/config/categories";
import { cities, countries } from "@/config/markets";
import { occasions } from "@/config/occasions";
import { PlanTool } from "@/components/plan-tool";
import { Breadcrumbs, ButtonLink, Container, PageHero } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/plan">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.plan.title} — free event planner, checklist & budget`, description: t.plan.lead, path: "/plan", locale });
}

export default async function PlanPage({ params }: PageProps<"/[lang]/plan">) {
  const { locale, t, L } = await resolveLocale(params);
  return (
    <>
      <PageHero eyebrow="Aisle" title={t.plan.title} lead={t.plan.lead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.plan }]} />}>
        <ButtonLink href={L("/plan/assistant")} variant="primary" className="mt-6" prefetch={false}>Describe it in one sentence</ButtonLink>
      </PageHero>
      <Container className="py-12">
        <Suspense>
          <PlanTool
            locale={locale}
            discoverHref={L("/discover")}
            occasions={occasions.map((o) => ({
              slug: o.slug, name: o.name[locale], split: o.budgetSplit, checklist: o.checklist,
              suggested: o.suggested.map((s) => ({ slug: s, name: getCategory(s)?.name[locale] ?? s })),
            }))}
            cities={cities.map((c) => ({ slug: c.slug, name: c.name, country: c.country }))}
            countries={countries.map((c) => ({ code: c.code, currency: c.currency, formatLocale: c.formatLocale }))}
            currencies={[...new Set(countries.map((c) => c.currency))].sort()}
            labels={{ ...t.plan, anywhere: t.common.anywhere }}
          />
        </Suspense>
      </Container>
    </>
  );
}
