import { saveListingAction } from "@/lib/actions/business";
import type { ListingRow } from "@/lib/server/organisations";
import { categories } from "@/config/categories";
import { cities } from "@/config/markets";
import { Field, Input, Select, Textarea } from "./ui";
import { Submit } from "./client";

export function ListingForm({ org, l, next }: { org: { slug: string; currency: string; city: string | null }; l?: ListingRow; next?: string }) {
  return (
    <form action={saveListingAction} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="org" value={org.slug} />{l && <input type="hidden" name="id" value={l.id} />}{next && <input type="hidden" name="next" value={next} />}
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

