import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lightbulb } from "lucide-react";
import { getCategory } from "@/config/categories";
import { getGuide, guides, type Block } from "@/content/guides";
import { locales } from "@/i18n/config";
import { JsonLd } from "@/components/json-ld";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { Breadcrumbs, ButtonLink, Container } from "@/components/ui";
import { formatLongDate } from "@/lib/dates";
import { articleLd, breadcrumbLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => guides.map((g) => ({ lang, slug: g.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/guides/[slug]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const g = getGuide((await params).slug);
  if (!g) return {};
  // Guides are English-only: other language URLs canonicalise to the English article.
  return { ...pageMetadata({ title: g.title, description: g.description, path: `/guides/${g.slug}`, locale, translated: false, type: "article" }), other: { "article:published_time": g.published, "article:modified_time": g.updated } };
}

function render(b: Block, i: number) {
  switch (b.type) {
    case "h2": return <h2 key={i}>{b.text}</h2>;
    case "h3": return <h3 key={i}>{b.text}</h3>;
    case "ul": return <ul key={i}>{b.items.map((x) => <li key={x}>{x}</li>)}</ul>;
    case "ol": return <ol key={i}>{b.items.map((x) => <li key={x}>{x}</li>)}</ol>;
    case "tip": return <aside key={i} className="not-prose my-8 flex gap-3 rounded-[var(--radius-lg)] bg-champagne p-5 text-[0.98rem] text-charcoal"><Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-gold-text" aria-hidden /><p className="!m-0">{b.text}</p></aside>;
    default: return <p key={i}>{b.text}</p>;
  }
}

export default async function GuidePage({ params }: PageProps<"/[lang]/guides/[slug]">) {
  const { t, L } = await resolveLocale(params);
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const path = `/guides/${g.slug}`;
  return (
    <article lang="en">
      <JsonLd data={[articleLd({ title: g.title, description: g.description, path, published: g.published, updated: g.updated, author: "Aisle & Arena Editorial" }), breadcrumbLd([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: g.title, path }])]} />
      <Container className="pt-8">
        <Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.guides, href: L("/guides") }, { name: g.title }]} />
        <header className="mx-auto mt-10 max-w-3xl text-center">
          <p className="eyebrow">{g.kicker}</p>
          <h1 className="display mt-4 text-[2.4rem] leading-[1.05] sm:text-[3.6rem]">{g.title}</h1>
          <p className="mt-5 text-lg text-ink-2">{g.description}</p>
          <p className="mt-4 text-sm text-ink-3">Aisle &amp; Arena Editorial · Updated <time dateTime={g.updated}>{formatLongDate(g.updated)}</time> · {g.readMinutes} min read</p>
        </header>
        <Plate photo={slotPhoto(`guide.${g.slug}`)?.src} sizes="(min-width: 1024px) 1024px, 100vw" priority motif={g.motif} tone={g.tone} seed={g.slug} className="mx-auto mt-10 aspect-[21/9] max-w-5xl rounded-[var(--radius-xl)]" />
      </Container>
      <Container className="py-14">
        <div className="prose-editorial mx-auto">{g.body.map(render)}</div>
        <div className="mx-auto mt-14 max-w-[68ch] rounded-[var(--radius-xl)] bg-charcoal p-8 text-ivory on-dark">
          <p className="display text-2xl">{t.plan.title}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {g.related.map((s) => <Link key={s} href={L(`/${s}`)} className="rounded-full border border-ivory/25 px-4 py-2 text-sm hover:bg-ivory hover:text-charcoal">{getCategory(s)?.name.en}</Link>)}
          </div>
          <ButtonLink href={L("/plan")} variant="gold" className="mt-6">{t.home.ctaPlan}</ButtonLink>
        </div>
      </Container>
    </article>
  );
}
