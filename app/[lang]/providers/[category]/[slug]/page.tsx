import { VendorPage, vendorMetadata } from "@/components/pages/vendor-page";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/[lang]/providers/[category]/[slug]">) {
  return vendorMetadata(params);
}

export default async function ProviderPage({ params }: PageProps<"/[lang]/providers/[category]/[slug]">) {
  const { category, slug } = await params;
  return <VendorPage params={params} at={`/providers/${category}/${slug}`} />;
}
