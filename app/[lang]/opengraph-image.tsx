import { locales } from "@/i18n/config";
import { ogCard, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Aisle & Arena — event professionals and tickets in Kenya";
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function Image() {
  return ogCard({ eyebrow: "Events · Weddings · Tickets", title: "From the aisle to the arena.", meta: "Trusted event professionals and tickets across Kenya" });
}
