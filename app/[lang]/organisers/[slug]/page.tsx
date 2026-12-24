import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCity } from "@/config/markets";
import { EventCard } from "@/components/cards";
import { Plate } from "@/components/plate";
import { slotPhoto } from "@/config/photos";
import { Badge, Breadcrumbs, Container } from "@/components/ui";
import { getOrganiser, listEvents } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/organisers/[slug]">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const o = (await getOrganiser((await params).slug));
  if (!o) return {};
  return pageMetadata({ title: `${o.name} — events & tickets`, description: o.about, path: `/organisers/${o.slug}`, locale, noindex: o.isDemo });
}

export default async function OrganiserPage({ params }: PageProps<"/[lang]/organisers/[slug]">) {
  const { locale, t, L } = await resolveLocale(params);
  const o = (await getOrganiser((await params).slug));
  if (!o) notFound();
  const events = (await listEvents({ organiser: o.slug, demo: o.isDemo ? "include" : "exclude" }));
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ name: t.common.home, href: L("/") }, { name: t.nav.events, href: L("/events") }, { name: o.name }]} />
      <div className="mt-8 flex flex-col gap-8 sm:flex-row sm:items-center">
        <Plate photo={o.isDemo ? slotPhoto(`organiser.${o.slug}`)?.src : undefined} sizes="128px" motif={o.motif} tone={o.tone} seed={o.slug} className="h-32 w-32 shrink-0 rounded-full" />
        <div>
          <div className="flex gap-2">{o.isDemo && <Badge tone="sample">{t.common.sample}</Badge>}<Badge>{t.common.verifiedPending}</Badge></div>
          <h1 className="display mt-3 text-4xl sm:text-5xl">{o.name}</h1>
          <p className="mt-2 text-ink-2">{o.about} · {getCity(o.city)?.name}</p>
        </div>
      </div>
      <h2 className="display mb-8 mt-16 text-3xl">{t.common.upcoming}</h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <EventCard key={e.slug} event={e} locale={locale} t={t} />)}</div>
    </Container>
  );
}
