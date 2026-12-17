import { importStatementAction, resolveExceptionAction } from "@/lib/actions/admin";
import { reconExceptions } from "@/lib/server/finance";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, Field, Input, money, Select, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Reconciliation({ searchParams }: PageProps<"/[lang]/admin/reconciliation">) {
  return (
    <AdminPage path="/admin/reconciliation" title="Reconciliation" roles={["finance"]} sp={await searchParams} subtitle="Daily: match the provider statement against platform payments and payouts.">
      {async () => {
        const ex = await reconExceptions();
        return (
          <div className="space-y-6">
            <Card title="Import statement">
              <form action={importStatementAction} className="grid items-end gap-3 sm:grid-cols-4">
                <Field label="Provider"><Select name="provider"><option value="mpesa">M-Pesa</option><option value="sandbox">Sandbox</option><option value="bank">Bank</option></Select></Field>
                <Field label="Statement date"><Input type="date" name="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
                <Field label="CSV file" hint="Columns: reference, amount (minor units), type"><Input type="file" name="file" accept=".csv,text/csv" required /></Field>
                <Submit>Import & match</Submit>
              </form>
            </Card>
            <Card title={`Exceptions · ${ex.length}`}>
              <Table head={["Date", "Provider", "Reference", "Amount", "Problem", ""]} empty="No unresolved exceptions.">{ex.map((x) => (
                <tr key={x.id}><Td>{x.statement_date}</Td><Td>{x.provider}</Td><Td className="font-mono">{x.statement_reference}</Td><Td>{x.amount != null ? money(x.amount, "KES") : "—"}</Td><Td>{x.reason.replace(/_/g, " ")}</Td>
                  <Td><form action={resolveExceptionAction} className="flex gap-2"><input type="hidden" name="id" value={x.id} /><Input name="resolution" required placeholder="Resolution" aria-label="Resolution" className="!h-8" /><Submit className="!h-8 !px-3 !text-xs">Resolve</Submit></form></Td></tr>
              ))}</Table>
            </Card>
          </div>
        );
      }}
    </AdminPage>
  );
}
