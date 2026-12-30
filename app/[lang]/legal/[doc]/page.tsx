import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { LEGAL_DOCS } from "@/content/legal";
import { locales } from "@/i18n/config";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

/** Terms, privacy, cookies and refunds (content/legal.ts). Published in English. */

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => Object.keys(LEGAL_DOCS).map((doc) => ({ lang, doc })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/legal/[doc]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const d = LEGAL_DOCS[(await params).doc];
  if (!d) return {};
  return pageMetadata({ title: d.title, description: d.description, path: `/legal/${(await params).doc}`, locale, translated: false });
}

const OTHER: { slug: string; label: string }[] = [
  { slug: "terms", label: "Terms of use" }, { slug: "privacy", label: "Privacy notice" },
  { slug: "cookies", label: "Cookie policy" }, { slug: "refunds", label: "Refund policy" },
];

export default async function LegalPage({ params }: PageProps<"/[lang]/legal/[doc]">) {
  const { t, L } = await resolveLocale(params);
  const slug = (await params).doc;
  const d = LEGAL_DOCS[slug];
  if (!d) notFound();
  return (
    <div lang="en">
      <PageHero title={d.title} lead={`Last updated ${d.updated}`} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: d.title }]} />} />
      <Container className="grid gap-10 py-14 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start print:hidden">
          <nav aria-label="On this page" className="rounded-[var(--radius-lg)] border border-line p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-3">On this page</p>
            <ol className="mt-3 space-y-2 text-sm">
              {d.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-navy hover:underline">{s.h.replace(/^\d+\.\s*/, "")}</a></li>)}
            </ol>
            <p className="mt-5 text-xs font-bold uppercase tracking-wide text-ink-3">Other policies</p>
            <ul className="mt-3 space-y-2 text-sm">
              {OTHER.filter((o) => o.slug !== slug).map((o) => <li key={o.slug}><Link href={L(`/legal/${o.slug}`)} className="text-navy hover:underline">{o.label}</Link></li>)}
            </ul>
          </nav>
        </aside>
        <article className="prose-editorial min-w-0 max-w-3xl">
          {d.intro.map((p) => <p key={p}>{p}</p>)}
          {d.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2>{s.h}</h2>
              {s.p?.map((p) => <p key={p}>{p}</p>)}
              {s.ul && <ul>{s.ul.map((x) => <li key={x}>{x}</li>)}</ul>}
              {s.table && (
                <div className="not-prose my-5 overflow-x-auto rounded-[var(--radius-md)] border border-line" tabIndex={0} role="region" aria-label={s.h}>
                  <table className="w-full min-w-[34rem] text-left text-sm">
                    <thead className="bg-mist text-navy"><tr>{s.table.head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-bold">{h}</th>)}</tr></thead>
                    <tbody className="divide-y divide-line">{s.table.rows.map((r) => <tr key={r.join("|")}>{r.map((c, i) => i === 0 ? <th key={i} scope="row" className="px-4 py-3 align-top font-semibold text-navy">{c}</th> : <td key={i} className="px-4 py-3 align-top text-ink-2">{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
          <p className="mt-10 border-t border-line pt-6 text-sm text-ink-2">Questions about this policy: <a href={`mailto:${site.email}`}>{site.email}</a>. Help with an order or booking: <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p>
          <p className="text-sm text-ink-3">{site.name} is a trading name of {site.legalName}, registered in Kenya under business registration number {site.registrationNumber}.</p>
        </article>
      </Container>
    </div>
  );
}
