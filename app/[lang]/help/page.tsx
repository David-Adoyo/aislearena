import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { HELP } from "@/content/help";
import { JsonLd } from "@/components/json-ld";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { faqLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/help">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: t.footer.help, description: "Answers about signing in, tickets, M-Pesa and card payments, refunds, booking professionals, listing your business and selling tickets on Aisle & Arena.", path: "/help", locale, translated: false });
}

export default async function HelpPage({ params }: PageProps<"/[lang]/help">) {
  const { t, L } = await resolveLocale(params);
  return (
    <div lang="en">
      <JsonLd data={faqLd(HELP.flatMap((x) => x.items))} />
      <PageHero title={t.footer.help} lead="Answers for ticket buyers, planners, professionals and organisers." crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.footer.help }]} />} />
      <Container className="grid gap-10 py-14 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav aria-label="Help topics" className="rounded-[var(--radius-lg)] border border-line p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Topics</p>
            <ul className="mt-3 space-y-2 text-sm">{HELP.map((x) => <li key={x.id}><a href={`#${x.id}`} className="text-navy hover:underline">{x.title}</a></li>)}</ul>
            <p className="mt-5 text-xs font-bold uppercase tracking-wide text-ink-3">Policies</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href={L("/legal/refunds")} className="text-navy hover:underline">Refund policy</Link></li>
              <li><Link href={L("/legal/terms")} className="text-navy hover:underline">Terms of use</Link></li>
              <li><Link href={L("/legal/privacy")} className="text-navy hover:underline">Privacy notice</Link></li>
              <li><Link href={L("/trust")} className="text-navy hover:underline">Trust &amp; safety</Link></li>
            </ul>
          </nav>
        </aside>
        <div className="min-w-0 max-w-3xl space-y-12">
          {HELP.map((topic) => (
            <section key={topic.id} id={topic.id} className="scroll-mt-24" aria-labelledby={`${topic.id}-h`}>
              <h2 id={`${topic.id}-h`} className="display text-2xl text-navy">{topic.title}</h2>
              <div className="mt-4 divide-y divide-line border-y border-line">
                {topic.items.map((f) => (
                  <details key={f.q} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-navy">{f.q}<span className="text-2xl leading-none text-gold-text transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
                    <p className="mt-3 leading-relaxed text-ink-2">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <div className="rounded-[var(--radius-lg)] bg-mist p-6">
            <h2 className="display text-xl text-navy">Still need help?</h2>
            <p className="mt-2 text-ink-2">Email <a href={`mailto:${site.supportEmail}`} className="font-semibold text-navy underline underline-offset-4">{site.supportEmail}</a> with your order or booking reference. We reply within 2 working days. For partnerships and press: <a href={`mailto:${site.email}`} className="font-semibold text-navy underline underline-offset-4">{site.email}</a>.</p>
          </div>
        </div>
      </Container>
    </div>
  );
}
