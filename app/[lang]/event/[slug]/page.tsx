import { notFound, permanentRedirect } from "next/navigation";
import { getEvent } from "@/lib/data";
import { isLocale, localePath } from "@/i18n/config";
import { dbConfigured } from "@/lib/server/db";
import { getEventBySlug } from "@/lib/server/ticketing";
import { eventPath } from "@/lib/urls";

/** Old address: /event/{name} now lives at /events/{town}/{name}. Query strings (e.g. ?error=) are kept. */
export default async function OldEventAddress({ params, searchParams }: PageProps<"/[lang]/event/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const e = (await getEvent(slug)) ?? (dbConfigured ? (await getEventBySlug(slug).catch(() => null))?.event : undefined);
  if (!e) notFound();
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") q.set(k, v);
  permanentRedirect(`${localePath(lang, eventPath(e))}${q.size ? `?${q}` : ""}`);
}
