import { setAvailabilityAction } from "@/lib/actions/business";
import { orgCalendar } from "@/lib/server/availability";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, Field, Flash, Input, PortalShell, Select } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { AvailabilityLegend, AvailabilityMonth, MonthNav } from "@/components/availability-month";
import { monthKey, monthRange, parseMonth, shiftMonth, todayIn, type DayState } from "@/lib/calendar";
import { getCity } from "@/config/markets";

export const metadata = { title: "Calendar" };

const LABELS: Record<DayState, string> = { available: "Available", booked: "Booked", tentative: "Provisional hold", blocked: "Unavailable" };

export default async function CalendarPage({ params, searchParams }: PageProps<"/[lang]/business/[org]/calendar">) {
  const { org: slug } = await params;
  const sp = await searchParams;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/calendar`);
  const today = todayIn(getCity(org.city)?.timezone ?? "Africa/Nairobi");
  const { y, m } = parseMonth(typeof sp.m === "string" ? sp.m : undefined, today);
  const second = shiftMonth(y, m, 1);
  const cal = await orgCalendar(v.id, org.id, monthRange(y, m).from, monthRange(second.y, second.m).to);
  const states = Object.fromEntries(Object.entries(cal).map(([d, c]) => [d, c.state]));
  const detail = Object.fromEntries(Object.entries(cal).map(([d, c]) => [d, c.bookings.length ? c.bookings.map((b) => b.reference).join(", ") : c.note ?? ""]));
  const base = `/business/${org.slug}/calendar`;
  const prev = shiftMonth(y, m, -1);
  const upcoming = Object.entries(cal).filter(([d, c]) => d >= today && (c.bookings.length || c.note)).sort(([a], [b]) => a.localeCompare(b));
  return (
    <PortalShell eyebrow={org.name} title="Calendar" nav={businessNav(org.slug, base)}
      subtitle="Confirmed bookings fill your calendar automatically. Mark the days you can't take work, or hold a date while a client decides. Customers see only which days are free — never who booked or why.">
      <Flash sp={sp} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <AvailabilityLegend labels={LABELS} />
        <MonthNav prev={`${base}?m=${monthKey(prev.y, prev.m)}`} next={`${base}?m=${monthKey(second.y, second.m)}`} prevLabel="Earlier" nextLabel="Later" />
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <Card><AvailabilityMonth y={y} m={m} states={states} detail={detail} today={today} locale="en-GB" labels={LABELS} /></Card>
        <Card><AvailabilityMonth y={second.y} m={second.m} states={states} detail={detail} today={today} locale="en-GB" labels={LABELS} /></Card>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <Card title="Change days">
          <form action={setAvailabilityAction} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="m" value={monthKey(y, m)} />
            <Field label="From"><Input type="date" name="from" required min={today} defaultValue={today} /></Field>
            <Field label="To" hint="Leave as the same day for a single date. Up to 92 days."><Input type="date" name="to" min={today} /></Field>
            <Field label="Mark as">
              <Select name="state" defaultValue="blocked">
                <option value="blocked">Unavailable</option>
                <option value="tentative">Provisional hold</option>
                <option value="available">Available again</option>
              </Select>
            </Field>
            <Field label="Private note (optional)" hint="Only your team sees this."><Input name="note" maxLength={200} placeholder="e.g. Maintenance, family event" /></Field>
            <div className="sm:col-span-2"><Submit>Save</Submit></div>
          </form>
          <p className="mt-4 text-sm text-ink-3">Days with a confirmed booking always show as booked, whatever you choose here.</p>
        </Card>
        <Card title="Coming up">
          {upcoming.length === 0 ? <p className="text-ink-2">Nothing booked or noted in these two months.</p> : (
            <ul className="divide-y divide-sand text-sm">
              {upcoming.map(([d, c]) => (
                <li key={d} className="flex justify-between gap-4 py-2.5">
                  <span className="font-semibold tabular-nums">{new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`))}</span>
                  <span className="text-end text-ink-2">{[...c.bookings.map((b) => `${b.reference} (${b.status.replace(/_/g, " ")})`), c.note].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </PortalShell>
  );
}
