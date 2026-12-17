import Link from "next/link";
import { saveListingAction } from "@/lib/actions/business";
import { orgListings, type ListingRow } from "@/lib/server/organisations";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, Field, Flash, Input, money, PortalShell, SampleTag, Select, Status, Textarea } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { categories } from "@/config/categories";
import { cities } from "@/config/markets";

export const metadata = { title: "Listings" };

function ListingForm({ org, l }: { org: { slug: string; currency: string; city: string | null }; l?: ListingRow }) {
  return (
    <form action={saveListingAction} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="org" value={org.slug} />{l && <input type="hidden" name="id" value={l.id} />}
      <Field label="Title" className="sm:col-span-2"><Input name="title" required minLength={3} maxLength={120} defaultValue={l?.title} /></Field>
      <Field label="Category"><Select name="category" defaultValue={l?.category}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name.en}</option>)}</Select></Field>
      <Field label="City"><Select name="city" defaultValue={l?.city ?? org.city ?? "nairobi"}>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></Field>
      <Field label={`Starting price (${org.currency})`} hint="Leave blank for “price on request”"><Input name="from_price" inputMode="decimal" defaultValue={l?.from_price != null ? String(l.from_price / 100) : ""} /></Field>
      <Field label="Capacity (venues)"><Input type="number" name="capacity" min={1} defaultValue={l?.capacity ?? undefined} /></Field>
      <Field label="Also serves (city slugs, comma-separated)" className="sm:col-span-2"><Input name="areas" defaultValue={l?.service_areas.join(", ")} placeholder="mombasa, kisumu" /></Field>
      <Field label="Summary" className="sm:col-span-2"><Input name="summary" required maxLength={300} defaultValue={l?.summary} /></Field>
      <Field label="Description" className="sm:col-span-2"><Textarea name="description" rows={5} maxLength={8000} defaultValue={l?.description} /></Field>
      <Field label="Status"><Select name="status" defaultValue={l?.status ?? "draft"}><option value="draft">Draft (hidden)</option><option value="live">Live</option><option value="paused">Paused</option></Select></Field>
      <div className="flex items-end"><Submit>{l ? "Save changes" : "Create listing"}</Submit></div>
    </form>
  );
}

export default async function Listings({ params, searchParams }: PageProps<"/[lang]/business/[org]/listings">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/listings`);
  const sp = await searchParams;
  const rows = await orgListings(v.id, org.id);
  const editing = rows.find((l) => l.id === sp.edit);
  return (
    <PortalShell eyebrow={org.name} title="Listings" nav={businessNav(org.slug, `/business/${org.slug}/listings`)} subtitle="Each listing is a service customers can find in search and enquire about.">
      <Flash sp={sp} />
      <Card className="mb-6">
        {rows.length === 0 ? <p className="text-ink-2">No listings yet.</p> : (
          <ul className="divide-y divide-line">{rows.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="font-bold">{l.title}<SampleTag show={l.is_demo} /></p><p className="text-sm text-ink-2">{categories.find((c) => c.slug === l.category)?.name.en ?? l.category} · {l.city} · {l.from_price != null ? `from ${money(l.from_price, l.currency)}` : "price on request"}</p></div>
              <span className="flex items-center gap-3"><Status value={l.status} /><Link href={`?edit=${l.id}`} className="text-sm font-bold text-burgundy">Edit</Link></span>
            </li>
          ))}</ul>
        )}
      </Card>
      <Card title={editing ? `Edit “${editing.title}”` : "Add a listing"}><ListingForm org={org} l={editing} /></Card>
    </PortalShell>
  );
}
