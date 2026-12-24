import { permanentRedirect } from "next/navigation";
import { localePath } from "@/i18n/config";
import { resolveLocale } from "@/lib/page";

/** The organiser page moved to /sell-tickets, the words people search for. */
export default async function Organise({ params }: PageProps<"/[lang]/organise">) {
  const { locale } = await resolveLocale(params);
  permanentRedirect(localePath(locale, "/sell-tickets"));
}
