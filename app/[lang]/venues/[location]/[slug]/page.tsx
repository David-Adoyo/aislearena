import { VendorPage, vendorMetadata } from "@/components/pages/vendor-page";

export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps<"/[lang]/venues/[location]/[slug]">) {
  return vendorMetadata(params);
}

export default async function VenuePage({ params }: PageProps<"/[lang]/venues/[location]/[slug]">) {
  const { location, slug } = await params;
  return <VendorPage params={params} at={`/venues/${location}/${slug}`} />;
}
