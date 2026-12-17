import { verificationDecision } from "@/lib/actions/admin";
import { verificationQueue } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateOnly, Input, Status } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Verification({ searchParams }: PageProps<"/[lang]/admin/verification">) {
  return (
    <AdminPage path="/admin/verification" title="Verification queue" roles={["trust_safety", "operations"]} sp={await searchParams}>
      {async () => {
        const rows = await verificationQueue();
        if (!rows.length) return <Card><p className="text-ink-2">Queue is empty.</p></Card>;
        return <div className="space-y-4">{rows.map((r) => (
          <Card key={r.id} title={<span className="flex items-center gap-2">{r.org} · <span className="capitalize">{r.level}</span> <Status value={r.status} /></span>}>
            <p className="whitespace-pre-line text-sm">{r.notes}</p><p className="mt-1 text-xs text-ink-3">Submitted {dateOnly(r.created_at)}</p>
            <form action={verificationDecision} className="mt-4 flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={r.id} />
              <Input name="reason" placeholder="Reason (required to reject)" aria-label="Reason" className="!h-10 max-w-sm" />
              <Submit name="decision" value="approve">Approve</Submit><Submit name="decision" value="reject" variant="secondary">Reject</Submit></form>
          </Card>
        ))}</div>;
      }}
    </AdminPage>
  );
}
