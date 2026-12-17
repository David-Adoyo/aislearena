import { getGuide } from "@/content/guides";
import { ogCard, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Aisle & Arena guide";

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const g = getGuide((await params).slug);
  return ogCard({ eyebrow: g?.kicker ?? "Guide", title: g?.title ?? "Guides", meta: g ? `${g.readMinutes} min read · Aisle & Arena Guides` : undefined });
}
