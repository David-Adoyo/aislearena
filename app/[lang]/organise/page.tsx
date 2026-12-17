import type { Metadata } from "next";
import { ApplicationPage } from "@/components/application-page";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/organise">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.nav.sellTickets} — event ticketing with all-in pricing`, description: `${t.how.o1b} ${t.how.o2b}`.slice(0, 158), path: "/organise", locale });
}

export default async function Organise({ params }: PageProps<"/[lang]/organise">) {
  const { locale, t } = await resolveLocale(params);
  return <ApplicationPage kind="organiser" locale={locale} t={t} title={t.nav.sellTickets} lead={t.how.o2b} points={[t.how.o1b, t.how.o2b, t.how.o3b]} />;
}
