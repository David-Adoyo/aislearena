import type { Metadata } from "next";
import { site } from "@/config/site";
import { JsonLd } from "@/components/json-ld";
import { Breadcrumbs, Container, PageHero } from "@/components/ui";
import { faqLd, pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

const faqs = [
  { q: "How do I request a quote?", a: "Open a professional's profile and choose “Request a quote”. Describe your event; they reply with an itemised quotation you can compare with others." },
  { q: "Which currencies and payment methods are supported?", a: "Prices are shown in the local currency of the professional or event. Checkout offers the payment methods common in that country — such as mobile money, local bank apps and cards — and confirms availability before you pay." },
  { q: "Are ticket prices shown with fees?", a: "Yes. The first price you see includes booking fees, and the full breakdown appears before payment." },
  { q: "What happens if an event is cancelled?", a: "If an organiser cancels, refunds are processed automatically to your original payment method. If an event is postponed, you'll be told the new date and given a refund window." },
  { q: "Can I transfer my ticket?", a: "If the organiser allows transfers, you can send a ticket to someone else up to the cut-off shown on the event page. The old QR code stops working immediately." },
  { q: "How do I list my business?", a: "Apply on the “List your business” page. We review each application and help you set up your storefront." },
  { q: "Which languages is Aisle & Arena available in?", a: "English, French, Spanish, Portuguese, Arabic and Swahili, with more on the way. Change language from the globe icon in the header." },
];

export async function generateMetadata({ params }: PageProps<"/[lang]/help">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: t.footer.help, description: "Answers about quotations, bookings, tickets, payments, refunds and listing your business on Aisle & Arena.", path: "/help", locale, translated: false });
}

export default async function HelpPage({ params }: PageProps<"/[lang]/help">) {
  const { t, L } = await resolveLocale(params);
  return (
    <div lang="en">
      <JsonLd data={faqLd(faqs)} />
      <PageHero title={t.footer.help} lead="Quick answers for planners, ticket buyers, professionals and organisers." crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.footer.help }]} />} />
      <Container className="max-w-4xl py-14">
        <div className="divide-y divide-sand border-y border-sand">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">{f.q}<span className="text-2xl text-gold-text transition-transform group-open:rotate-45" aria-hidden>+</span></summary>
              <p className="mt-3 leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-10 text-ink-2">Still need help? Email <a href={`mailto:${site.email}`} className="font-semibold underline underline-offset-4">{site.email}</a>.</p>
      </Container>
    </div>
  );
}
