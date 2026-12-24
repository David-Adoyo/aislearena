import type { Metadata } from "next";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { Breadcrumbs, ButtonLink, Container, PageHero, Section } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/how-it-works">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: t.home.howTitle, description: `${t.how.p1b} ${t.how.o2b}`.slice(0, 158), path: "/how-it-works", locale });
}

export default async function HowPage({ params }: PageProps<"/[lang]/how-it-works">) {
  const { t, L } = await resolveLocale(params);
  const rows = [
    { key: "planners", title: t.how.planners, motif: "ring" as const, tone: "terracotta" as const, cta: { href: L("/plan"), label: t.home.ctaPlan }, steps: [[t.how.p1t, t.how.p1b], [t.how.p2t, t.how.p2b], [t.how.p3t, t.how.p3b]] },
    { key: "vendors", title: t.how.vendors, motif: "lens" as const, tone: "olive" as const, cta: { href: L("/become-a-vendor"), label: t.home.joinVendor }, steps: [[t.how.v1t, t.how.v1b], [t.how.v2t, t.how.v2b], [t.how.v3t, t.how.v3b]] },
    { key: "organisers", title: t.how.organisers, motif: "note" as const, tone: "charcoal" as const, cta: { href: L("/sell-tickets"), label: t.home.joinOrganiser }, steps: [[t.how.o1t, t.how.o1b], [t.how.o2t, t.how.o2b], [t.how.o3t, t.how.o3b]] },
  ];
  return (
    <>
      <PageHero eyebrow={t.home.eyebrow} title={t.home.howTitle} lead={t.home.subtitle} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.home.howTitle }]} />} />
      {rows.map((r, i) => (
        <Section key={r.key} tone={i % 2 ? "champagne" : "ivory"} labelledBy={r.key}>
          <Container className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <Plate photo={slotPhoto(`how.${r.key}`)?.src} sizes="(min-width: 1024px) 40vw, 100vw" motif={r.motif} tone={r.tone} seed={r.key} className="aspect-[4/3] rounded-[var(--radius-xl)]" />
            <div>
              <h2 id={r.key} className="display text-4xl">{r.title}</h2>
              <ol className="mt-8 space-y-7">
                {r.steps.map(([title, body], n) => (
                  <li key={title} className="grid grid-cols-[3rem_1fr] gap-2">
                    <span className="display text-3xl text-gold-text">{n + 1}</span>
                    <div><h3 className="text-lg font-semibold">{title}</h3><p className="mt-1 text-ink-2">{body}</p></div>
                  </li>
                ))}
              </ol>
              <ButtonLink href={r.cta.href} className="mt-8">{r.cta.label}</ButtonLink>
            </div>
          </Container>
        </Section>
      ))}
    </>
  );
}
