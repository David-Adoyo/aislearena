import { approveFeeAction, proposeFeeAction } from "@/lib/actions/admin";
import { feeRules } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateOnly, Field, Input, Select, Status, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Fees({ searchParams }: PageProps<"/[lang]/admin/fees">) {
  return (
    <AdminPage path="/admin/fees" title="Fee rules" roles={["finance"]} sp={await searchParams} subtitle="Most specific rule wins: promotion → organisation → category → global. Bookings and orders snapshot the rule they were created under.">
      {async () => {
        const rows = await feeRules();
        return (
          <div className="space-y-6">
            <Card><Table head={["Kind", "Scope", "Rate", "Effective", "Status", ""]}>{rows.map((r) => {
              const pending = !r.approved_by && new Date(r.effective_from).getFullYear() > 9000 || !Number.isFinite(new Date(r.effective_from).getTime());
              return (
                <tr key={r.id}><Td>{r.kind.replace(/_/g, " ")}</Td><Td>{r.scope}{r.scope_value ? `: ${r.scope_value}` : ""}</Td><Td className="font-bold">{(r.pct_bps / 100).toFixed(2)}%</Td>
                  <Td>{pending ? "—" : `${dateOnly(r.effective_from)}${r.effective_to ? ` → ${dateOnly(r.effective_to)}` : ""}`}</Td><Td>{pending ? <Status value="pending_approval" /> : <Status value="live" label="active" />}</Td>
                  <Td>{pending && <form action={approveFeeAction}><input type="hidden" name="id" value={r.id} /><Submit className="!h-8 !px-3 !text-xs">Approve</Submit></form>}</Td></tr>
              );
            })}</Table></Card>
            <Card title="Propose a rule">
              <form action={proposeFeeAction} className="grid items-end gap-3 sm:grid-cols-5">
                <Field label="Kind"><Select name="kind"><option value="service_commission">Service commission</option><option value="ticket_fee">Ticket booking fee</option></Select></Field>
                <Field label="Scope"><Select name="scope"><option value="global">Global</option><option value="category">Category</option><option value="organisation">Organisation</option><option value="promotion">Promotion</option></Select></Field>
                <Field label="Scope value" hint="e.g. founding, wedding-photographers, organisation id"><Input name="scope_value" /></Field>
                <Field label="Rate %"><Input name="pct" inputMode="decimal" required /></Field>
                <Submit>Propose</Submit>
              </form>
            </Card>
          </div>
        );
      }}
    </AdminPage>
  );
}
