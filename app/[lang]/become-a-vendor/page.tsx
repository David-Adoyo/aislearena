import type { Metadata } from "next";
import { VendorLanding } from "@/components/vendor-landing";
import { vendorPitch } from "@/content/vendor-pitch";
import { pageMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/page";

export async function generateMetadata({ params }: PageProps<"/[lang]/become-a-vendor">): Promise<Metadata> {
  const { locale } = await resolveLocale(params);
  const x = vendorPitch[locale === "sw" ? "sw" : "en"];
  return pageMetadata({ title: `${x.applyTitle} — ${x.titleA} ${x.titleB}`, description: x.lead, path: "/become-a-vendor", locale });
}

export default async function BecomeVendor({ params }: PageProps<"/[lang]/become-a-vendor">) {
  const { locale, t } = await resolveLocale(params);
  return <VendorLanding locale={locale} t={t} />;
}
