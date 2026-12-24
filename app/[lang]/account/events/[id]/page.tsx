import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { workspaceAction } from "@/lib/actions/account";
import { getWorkspace } from "@/lib/server/bookings";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, dateOnly, Field, Flash, Input, money, PortalShell, SampleTag, Select, Stat, Status, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { ButtonLink } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pageT, type T as Tr } from "@/lib/app-i18n";

export const metadata = { title: "Event workspace" };

const tabs = [
  ["overview", "Overview"], ["checklist", "Checklist"], ["budget", "Budget"], ["vendors", "Professionals & quotes"], ["payments", "Payments"],
  ["schedule", "Run of show"], ["guests", "Guests"], ["documents", "Documents"], ["inspiration", "Inspiration"], ["people", "People"],
] as const;
type Tab = (typeof tabs)[number][0];

function Hidden({ project, tab, op, kind, id }: { project: string; tab: Tab; op: string; kind?: string; id?: string }) {
  return (<>
    <input type="hidden" name="project" value={project} /><input type="hidden" name="tab" value={tab} /><input type="hidden" name="op" value={op} />
    {kind && <input type="hidden" name="kind" value={kind} />}{id && <input type="hidden" name="id" value={id} />}
  </>);
}

function RemoveButton({ project, tab, kind, id, can, T }: { project: string; tab: Tab; kind: string; id: string; can: boolean; T: Tr }) {
  if (!can) return null;
  return <form action={workspaceAction} className="inline"><Hidden project={project} tab={tab} op="remove" kind={kind} id={id} /><Submit variant="secondary" className="!h-8 !px-3 !text-xs" confirm={T("Remove this item?")}>{T("Remove")}</Submit></form>;
}

function AddForm({ project, tab, kind, children, can, currency, T }: { project: string; tab: Tab; kind: string; children: ReactNode; can: boolean; currency?: string; T: Tr }) {
  if (!can) return <p className="mt-4 text-sm text-ink-3">{T("You have view-only access to this event.")}</p>;
  return (
    <form action={workspaceAction} className="mt-5 grid items-end gap-3 rounded-xl bg-champagne/50 p-4 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
      <Hidden project={project} tab={tab} op="add" kind={kind} />{currency && <input type="hidden" name="currency" value={currency} />}
      {children}
      <Submit>{T("Add")}</Submit>
    </form>
  );
}

