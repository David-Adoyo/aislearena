import { createProjectAction } from "@/lib/actions/account";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, Field, Flash, Input, PortalShell, Select } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { occasions } from "@/config/occasions";
import { cities, countries } from "@/config/markets";

export const metadata = { title: "Plan an event" };

export default async function NewProject({ searchParams }: PageProps<"/[lang]/account/events/new">) {
  const v = await requireViewer("/account/events/new");
  const sp = await searchParams;
  const pre = typeof sp.occasion === "string" ? sp.occasion : "";
  const currencies = [...new Set(countries.map((c) => c.currency))].sort();
  return (
    <PortalShell eyebrow="Planning workspace" title="Plan an event" nav={accountNav("/account/events/new", v)}
      subtitle="Everything for one event in one place: checklist, budget, quotes, bookings, guests and schedule.">
      <Flash sp={sp} />
      <Card>
        <form action={createProjectAction} className="grid gap-4 sm:grid-cols-2">
          <Field label="Event name" className="sm:col-span-2"><Input name="title" required minLength={2} maxLength={120} placeholder="e.g. Amina & Tom's wedding" /></Field>
          <Field label="Occasion">
            <Select name="occasion" defaultValue={pre || "wedding"}>
              {occasions.map((o) => <option key={o.slug} value={o.slug}>{o.name.en}</option>)}
              <option value="corporate">Corporate event</option>
              <option value="other">Something else</option>
            </Select>
          </Field>
          <Field label="City">
            <Select name="city" defaultValue="nairobi">
              <option value="">Not decided yet</option>
              {cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Date" hint="Leave blank if not fixed yet"><Input type="date" name="date" /></Field>
          <Field label="Guests (approx.)"><Input type="number" name="guests" min={1} max={100000} inputMode="numeric" /></Field>
          <Field label="Currency"><Select name="currency" defaultValue="KES">{currencies.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Total budget" hint="You can change this later"><Input name="budget" inputMode="decimal" placeholder="0" /></Field>
          <div className="sm:col-span-2"><Submit>Create workspace</Submit></div>
        </form>
      </Card>
    </PortalShell>
  );
}
