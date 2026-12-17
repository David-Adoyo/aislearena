import { replyReviewAction } from "@/lib/actions/business";
import { orgReviews } from "@/lib/server/organisations";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, dateOnly, Flash, PortalShell, Stat, Textarea } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export const metadata = { title: "Reviews" };

export default async function Reviews({ params, searchParams }: PageProps<"/[lang]/business/[org]/reviews">) {
  const { org: slug } = await params;
  const { org } = await loadOrg(slug, "vendor", `/business/${slug}/reviews`);
  const rows = (await orgReviews(org.id)).filter((r) => r.status === "published");
  const avg = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;
  return (
    <PortalShell eyebrow={org.name} title="Reviews" nav={businessNav(org.slug, `/business/${org.slug}/reviews`)} subtitle="Only customers with a completed booking can review you. You can reply publicly once.">
      <Flash sp={await searchParams} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2"><Stat label="Reviews" value={rows.length} /><Stat label="Average rating" value={rows.length ? avg.toFixed(1) : "—"} /></div>
      {rows.length === 0 && <Card><p className="text-ink-2">No reviews yet.</p></Card>}
      <div className="space-y-4">{rows.map((r) => (
        <Card key={r.id} title={<span>{"★".repeat(r.rating)}<span className="text-ink-3">{"★".repeat(5 - r.rating)}</span> {r.title}</span>}>
          <p className="whitespace-pre-line text-sm">{r.body}</p><p className="mt-2 text-xs text-ink-3">{dateOnly(r.created_at)}</p>
          {r.reply ? <p className="mt-4 rounded-xl bg-champagne/60 p-3 text-sm"><strong>Your reply:</strong> {r.reply}</p> : (
            <form action={replyReviewAction} className="mt-4 space-y-2"><input type="hidden" name="org" value={org.slug} /><input type="hidden" name="review" value={r.id} />
              <Textarea name="body" rows={2} required maxLength={2000} aria-label="Reply" placeholder="Thank the customer or respond professionally" /><Submit variant="secondary">Reply</Submit></form>
          )}
        </Card>
      ))}</div>
    </PortalShell>
  );
}
