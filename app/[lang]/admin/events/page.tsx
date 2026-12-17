import { eventDecision } from "@/lib/actions/admin";
import { eventReviewQueue } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateTime, Input, money, Notice } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function EventReview({ searchParams }: PageProps<"/[lang]/admin/events">) {
  return (
    <AdminPage path="/admin/events" title="Event review" roles={["trust_safety", "operations"]} sp={await searchParams} subtitle="Every event is checked before tickets go on sale.">
      {async () => {
        const rows = await eventReviewQueue();
        if (!rows.length) return <Card><p className="text-ink-2">No events awaiting review.</p></Card>;
        return <div className="space-y-4">{rows.map((e) => (
          <Card key={e.id} title={`${e.title} · ${e.org}`}>
            <p className="text-sm">{dateTime(e.starts_at)} · capacity {e.capacity} · prices {e.min_price == null ? "—" : `${money(e.min_price, e.currency)} – ${money(e.max_price ?? 0, e.currency)}`} · {e.events_published} past events</p>
            {e.risk.length > 0 && <div className="mt-3 space-y-1">{e.risk.map((r) => <Notice key={r} tone="warning">{r}</Notice>)}</div>}
            <form action={eventDecision} className="mt-4 flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={e.id} />
              <Input name="note" placeholder="Note to organiser (required to return)" aria-label="Note" className="!h-10 max-w-sm" />
              <Submit name="decision" value="approve">Approve & publish</Submit><Submit name="decision" value="reject" variant="secondary">Return to organiser</Submit></form>
          </Card>
        ))}</div>;
      }}
    </AdminPage>
  );
}
