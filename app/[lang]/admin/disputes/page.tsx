import { disputeDecision } from "@/lib/actions/admin";
import { disputeQueue } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateOnly, Input, money, Status } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Disputes({ searchParams }: PageProps<"/[lang]/admin/disputes">) {
  return (
    <AdminPage path="/admin/disputes" title="Disputes" roles={["trust_safety", "operations", "support"]} sp={await searchParams} subtitle="Payouts for the professional are frozen while a dispute is open.">
      {async () => {
        const rows = await disputeQueue();
        if (!rows.length) return <Card><p className="text-ink-2">No open disputes.</p></Card>;
        return <div className="space-y-4">{rows.map((d) => (
          <Card key={d.id} title={<span className="flex items-center gap-2">{d.org}{d.reference ? ` · ${d.reference}` : ""} <Status value={d.status} /></span>}>
            <p className="whitespace-pre-line text-sm">{d.reason}</p>
            <p className="mt-1 text-xs text-ink-3">Opened {dateOnly(d.created_at)}{d.total != null && d.currency ? ` · booking total ${money(d.total, d.currency)}` : ""}</p>
            <form action={disputeDecision} className="mt-4 flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={d.id} />
              <Input name="note" required placeholder="Decision reasoning" aria-label="Decision reasoning" className="!h-10 max-w-sm" />
              <Submit name="outcome" value="resolved_customer" confirm="Resolve for the customer and queue a full refund?">Customer wins (refund)</Submit>
              <Submit name="outcome" value="resolved_vendor" variant="secondary" confirm="Resolve for the professional?">Professional wins</Submit></form>
          </Card>
        ))}</div>;
      }}
    </AdminPage>
  );
}
