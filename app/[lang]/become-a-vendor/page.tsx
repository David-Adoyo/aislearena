import type { Metadata } from "next";
import { commercial } from "@/config/site";
import { ApplicationPage } from "@/components/application-page";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/become-a-vendor">): Promise<Metadata> {
  const { locale, t } = await resolveLocale(params);
  return pageMetadata({ title: `${t.home.joinVendor} — list your event business`, description: t.home.joinLead, path: "/become-a-vendor", locale });
}

export default async function BecomeVendor({ params }: PageProps<"/[lang]/become-a-vendor">) {
  const { locale, t } = await resolveLocale(params);
  return (
    <ApplicationPage kind="vendor" locale={locale} t={t} title={t.home.joinTitle} lead={t.home.joinLead}
      points={[t.how.v1b, t.how.v2b, t.how.v3b, `Founding professionals: ${commercial.foundingVendorCommissionPct}% commission for ${commercial.foundingPeriodMonths} months.`]} />
  );
}
