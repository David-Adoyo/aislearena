import type { Metadata } from "next";
import Link from "next/link";
import { citiesInRegion, cityCountry, countries, regions } from "@/config/markets";
import { JsonLd } from "@/components/json-ld";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { itemListLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/locations">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.locations.title} — event professionals & experiences worldwide`, description: t.locations.lead, path: "/locations", locale });
}

export default async function LocationsPage({ params }: PageProps<"/[lang]/locations">) {
  const { t, L } = await resolveLocale(params);
  const all = regions.flatMap((r) => citiesInRegion(r.id));
  return (
    <>
      <JsonLd data={itemListLd(t.locations.title, all.map((c) => ({ name: c.name, path: L(`/locations/${c.slug}`) })))} />
      <PageHero title={t.locations.title} lead={t.locations.lead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.locations.title }]} />} />
      <Container className="space-y-16 py-14">
        {regions.map((r) => (
          <section key={r.id} aria-labelledby={`r-${r.id}`}>
            <h2 id={`r-${r.id}`} className="display border-b border-sand pb-4 text-3xl">{countries.filter((c) => c.region === r.id).map((c) => c.name).join(", ")}</h2>
            <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {citiesInRegion(r.id).map((c) => (
                <li key={c.slug}>
                  <Link href={L(`/locations/${c.slug}`)} className="group block">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="display text-2xl group-hover:text-gold-text">{c.name}</span>
                      <span className="text-xs font-semibold text-ink-3">{cityCountry(c).name} · {cityCountry(c).currency}</span>
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm text-ink-2">{c.blurb}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Container>
    </>
  );
}
