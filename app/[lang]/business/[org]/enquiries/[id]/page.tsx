import { notFound } from "next/navigation";
import { declineEnquiryAction, sendQuoteAction } from "@/lib/actions/business";
import { enquiryDetail } from "@/lib/server/bookings";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { EnquiryView } from "@/components/app/enquiry-view";
import { Card, Field, Flash, Input, PortalShell, Select, Textarea } from "@/components/app/ui";
import { QuoteLines, Submit } from "@/components/app/client";

export const metadata = { title: "Enquiry" };

export default async function VendorEnquiry({ params, searchParams }: PageProps<"/[lang]/business/[org]/enquiries/[id]">) {
  const { org: slug, id } = await params;
  const path = `/business/${slug}/enquiries/${id}`;
  const { v, org } = await loadOrg(slug, "vendor", path);
  const d = await enquiryDetail(v.id, id);
  if (!d || d.role !== "vendor" || d.enquiry.organisation_id !== org.id) notFound();
  const open = !d.enquiry.status.startsWith("closed");
  const validDefault = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const tools = open ? (
    <Card title={d.quotes.length ? "Send a revised quotation" : "Send a quotation"}>
      <form action={sendQuoteAction} className="space-y-4">
        <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="enquiry" value={id} />
        <QuoteLines currency={org.currency} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Discount (${org.currency})`}><Input name="discount" inputMode="decimal" placeholder="0" /></Field>
          <Field label={`Tax (${org.currency})`} hint="If you are VAT-registered"><Input name="tax" inputMode="decimal" placeholder="0" /></Field>
          <Field label="Deposit %"><Input type="number" name="deposit" min={0} max={100} defaultValue={30} /></Field>
          <Field label="Valid until"><Input type="date" name="valid_until" required defaultValue={validDefault} /></Field>
          <Field label="Cancellation policy"><Select name="policy" defaultValue="moderate"><option value="flexible">Flexible</option><option value="moderate">Moderate</option><option value="strict">Strict</option></Select></Field>
        </div>
        <Field label="Terms"><Textarea name="terms" rows={3} maxLength={4000} placeholder="What's included, timings, travel, overtime…" /></Field>
        <Field label="Note to customer"><Textarea name="notes" rows={2} maxLength={2000} /></Field>
        <div className="flex flex-wrap gap-3"><Submit>Send quotation</Submit></div>
      </form>
      <form action={declineEnquiryAction} className="mt-4"><input type="hidden" name="org" value={org.slug} /><input type="hidden" name="enquiry" value={id} /><Submit variant="secondary" confirm="Decline this enquiry?">Decline enquiry</Submit></form>
    </Card>
  ) : null;
  return (
    <PortalShell eyebrow={org.name} title="Enquiry" nav={businessNav(org.slug, `/business/${org.slug}/enquiries`)}>
      <Flash sp={await searchParams} />
      <EnquiryView d={d} path={path} vendorTools={tools} />
    </PortalShell>
  );
}
