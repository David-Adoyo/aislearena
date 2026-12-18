import type { Metadata } from "next";
import { guides } from "@/content/guides";
import { TileLink } from "@/components/cards";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/guides">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.home.guidesTitle} — event planning guides`, description: t.home.guidesLead, path: "/guides", locale, translated: false });
}

export default async function GuidesPage({ params }: PageProps<"/[lang]/guides">) {
  const { t, L } = await resolveLocale(params);
  return (
    <>
      <PageHero title={t.home.guidesTitle} lead={t.home.guidesLead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.guides }]} />} />
      <Container className="grid gap-6 py-14 sm:grid-cols-2 lg:grid-cols-3" lang="en">
        {guides.map((g) => (
          <TileLink key={g.slug} href={`/guides/${g.slug}`} title={g.title} sub={g.description}>
            <Plate photo={slotPhoto(`guide.${g.slug}`)?.src} sizes="(min-width: 1024px) 33vw, 100vw" motif={g.motif} tone={g.tone} seed={g.slug} className="aspect-[4/3] rounded-[var(--radius-lg)]" />
          </TileLink>
        ))}
      </Container>
    </>
  );
}
