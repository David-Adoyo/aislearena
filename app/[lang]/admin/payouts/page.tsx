import { approvePayoutAction } from "@/lib/actions/admin";
import { payoutQueue } from "@/lib/server/finance";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateOnly, dateTime, money, Status, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Payouts({ searchParams }: PageProps<"/[lang]/admin/payouts">) {
  return (
    <AdminPage path="/admin/payouts" title="Payout approvals" roles={["finance"]} sp={await searchParams} subtitle="Maker-checker: the requester can never approve; large payouts need two different approvers.">
      {async (uid) => {
        const rows = await payoutQueue();
        return <Card><Table head={["Requested", "Organisation", "To", "Gross", "Tax", "Net", "Status", ""]} empty="No payouts awaiting approval.">{rows.map((p) => {
          const cooling = new Date(p.usable_from) > new Date();
          const mine = p.created_by === uid || p.approved_by === uid;
          return (
            <tr key={p.id}><Td>{dateOnly(p.created_at)}</Td><Td className="font-bold">{p.org}</Td><Td>{p.method === "mpesa" ? "M-Pesa" : "Bank"} · {p.account_name}{cooling && <><br /><span className="text-xs text-warning">Cool-off until {dateTime(p.usable_from)}</span></>}</Td>
              <Td>{money(p.gross, p.currency)}</Td><Td>{money(p.tax_withheld, p.currency)}</Td><Td className="font-bold">{money(p.net, p.currency)}</Td>
              <Td><Status value={p.status} />{p.requires_dual_approval && <><br /><span className="text-xs text-ink-3">{p.approved_by ? "1 of 2 approvals" : "needs 2 approvals"}</span></>}</Td>
              <Td>{p.status === "pending_approval" && !mine && !cooling ? <form action={approvePayoutAction}><input type="hidden" name="id" value={p.id} /><Submit className="!h-8 !px-3 !text-xs" confirm={`Approve ${money(p.net, p.currency)} to ${p.org}?`}>Approve</Submit></form> : <span className="text-xs text-ink-3">{mine ? "You can't approve your own" : cooling ? "Blocked" : ""}</span>}</Td></tr>
          );
        })}</Table></Card>;
      }}
    </AdminPage>
  );
}
