import { notFound } from "next/navigation";
import { sendEnquiryAction } from "@/lib/actions/account";
import { listProjects } from "@/lib/server/bookings";
import { orgIdBySlug } from "@/lib/server/organisations";
import { asService, one } from "@/lib/server/db";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, Field, Flash, Input, PortalShell, Select, Textarea } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";
import { Submit } from "@/components/app/client";
import { occasions } from "@/config/occasions";

export const metadata = { title: "Request a quote" };

export default async function NewEnquiry({ params, searchParams }: PageProps<"/[lang]/account/enquiries/new">) {
  const T = await pageT(params);
  const sp = await searchParams;
  const slug = typeof sp.vendor === "string" ? sp.vendor : "";
  const path = `/account/enquiries/new?vendor=${encodeURIComponent(slug)}`;
  const v = await requireViewer(path);
  const org = slug ? await orgIdBySlug(slug) : null;
  if (!org) notFound();
  const [projects, listing] = await Promise.all([
    listProjects(v.id),
    asService((c) => one<{ id: string; title: string }>(c, "select id, title from public.listings where organisation_id = $1 and status = 'live' order by created_at limit 1", [org.id])),
  ]);
  const own = projects.filter((p) => p.owner_id === v.id);
  return (
    <PortalShell T={T} eyebrow={T("Request a quote")} title={org.name} nav={accountNav("", v, T)} subtitle={T("Your enquiry and their quotation stay together in your event workspace, so you can compare offers side by side.")}>
      <Flash sp={sp} T={T} />
      <Card>
        <form action={sendEnquiryAction} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="organisation" value={org.id} /><input type="hidden" name="return" value={path} /><input type="hidden" name="currency" value={org.currency} />
          {listing && <input type="hidden" name="listing" value={listing.id} />}
          <Field label={T("For which event?")} className="sm:col-span-2">
            <Select name="project" defaultValue={own[0]?.id ?? ""}>
              {own.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              <option value="">{T("A new event")}</option>
            </Select>
          </Field>
          <Field label={T("Occasion (for a new event)")}><Select name="occasion" defaultValue="wedding">{occasions.map((o) => <option key={o.slug} value={o.slug}>{o.name[T.locale]}</option>)}<option value="corporate">{T("Corporate event")}</option></Select></Field>
          <Field label={T("Date")}><Input type="date" name="date" /></Field>
          <Field label={T("Guests")}><Input type="number" name="guests" min={1} /></Field>
          <Field label={T("Budget for this service ({currency})", { currency: org.currency })}><Input name="budget" inputMode="decimal" /></Field>
          <Field label={T("Message")} className="sm:col-span-2" hint={T("What you need, the venue or area, and anything special")}><Textarea name="message" required minLength={10} maxLength={4000} rows={5} /></Field>
          <div className="sm:col-span-2"><Submit>{T("Send enquiry")}</Submit></div>
        </form>
      </Card>
    </PortalShell>
  );
}
