import Link from "next/link";
import { orgBookings, vendorEnquiries } from "@/lib/server/bookings";
import { orgListings } from "@/lib/server/organisations";
import { orgBalances } from "@/lib/server/finance";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, dateOnly, Flash, money, Notice, PortalShell, SampleTag, Stat, Status } from "@/components/app/ui";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Business overview" };

export default async function BusinessOverview({ params, searchParams }: PageProps<"/[lang]/business/[org]">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}`);
  const [enquiries, bookings, listings, bal] = await Promise.all([vendorEnquiries(v.id, org.id), orgBookings(v.id, org.id), orgListings(v.id, org.id), orgBalances(org.id)]);
  const open = enquiries.filter((e) => e.status === "open");
  const upcoming = bookings.filter((b) => ["confirmed", "in_service", "pending_payment"].includes(b.status));
  const payable = bal.rows.filter((r) => (r.account === "vendor_payable" || r.account === "organiser_payable") && r.currency === org.currency).reduce((s, r) => s + r.balance, 0);
  const verified = org.verification && !["registered", "profile_complete"].includes(org.verification);
  return (
    <PortalShell eyebrow="Business" title={org.name} subtitle={<>Verification: <span className="capitalize">{(org.verification ?? "registered").replace(/_/g, " ")}</span><SampleTag show={org.is_demo} /></>} nav={businessNav(org.slug, `/business/${org.slug}`, { enquiries: open.length })}>
      <Flash sp={await searchParams} />
      {!verified && <div className="mb-6"><Notice>Get verified to rank higher and receive payouts. <Link href={`/business/${org.slug}/settings`} className="font-bold underline">Start verification</Link></Notice></div>}
      {listings.filter((l) => l.status === "live").length === 0 && <div className="mb-6"><Notice tone="warning">You have no live listings, so customers can't find you yet. <Link href={`/business/${org.slug}/setup`} className="font-bold underline">Finish the setup guide</Link></Notice></div>}
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="New enquiries" value={open.length} />
        <Stat label="Upcoming bookings" value={upcoming.length} />
        <Stat label="Live listings" value={listings.filter((l) => l.status === "live").length} />
        <Stat label="Balance" value={money(payable, org.currency)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Latest enquiries" action={<Link href={`/business/${org.slug}/enquiries`} className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">All</Link>}>
          {enquiries.length === 0 ? <p className="text-ink-2">No enquiries yet.</p> : (
            <ul className="divide-y divide-line">{enquiries.slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5"><Link href={`/business/${org.slug}/enquiries/${e.id}`} className="font-bold text-navy hover:underline">{e.occasion.replace(/-/g, " ")} · {e.event_date ? dateOnly(e.event_date) : "flexible date"}</Link><Status value={e.status} /></li>
            ))}</ul>
          )}
        </Card>
        <Card title="Upcoming bookings" action={<Link href={`/business/${org.slug}/bookings`} className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">All</Link>}>
          {upcoming.length === 0 ? <p className="text-ink-2">No upcoming bookings.</p> : (
            <ul className="divide-y divide-line">{upcoming.slice(0, 6).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5"><Link href={`/business/${org.slug}/bookings/${b.id}`} className="font-bold text-navy hover:underline">{b.reference} · {b.service_date ? dateOnly(b.service_date) : "—"}</Link><span className="text-sm">{money(b.total, b.currency)}</span></li>
            ))}</ul>
          )}
        </Card>
      </div>
      <div className="mt-6"><ButtonLink href={`/vendors/${org.slug}`} variant="secondary" size="sm">View public profile</ButtonLink></div>
    </PortalShell>
  );
}
