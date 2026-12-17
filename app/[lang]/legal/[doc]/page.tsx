import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { locales } from "@/i18n/config";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

/**
 * Legal shells (masterplan Stage 1). Final text must be written and reviewed by
 * counsel for each launch market — we do not invent legal terms. These pages state
 * our commitments in plain language and are marked as pending review.
 */
const docs: Record<string, { title: string; summary: string[] }> = {
  terms: { title: "Terms of use", summary: ["Aisle & Arena connects planners with independent event professionals and sells tickets on behalf of event organisers.", "Professionals and organisers are responsible for delivering the services and events they list.", "Bookings and ticket purchases are subject to the policies shown at the time you accept or pay, which are saved with your order."] },
  privacy: { title: "Privacy notice", summary: ["We collect only the information an event or booking needs and explain why at the point we ask.", "Ticket QR codes contain no personal data.", "You can ask to access, correct, export or delete your data, subject to legal retention of financial records.", "We comply with the data protection laws of each market we operate in, including registration with regulators where required."] },
  cookies: { title: "Cookie policy", summary: ["Essential cookies remember your language, country and security state.", "Analytics are used only with your consent.", "We do not sell personal data or use third-party advertising cookies."] },
  refunds: { title: "Refund policy", summary: ["If an organiser cancels an event, ticket refunds are automatic.", "If an event is postponed, a refund window opens for ticket holders.", "Service bookings follow the cancellation policy shown on the quotation you accepted."] },
};

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((lang) => Object.keys(docs).map((doc) => ({ lang, doc })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/legal/[doc]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const d = docs[(await params).doc];
  if (!d) return {};
  return pageMetadata({ title: d.title, description: d.summary[0]!, path: `/legal/${(await params).doc}`, locale, translated: false });
}

export default async function LegalPage({ params }: PageProps<"/[lang]/legal/[doc]">) {
  const { t, L } = await resolveLocale(params);
  const d = docs[(await params).doc];
  if (!d) notFound();
  return (
    <div lang="en">
      <PageHero title={d.title} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: d.title }]} />} />
      <Container className="py-14">
        <div className="prose-editorial">
          <p className="rounded-[var(--radius-md)] bg-champagne p-4 text-sm text-charcoal">The full {d.title.toLowerCase()} is being finalised with legal counsel for each market and will be published here before transactions go live. Below are the commitments it will contain.</p>
          <ul>{d.summary.map((s) => <li key={s}>{s}</li>)}</ul>
          <p>Questions: <a href={`mailto:${site.email}`}>{site.email}</a></p>
        </div>
      </Container>
    </div>
  );
}
