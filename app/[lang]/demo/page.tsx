import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventCard, VendorCard } from "@/components/cards";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { DEMO_ENABLED } from "@/lib/demo";
import { listEvents, listOrganisers, listVendors } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/demo">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.demo.eyebrow} — ${t.demo.title}`, description: t.demo.lead, path: "/demo", locale, noindex: true });
}

/** The one place sample listings appear: events, professionals, venues and organisers. */
export default async function DemoPage({ params }: PageProps<"/[lang]/demo">) {
  const { locale, t, L } = await resolveLocale(params);
  if (!DEMO_ENABLED) notFound();
  const [events, vendors, organisers] = await Promise.all([
    listEvents({ demo: "only" }),
    listVendors({ demo: "only" }),
    listOrganisers("only"),
  ]);
  return (
    <>
      <PageHero eyebrow={t.demo.eyebrow} title={t.demo.title} lead={t.demo.lead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.demo }]} />} />
      <nav aria-label={t.nav.demo} className="sticky top-[72px] z-20 border-b-2 border-navy bg-apricot">
        <Container className="flex gap-6 overflow-x-auto py-3 text-sm font-semibold uppercase tracking-[0.08em] text-navy">
          <a href="#demo-events" className="shrink-0 hover:underline">{t.demo.events} ({events.length})</a>
          <a href="#demo-pros" className="shrink-0 hover:underline">{t.demo.pros} ({vendors.length})</a>
          <a href="#demo-organisers" className="shrink-0 hover:underline">{t.demo.organisers} ({organisers.length})</a>
        </Container>
      </nav>

      <section id="demo-events" aria-labelledby="demo-events-h" className="scroll-mt-32 py-16 sm:py-24">
        <Container>
          <h2 id="demo-events-h" className="display caps text-[1.8rem] leading-none sm:text-[3rem]">{t.demo.events}</h2>
          <p className="mt-3 max-w-2xl text-ink-2">{t.demo.eventsLead}</p>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => <li key={e.slug}><EventCard event={e} locale={locale} t={t} /></li>)}
          </ul>
        </Container>
      </section>

      <section id="demo-pros" aria-labelledby="demo-pros-h" className="confetti scroll-mt-32 bg-navy py-16 text-white sm:py-24">
        <Container>
          <h2 id="demo-pros-h" className="display caps text-[1.8rem] leading-none sm:text-[3rem]">{t.demo.pros}</h2>
          <p className="mt-3 max-w-2xl text-white/80">{t.demo.prosLead}</p>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {vendors.map((v) => <li key={v.slug}><VendorCard vendor={v} locale={locale} t={t} /></li>)}
          </ul>
        </Container>
      </section>

      <section id="demo-organisers" aria-labelledby="demo-org-h" className="scroll-mt-32 py-16 sm:py-24">
        <Container>
          <h2 id="demo-org-h" className="display caps text-[1.8rem] leading-none sm:text-[3rem]">{t.demo.organisers}</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {organisers.map((o) => (
              <li key={o.slug}>
                <Link href={L(`/organisers/${o.slug}`)} className="block border-2 border-navy p-5 transition-colors hover:bg-apricot">
                  <span className="display caps block text-lg leading-tight">{o.name}</span>
                  <span className="mt-1 block text-sm text-ink-2">{t.common.sample}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