export default async function Workspace({ params, searchParams }: PageProps<"/[lang]/account/events/[id]">) {
  const { id } = await params;
  const v = await requireViewer(`/account/events/${id}`);
  const T = await pageT(params);
  const lc = T.locale;
  const sp = await searchParams;
  const w = await getWorkspace(v.id, id);
  if (!w) notFound();
  const tab: Tab = (tabs.find(([k]) => k === sp.tab)?.[0]) ?? "overview";
  const { project: p, canEdit } = w;
  const cur = p.currency;
  const doneTasks = w.tasks.filter((t) => t.done_at).length;
  const s = w.summary ?? { estimated_uncommitted: 0, committed: 0, paid: 0, outstanding: 0 };
  const planned = s.committed + s.estimated_uncommitted;
  const confirmedGuests = w.guests.filter((g) => g.rsvp === "yes").reduce((n, g) => n + g.party_size, 0);
  const nextPayment = w.schedulePayments.find((x) => !x.paid_at);

  return (
    <PortalShell T={T} eyebrow={T("Event workspace")} title={p.title} nav={accountNav("", v, T)}
      subtitle={<>{T(p.occasion.replace(/-/g, " "))} · {p.city ?? T("City not set")} · {p.event_date ? dateOnly(p.event_date, lc) : T("Date not set")}{p.guest_count ? ` · ${T("{n} guests", { n: p.guest_count })}` : ""}<SampleTag show={p.is_demo} T={T} /></>}>
      <Flash sp={sp} T={T} />
      <nav aria-label={T("Workspace sections")} className="-mx-1 mb-6 flex gap-1 overflow-x-auto pb-1">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`/account/events/${p.id}?tab=${k}`} aria-current={tab === k ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-sm font-bold", tab === k ? "bg-apricot text-navy" : "text-navy hover:bg-champagne")}>{T(label)}</Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={T("Checklist")} value={`${doneTasks}/${w.tasks.length}`} hint={T("tasks done")} />
            <Stat label={T("Budget")} value={money(p.budget_total, cur)} hint={T("{amount} planned", { amount: money(planned, cur) })} />
            <Stat label={T("Paid so far")} value={money(s.paid, cur)} hint={T("{amount} still to pay", { amount: money(s.outstanding, cur) })} />
            <Stat label={T("Guests confirmed")} value={confirmedGuests} hint={T("{n} invited households", { n: w.guests.length })} />
          </div>
          {planned > p.budget_total && p.budget_total > 0 && <p className="rounded-xl bg-warning/10 p-3 text-sm text-warning">{T("Planned spending is {amount} over your budget.", { amount: money(planned - p.budget_total, cur) })}</p>}
          <div className="grid min-w-0 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
            <Card title={T("Next up")}>
              <ul className="space-y-2 text-sm">
                {w.tasks.filter((t) => !t.done_at).slice(0, 5).map((t) => <li key={t.id} className="flex justify-between gap-3"><span>{t.title}</span><span className="text-ink-3">{t.due_date ? dateOnly(t.due_date, lc) : ""}</span></li>)}
                {w.tasks.every((t) => t.done_at) && <li className="text-ink-2">{T("All tasks done.")}</li>}
              </ul>
              <Link href={`/account/events/${p.id}?tab=checklist`} className="mt-3 inline-block text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Open checklist")}</Link>
            </Card>
            <Card title={T("Professionals")}>
              <p className="text-sm text-ink-2">{T("{e} enquiries · {q} quotations · {b} bookings", { e: w.enquiries.length, q: w.quotations.length, b: w.bookings.length })}</p>
              {nextPayment && <p className="mt-2 text-sm">{T("Next payment:")} <strong>{money(nextPayment.amount, nextPayment.currency)}</strong> {T("to {vendor}, due {date}.", { vendor: nextPayment.vendor, date: dateOnly(nextPayment.due_date, lc) })}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <ButtonLink href={`/account/events/${p.id}?tab=vendors`} size="sm">{T("Compare quotes")}</ButtonLink>
                <ButtonLink href={T.L("/discover")} size="sm" variant="secondary">{T("Find professionals")}</ButtonLink>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === "checklist" && (
        <Card title={T("Checklist · {done} of {total} done", { done: doneTasks, total: w.tasks.length })}>
          <ul className="divide-y divide-line">
            {w.tasks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <form action={workspaceAction} className="flex items-center gap-3">
                  <Hidden project={p.id} tab="checklist" op="toggle" id={t.id} />
                  <button disabled={!canEdit} aria-label={t.done_at ? T("Mark “{task}” not done", { task: t.title }) : T("Mark “{task}” done", { task: t.title })}
                    className={cn("grid size-6 place-items-center rounded-md border-2 border-navy text-xs font-black", t.done_at && "bg-navy text-white")}>{t.done_at ? "✓" : ""}</button>
                  <span className={cn(t.done_at && "text-ink-3 line-through")}>{t.title}</span>
                </form>
                <span className="flex items-center gap-3 text-sm text-ink-3">{t.due_date ? dateOnly(t.due_date, lc) : ""}<RemoveButton T={T} project={p.id} tab="checklist" kind="task" id={t.id} can={canEdit} /></span>
              </li>
            ))}
          </ul>
          <AddForm T={T} project={p.id} tab="checklist" kind="task" can={canEdit}>
            <Field label={T("Task")}><Input name="title" required maxLength={200} /></Field>
            <Field label={T("Due")}><Input type="date" name="due_date" /></Field>
          </AddForm>
        </Card>
      )}

      {tab === "budget" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <Stat label={T("Budget")} value={money(p.budget_total, cur)} />
            <Stat label={T("Committed (booked)")} value={money(s.committed, cur)} />
            <Stat label={T("Estimated (not booked)")} value={money(s.estimated_uncommitted, cur)} />
            <Stat label={T("Paid")} value={money(s.paid, cur)} />
          </div>
          <Card title={T("Budget lines")}>
            <Table T={T} head={[T("Category"), T("Item"), T("Estimate"), ""]} empty={T("No budget lines yet.")}>
              {w.budgetLines.map((b) => (
                <tr key={b.id}><Td>{T(b.category)}</Td><Td>{b.label}{b.booking_id && <> · <Status value="confirmed" label={T("booked")} /></>}</Td><Td>{money(b.estimate, cur)}</Td>
                  <Td className="text-right"><RemoveButton T={T} project={p.id} tab="budget" kind="budget" id={b.id} can={canEdit && !b.booking_id} /></Td></tr>
              ))}
            </Table>
            <AddForm T={T} project={p.id} tab="budget" kind="budget" can={canEdit} currency={cur}>
              <Field label={T("Category")}><Input name="category" required defaultValue={T("Other")} maxLength={60} /></Field>
              <Field label={T("Item")}><Input name="label" required maxLength={120} /></Field>
              <Field label={T("Estimate ({currency})", { currency: cur })}><Input name="estimate" inputMode="decimal" required /></Field>
            </AddForm>
            {w.canManage && (
              <form action={workspaceAction} className="mt-4 flex flex-wrap items-end gap-3">
                <Hidden project={p.id} tab="budget" op="budget_total" /><input type="hidden" name="currency" value={cur} />
                <Field label={T("Total budget ({currency})", { currency: cur })}><Input name="budget_total" inputMode="decimal" defaultValue={String(p.budget_total / 100)} /></Field>
                <Submit variant="secondary">{T("Update total")}</Submit>
              </form>
            )}
          </Card>
        </div>
      )}

      {tab === "vendors" && (
        <div className="space-y-6">
          <Card title={T("Compare quotations")} action={<ButtonLink href={T.L("/discover")} size="sm" variant="secondary">{T("Find professionals")}</ButtonLink>}>
            {w.quotations.length === 0 ? <p className="text-ink-2">{T("Quotations from professionals you contact will line up here so you can compare price, deposit and cancellation terms side by side.")}</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-left text-xs uppercase text-ink-3"><th className="p-2">{T("Professional")}</th><th className="p-2">{T("Total")}</th><th className="p-2">{T("Per guest")}</th><th className="p-2">{T("Deposit")}</th><th className="p-2">{T("Cancellation")}</th><th className="p-2">{T("Valid until")}</th><th className="p-2" /></tr></thead>
                  <tbody className="divide-y divide-line">
                    {w.quotations.map((q) => (
                      <tr key={q.version_id}>
                        <td className="p-2 font-bold">{q.vendor} <span className="font-normal text-ink-3">v{q.version}</span></td>
                        <td className="p-2">{money(q.total, q.currency)}</td>
                        <td className="p-2">{q.guest_count ? money(Math.round(q.total / q.guest_count), q.currency) : "—"}</td>
                        <td className="p-2">{q.deposit_pct}% ({money(Math.round((q.total * q.deposit_pct) / 100), q.currency)})</td>
                        <td className="p-2 capitalize">{T(q.cancellation_policy)}</td>
                        <td className="p-2">{dateOnly(q.valid_until, lc)}</td>
                        <td className="p-2">{q.status === "accepted" ? <Status value="accepted" T={T} /> : <Link className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy" href={`/account/enquiries/${q.enquiry_id}`}>{T("Review & accept")}</Link>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Card title={T("Enquiries")}>
            <Table T={T} head={[T("Professional"), T("Sent"), T("Status"), ""]} empty={T("No enquiries yet — open a professional's page and choose “Request a quote”.")}>
              {w.enquiries.map((e) => <tr key={e.id}><Td>{e.vendor}</Td><Td>{dateOnly(e.created_at, lc)}</Td><Td><Status value={e.status} T={T} /></Td><Td><Link className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy" href={`/account/enquiries/${e.id}`}>{T("Open")}</Link></Td></tr>)}
            </Table>
          </Card>
          <Card title={T("Bookings")}>
            <Table T={T} head={[T("Reference"), T("Professional"), T("Date"), T("Total"), T("Paid"), T("Status")]} empty={T("No bookings yet.")}>
              {w.bookings.map((b) => <tr key={b.id}><Td><Link className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy" href={`/account/bookings/${b.id}`}>{b.reference}</Link></Td><Td>{b.vendor}</Td><Td>{b.service_date ? dateOnly(b.service_date, lc) : "—"}</Td><Td>{money(b.total, b.currency)}</Td><Td>{money(b.amount_paid, b.currency)}</Td><Td><Status value={b.status} T={T} /></Td></tr>)}
            </Table>
          </Card>
        </div>
      )}

      {tab === "payments" && (
        <Card title={T("Payment schedule")}>
          <Table T={T} head={[T("Professional"), T("Instalment"), T("Due"), T("Amount"), ""]} empty={T("Payment schedules appear once a booking is made.")}>
            {w.schedulePayments.map((x) => (
              <tr key={x.id}><Td>{x.vendor}</Td><Td>{T(x.label)}</Td><Td>{dateOnly(x.due_date, lc)}</Td><Td>{money(x.amount, x.currency)}</Td>
                <Td>{x.paid_at ? <Status value="paid" T={T} /> : <Link href={`/account/bookings/${x.booking_id}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Pay")}</Link>}</Td></tr>
            ))}
          </Table>
          <p className="mt-4 text-sm text-ink-3">{T("Payments go through Aisle & Arena and are held until the service is delivered, so you are protected if something goes wrong.")}</p>
        </Card>
      )}

      {tab === "schedule" && (
        <Card title={T("Run of show")}>
          <Table T={T} head={[T("Time"), T("What"), T("Who"), ""]} empty={T("Build the day minute by minute — share it with your professionals.")}>
            {w.schedule.map((x) => <tr key={x.id}><Td className="font-bold">{x.starts_at}</Td><Td>{x.title}</Td><Td>{x.owner}</Td><Td className="text-right"><RemoveButton T={T} project={p.id} tab="schedule" kind="schedule" id={x.id} can={canEdit} /></Td></tr>)}
          </Table>
          <AddForm T={T} project={p.id} tab="schedule" kind="schedule" can={canEdit}>
            <Field label={T("Date & time")}><Input type="datetime-local" name="starts_at" required defaultValue={p.event_date ? `${p.event_date}T14:00` : undefined} /></Field>
            <Field label={T("What happens")}><Input name="title" required maxLength={160} /></Field>
            <Field label={T("Who's responsible")}><Input name="owner" maxLength={80} /></Field>
          </AddForm>
        </Card>
      )}

      {tab === "guests" && (
        <Card title={T("Guests · {n} confirmed", { n: confirmedGuests })}>
          <Table T={T} head={[T("Name"), T("Email"), T("Party"), T("Dietary"), T("RSVP"), ""]} empty={T("Add guests to track RSVPs and dietary needs.")}>
            {w.guests.map((g) => (
              <tr key={g.id}><Td>{g.name}</Td><Td>{g.email ?? "—"}</Td><Td>{g.party_size}</Td><Td>{g.dietary || "—"}</Td>
                <Td>
                  <form action={workspaceAction} className="flex gap-2"><Hidden project={p.id} tab="guests" op="rsvp" id={g.id} />
                    <Select name="rsvp" defaultValue={g.rsvp} disabled={!canEdit} aria-label={T("RSVP for {name}", { name: g.name })} className="!h-8 !py-0">{["pending", "yes", "no", "maybe"].map((r) => <option key={r} value={r}>{T(r)}</option>)}</Select>
                    {canEdit && <Submit variant="secondary" className="!h-8 !px-3 !text-xs">{T("Save")}</Submit>}
                  </form>
                </Td>
                <Td className="text-right"><RemoveButton T={T} project={p.id} tab="guests" kind="guest" id={g.id} can={canEdit} /></Td></tr>
            ))}
          </Table>
          <AddForm T={T} project={p.id} tab="guests" kind="guest" can={canEdit}>
            <Field label={T("Name")}><Input name="name" required maxLength={120} /></Field>
            <Field label={T("Email")}><Input type="email" name="email" /></Field>
            <Field label={T("Party size")}><Input type="number" name="party_size" min={1} max={20} defaultValue={1} /></Field>
            <Field label={T("Dietary")}><Input name="dietary" maxLength={120} /></Field>
          </AddForm>
        </Card>
      )}

      {tab === "documents" && (
        <Card title={T("Documents & contracts")}>
          <Table T={T} head={[T("Title"), T("Link"), T("Note"), ""]} empty={T("Keep links to contracts, floor plans and permits here.")}>
            {w.documents.map((d) => <tr key={d.id}><Td>{d.title}</Td><Td>{d.url ? <a href={d.url} rel="noopener noreferrer nofollow" target="_blank" className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("Open")}</a> : "—"}</Td><Td>{d.note}</Td><Td className="text-right"><RemoveButton T={T} project={p.id} tab="documents" kind="document" id={d.id} can={canEdit} /></Td></tr>)}
          </Table>
          <AddForm T={T} project={p.id} tab="documents" kind="document" can={canEdit}>
            <Field label={T("Title")}><Input name="title" required maxLength={160} /></Field>
            <Field label={T("Link (https://…)")}><Input type="url" name="url" pattern="https://.*" /></Field>
            <Field label={T("Note")}><Input name="note" maxLength={300} /></Field>
          </AddForm>
          <p className="mt-3 text-xs text-ink-3">{T("File uploads arrive with storage integration; for now, store links to your own files.")}</p>
        </Card>
      )}

      {tab === "inspiration" && (
        <Card title={T("Inspiration board")}>
          {w.inspiration.length === 0 ? <p className="text-ink-2">{T("Save ideas, colour palettes and links you love.")}</p> : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {w.inspiration.map((x) => (
                <li key={x.id} className="rounded-xl border border-line p-4">
                  <p className="font-bold">{x.title}</p>{x.note && <p className="mt-1 text-sm text-ink-2">{x.note}</p>}
                  <div className="mt-2 flex items-center justify-between">{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer nofollow" className="text-sm font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{T("View")}</a> : <span />}<RemoveButton T={T} project={p.id} tab="inspiration" kind="inspiration" id={x.id} can={canEdit} /></div>
                </li>
              ))}
            </ul>
          )}
          <AddForm T={T} project={p.id} tab="inspiration" kind="inspiration" can={canEdit}>
            <Field label={T("Idea")}><Input name="title" required maxLength={160} /></Field>
            <Field label={T("Link")}><Input type="url" name="url" /></Field>
            <Field label={T("Note")}><Input name="note" maxLength={300} /></Field>
          </AddForm>
        </Card>
      )}

      {tab === "people" && (
        <Card title={T("People planning with you")}>
          <Table T={T} head={[T("Email"), T("Access"), T("Status")]} empty={T("Invite a partner, parent or planner to help.")}>
            {w.collaborators.map((c) => <tr key={c.invited_email}><Td>{c.invited_email}</Td><Td>{T(c.permission)}</Td><Td>{c.accepted_at ? <Status value="accepted" T={T} /> : <Status value="pending" label={T("invited")} />}</Td></tr>)}
          </Table>
          {w.canManage ? (
            <form action={workspaceAction} className="mt-5 flex flex-wrap items-end gap-3">
              <Hidden project={p.id} tab="people" op="invite" />
              <Field label={T("Email")}><Input type="email" name="email" required /></Field>
              <Field label={T("Access")}><Select name="permission" defaultValue="edit"><option value="view">{T("View only")}</option><option value="edit">{T("Can edit")}</option><option value="manage">{T("Can manage (incl. budget & people)")}</option></Select></Field>
              <Submit>{T("Invite")}</Submit>
            </form>
          ) : <p className="mt-4 text-sm text-ink-3">{T("Only the owner and managers can invite people.")}</p>}
        </Card>
      )}
    </PortalShell>
  );
}
