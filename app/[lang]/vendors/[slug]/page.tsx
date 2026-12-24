import { notFound, permanentRedirect } from "next/navigation";
import { getVendor } from "@/lib/data";
import { isLocale, localePath } from "@/i18n/config";
import { vendorPath } from "@/lib/urls";

/** Old address: /vendors/{name} now lives at /providers/{category}/{name} or /venues/{town}/{name}. */
export default async function OldVendorAddress({ params }: PageProps<"/[lang]/vendors/[slug]">) {
  const { lang, slug } = await params;
  const v = await getVendor(slug);
  if (!v || !isLocale(lang)) notFound();
  permanentRedirect(localePath(lang, vendorPath(v)));
}
