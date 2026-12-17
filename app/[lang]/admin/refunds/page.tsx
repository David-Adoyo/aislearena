import { processRefundAction } from "@/lib/actions/admin";
import { refundQueue } from "@/lib/server/finance";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateOnly, money, Status, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Refunds({ searchParams }: PageProps<"/[lang]/admin/refunds">) {
  return (
    <AdminPage path="/admin/refunds" title="Refunds" roles={["finance", "support"]} sp={await searchParams} subtitle="Refunds go back to the original payment method. Large refunds need a second person.">
      {async (uid) => {
        const rows = await refundQueue();
        return <Card><Table head={["Requested", "For", "Amount", "Fee refunded", "Reason", "Status", ""]} empty="No refunds waiting.">{rows.map((r) => (
          <tr key={r.id}><Td>{dateOnly(r.created_at)}</Td><Td>{r.target}</Td><Td className="font-bold">{money(r.amount, r.currency)}</Td><Td>{money(r.fee_refunded, r.currency)}</Td><Td>{r.reason}</Td><Td><Status value={r.status} /></Td>
            <Td>{r.status === "awaiting_approval" && r.requested_by === uid ? <span className="text-xs text-ink-3">Needs another approver</span> : <form action={processRefundAction}><input type="hidden" name="id" value={r.id} /><Submit className="!h-8 !px-3 !text-xs" confirm={`Refund ${money(r.amount + r.fee_refunded, r.currency)}?`}>Process</Submit></form>}</Td></tr>
        ))}</Table></Card>;
      }}
    </AdminPage>
  );
}
