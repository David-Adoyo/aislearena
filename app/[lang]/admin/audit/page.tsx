import { auditLog } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateTime, Table, Td } from "@/components/app/ui";

export default async function Audit({ searchParams }: PageProps<"/[lang]/admin/audit">) {
  return (
    <AdminPage path="/admin/audit" title="Audit log" sp={await searchParams} subtitle="Append-only. The last 200 sensitive actions.">
      {async () => {
        const rows = await auditLog();
        return <Card><Table head={["When", "Who", "Action", "Entity", "Detail"]} empty="No entries.">{rows.map((r) => <tr key={r.id}><Td>{dateTime(r.at)}</Td><Td>{r.actor ?? "system"}</Td><Td className="font-mono text-xs">{r.action}</Td><Td>{r.entity_type}</Td><Td className="max-w-xs break-all font-mono text-xs">{r.detail ? JSON.stringify(r.detail) : ""}</Td></tr>)}</Table></Card>;
      }}
    </AdminPage>
  );
}
