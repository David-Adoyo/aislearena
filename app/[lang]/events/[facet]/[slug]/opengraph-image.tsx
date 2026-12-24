import { getCity } from "@/config/markets";
import { getEvent } from "@/lib/data";
import { formatEventDate } from "@/lib/dates";
import { ogCard, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Event on Aisle & Arena";

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const e = (await getEvent((await params).slug));
  if (!e) return ogCard({ eyebrow: "Event", title: "Aisle & Arena" });
  const city = getCity(e.city);
  return ogCard({ eyebrow: "Tickets", title: e.title, meta: `${formatEventDate(e.start, city?.timezone ?? "UTC", "en-GB")} · ${e.venueName}, ${city?.name ?? ""}` });
}
