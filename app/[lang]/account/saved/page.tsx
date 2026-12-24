import Link from "next/link";
import { requireViewer } from "@/lib/server/session";
import { listSaved } from "@/lib/server/saved";
import { getEvent, getVendor } from "@/lib/data";
import { accountNav } from "@/components/app/nav";
import { Card, PortalShell } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";
import { EventCard, VendorCard } from "@/components/cards";
import { RecentlyViewed } from "@/components/recently-viewed";
import { resolveLocale } from "@/lib/page";

export const metadata = { title: "Saved", robots: { index: false } };

export default async function Saved({ params }: PageProps<"/[lang]/account/saved">) {
  const v = await requireViewer("/account/saved");
  const { locale, t, L } = await resolveLocale(params);
  const T = await pageT(params);
  const rows = await listSaved(v.id);
  const vendors = (await Promise.all(rows.filter((r) => r.kind === "vendor").map((r) => getVendor(r.slug)))).filter((x) => !!x);
  const events = (await Promise.all(rows.filter((r) => r.kind === "event").map((r) => getEvent(r.slug)))).filter((x) => !!x);
  const gone = rows.length - vendors.length - events.length;

  return (
    <PortalShell T={T} eyebrow={T("My account")} title={T("Saved")} nav={accountNav("/account/saved", v, T)} subtitle={T("Professionals, venues and events you've saved. Tap the heart on any profile or event page to add it here.")}>
      {vendors.length + events.length === 0 && (
        <Card><p className="text-ink-2">{T("Nothing saved yet.")} <Link href={L("/discover")} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Start exploring")}</Link></p></Card>
      )}
      {vendors.length > 0 && (
        <section aria-labelledby="saved-pros" className="mb-10">
          <h2 id="saved-pros" className="mb-4 text-lg font-bold">{T("Professionals and venues")} · {vendors.length}</h2>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{vendors.map((x) => <VendorCard key={x.slug} vendor={x} locale={locale} t={t} />)}</div>
        </section>
      )}
      {events.length > 0 && (
        <section aria-labelledby="saved-events" className="mb-10">
          <h2 id="saved-events" className="mb-4 text-lg font-bold">{T("Events")} · {events.length}</h2>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{events.map((x) => <EventCard key={x.slug} event={x} locale={locale} t={t} />)}</div>
        </section>
      )}
      {gone > 0 && <p className="mb-8 text-sm text-ink-3">{gone === 1 ? T("1 saved item is no longer listed.") : T("{n} saved items are no longer listed.", { n: gone })}</p>}
      <RecentlyViewed title={t.discover.recentlyViewed} />
    </PortalShell>
  );
}
