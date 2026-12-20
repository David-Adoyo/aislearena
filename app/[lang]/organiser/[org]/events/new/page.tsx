import { createEventAction } from "@/lib/actions/business";
import { loadOrg } from "@/lib/server/portal";
import { organiserNav } from "@/components/app/nav";
import { Card, Field, Flash, Input, PortalShell, Select, Textarea } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { TicketCosting } from "@/components/app/ticket-costing";
import { ticketPricingFor } from "@/lib/server/organisations";
import { cities, countries } from "@/config/markets";
import { eventTypes } from "@/config/occasions";

export const metadata = { title: "Create event" };

export default async function NewEvent({ params, searchParams }: PageProps<"/[lang]/organiser/[org]/events/new">) {
  const { org: slug } = await params;
  const { org } = await loadOrg(slug, "organiser", `/organiser/${slug}/events/new`);
  const pricing = await ticketPricingFor(org.id, org.currency, org.country_code);
  const tzs = [...new Set(cities.map((c) => c.timezone))].sort();
  return (
    <PortalShell eyebrow={org.name} title="Create event" nav={organiserNav(org.slug, `/organiser/${org.slug}/events/new`)} subtitle="Start as a draft. Add ticket types, then submit for review — tickets go on sale once approved.">
      <Flash sp={await searchParams} />
      <Card>
        <form action={createEventAction} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="org" value={org.slug} />
          <Field label="Title" className="sm:col-span-2"><Input name="title" required minLength={3} maxLength={140} /></Field>
          <Field label="Type"><Select name="type" defaultValue="music">{eventTypes.map((t) => <option key={t.slug} value={t.slug}>{t.name.en}</option>)}</Select></Field>
          <Field label="Capacity"><Input type="number" name="capacity" min={1} required /></Field>
          <Field label="Starts (local time)"><Input type="datetime-local" name="starts_at" required /></Field>
          <Field label="Ends (local time)"><Input type="datetime-local" name="ends_at" required /></Field>
          <Field label="Time zone"><Select name="timezone" defaultValue={cities.find((c) => c.slug === org.city)?.timezone ?? "Africa/Nairobi"}>{tzs.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Country"><Select name="country" defaultValue={org.country_code}>{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
          <Field label="City"><Select name="city" defaultValue={org.city ?? "nairobi"}>{cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></Field>
          <Field label="Venue name"><Input name="venue" required maxLength={140} /></Field>
          <Field label="Address" className="sm:col-span-2"><Input name="address" maxLength={240} /></Field>
          <Field label="Summary" className="sm:col-span-2"><Input name="summary" required maxLength={300} /></Field>
          <Field label="Description" className="sm:col-span-2"><Textarea name="description" rows={6} maxLength={10000} /></Field>
          <Field label="Booking fee"><Select name="fee_model" defaultValue="buyer_pays"><option value="buyer_pays">Added on top for buyers</option><option value="organiser_absorbs">I absorb the fee</option><option value="fee_inclusive">Included in my prices</option></Select></Field>
          <TicketCosting className="sm:col-span-2" currency={org.currency} feeBps={pricing.feeBps} vatBps={pricing.vatBps} watch={{ model: "fee_model" }} />
          <Field label="Refund policy"><Input name="refund_policy" maxLength={500} placeholder="e.g. Refunds up to 7 days before the event" /></Field>
          <div className="sm:col-span-2"><Submit>Create draft</Submit></div>
        </form>
      </Card>
    </PortalShell>
  );
}
