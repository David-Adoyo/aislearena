import Link from "next/link";
import { orgListings, photosFor, type ListingRow } from "@/lib/server/organisations";
import { PhotoManager } from "@/components/app/photo-manager";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, Flash, money, PortalShell, SampleTag, Status } from "@/components/app/ui";
import { ListingForm } from "@/components/app/listing-form";
import { categories } from "@/config/categories";

export const metadata = { title: "Listings" };

export default async function Listings({ params, searchParams }: PageProps<"/[lang]/business/[org]/listings">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/listings`);
  const sp = await searchParams;
  const rows = await orgListings(v.id, org.id);
  const editing = rows.find((l) => l.id === sp.edit);
  const photos = editing ? await photosFor(v.id, { listingId: editing.id }) : [];
  return (
    <PortalShell eyebrow={org.name} title="Listings" nav={businessNav(org.slug, `/business/${org.slug}/listings`)} subtitle="Each listing is a service customers can find in search and enquire about.">
      <Flash sp={sp} />
      <Card className="mb-6">
        {rows.length === 0 ? <p className="text-ink-2">No listings yet.</p> : (
          <ul className="divide-y divide-line">{rows.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="font-bold">{l.title}<SampleTag show={l.is_demo} /></p><p className="text-sm text-ink-2">{categories.find((c) => c.slug === l.category)?.name.en ?? l.category} · {l.city} · {l.from_price != null ? `from ${money(l.from_price, l.currency)}` : "price on request"}</p></div>
              <span className="flex items-center gap-3"><Status value={l.status} /><Link href={`?edit=${l.id}`} className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">Edit</Link></span>
            </li>
          ))}</ul>
        )}
      </Card>
      {editing && <Card title="Photos" className="mb-6"><PhotoManager org={org.slug} portal="vendor" listingId={editing.id} photos={photos} /></Card>}
      <Card title={editing ? `Edit “${editing.title}”` : "Add a listing"}><ListingForm org={org} l={editing} /></Card>
    </PortalShell>
  );
}
