import { reportDecision } from "@/lib/actions/admin";
import { reportQueue } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateOnly, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Reports({ searchParams }: PageProps<"/[lang]/admin/reports">) {
  return (
    <AdminPage path="/admin/reports" title="Reports" roles={["trust_safety", "support"]} sp={await searchParams}>
      {async () => {
        const rows = await reportQueue();
        return <Card><Table head={["Filed", "Type", "Reason", "Detail", ""]} empty="No open reports.">{rows.map((r) => (
          <tr key={r.id}><Td>{dateOnly(r.created_at)}</Td><Td>{r.entity_type}<br /><span className="font-mono text-xs text-ink-3">{r.entity_id}</span></Td><Td>{r.reason}</Td><Td>{r.detail}</Td>
            <Td><form action={reportDecision} className="flex gap-2"><input type="hidden" name="id" value={r.id} /><Submit name="status" value="actioned" className="!h-8 !px-3 !text-xs">Actioned</Submit><Submit name="status" value="dismissed" variant="secondary" className="!h-8 !px-3 !text-xs">Dismiss</Submit></form></Td></tr>
        ))}</Table></Card>;
      }}
    </AdminPage>
  );
}
