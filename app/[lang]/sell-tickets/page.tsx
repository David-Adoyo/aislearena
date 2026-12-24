import type { Metadata } from "next";
import { OrganiserLanding } from "@/components/organiser-landing";
import { organiserPitch } from "@/content/organiser-pitch";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/sell-tickets">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const x = organiserPitch[locale === "sw" ? "sw" : "en"];
  return pageMetadata({ title: x.metaTitle, description: x.metaDescription, path: "/sell-tickets", locale });
}

export default async function SellTickets({ params }: PageProps<"/[lang]/sell-tickets">) {
  const { locale, t } = await resolveLocale(params);
  return <OrganiserLanding locale={locale} t={t} />;
}
