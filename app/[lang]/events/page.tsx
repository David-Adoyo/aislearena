import type { Metadata } from "next";
import { EventsListing } from "@/components/events-listing";
import { Breadcrumbs, PageHero } from "@/components/ui";
import { listEvents } from "@/lib/data";
import { faqLd, itemListLd, pageMetadata } from "@/lib/seo";
import { eventsSeo } from "@/content/events-seo";
import { eventPath } from "@/lib/urls";
import { JsonLd } from "@/components/json-ld";
import { Container } from "@/components/ui";
import { resolveLocale } from "@/lib/page";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/events">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const x = eventsSeo[locale === "sw" ? "sw" : "en"];
  return pageMetadata({ title: x.title, description: x.description, path: "/events", locale });
}

export default async function EventsPage({ params }: PageProps<"/[lang]/events">) {
  const { locale, t, L } = await resolveLocale(params);
  const x = eventsSeo[locale === "sw" ? "sw" : "en"];
  const events = await listEvents();
  const real = events.filter((e) => !e.isDemo);
  return (
    <>
      <JsonLd data={[faqLd(x.faqs.map(([q, a]) => ({ q: q!, a: a! }))), ...(real.length ? [itemListLd(x.h1, real.map((e) => ({ name: e.title, path: L(eventPath(e)) })))] : [])]} />
      <PageHero eyebrow="Arena" title={x.h1} lead={x.lead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.events }]} />} />
      <EventsListing events={events} locale={locale} t={t} />
      <section aria-labelledby="events-faq" className="cv-auto bg-mist py-20 sm:py-24">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4 text-lg leading-relaxed text-ink-2">{x.intro.map((p) => <p key={p}>{p}</p>)}</div>
          <div>
            <h2 id="events-faq" className="display caps text-[1.7rem] leading-none sm:text-[2.6rem]">{x.faqTitle}</h2>
            <div className="mt-6 border-t-2 border-navy">
              {x.faqs.map(([q, a]) => (
                <details key={q} className="group border-b border-navy/20 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{q}<span className="text-xl transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
                  <p className="mt-3 leading-relaxed text-ink-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
