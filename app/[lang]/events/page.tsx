import type { Metadata } from "next";
import { EventsListing } from "@/components/events-listing";
import { Breadcrumbs, PageHero } from "@/components/ui";
import { listEvents } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/events">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.home.eventsTitle} — concerts, festivals & conferences worldwide`, description: t.home.eventsLead, path: "/events", locale });
}

export default async function EventsPage({ params }: PageProps<"/[lang]/events">) {
  const { locale, t, L } = await resolveLocale(params);
  return (
    <>
      <PageHero eyebrow="Arena" title={t.home.eventsTitle} lead={t.home.eventsLead} crumbs={<Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.events }]} />} />
      <EventsListing events={(await listEvents())} locale={locale} t={t} />
    </>
  );
}
