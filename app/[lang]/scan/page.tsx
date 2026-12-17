import Link from "next/link";
import { gateStaffEvents } from "@/lib/server/organisations";
import { requireViewer } from "@/lib/server/session";
import { Card, dateTime, SampleTag } from "@/components/app/ui";
import { Container } from "@/components/ui";

export default async function ScanHome() {
  const v = await requireViewer("/scan");
  const events = await gateStaffEvents(v.id);
  return (
    <Container className="py-10">
      <div className="mx-auto max-w-lg">
        <p className="eyebrow mb-2">Gate scanner</p>
        <h1 className="display text-3xl">Choose your event</h1>
        <p className="mt-2 text-sm text-ink-2">Signed in as {v.email}. Only events where you're gate staff are listed.</p>
        <Card className="mt-6">
          {events.length === 0 ? <p className="text-ink-2">You're not gate staff for any upcoming event. Ask the organiser to add your email in their event's “Gates & staff” tab.</p> : (
            <ul className="divide-y divide-line">{events.map((e) => (
              <li key={e.id}><Link href={`/scan/${e.id}`} className="flex items-center justify-between gap-3 py-3"><span><span className="font-bold text-navy">{e.title}</span><SampleTag show={e.is_demo} /><br /><span className="text-sm text-ink-2">{dateTime(e.starts_at)} · {e.venue_name}</span></span><span className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">Open →</span></Link></li>
            ))}</ul>
          )}
        </Card>
      </div>
    </Container>
  );
}
