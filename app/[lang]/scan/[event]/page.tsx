import { notFound } from "next/navigation";
import { eventGates, gateStaffEvents } from "@/lib/server/organisations";
import { requireViewer } from "@/lib/server/session";
import { Scanner } from "@/components/app/scanner";

export default async function ScanEvent({ params }: PageProps<"/[lang]/scan/[event]">) {
  const { event } = await params;
  const v = await requireViewer(`/scan/${event}`);
  const e = (await gateStaffEvents(v.id)).find((x) => x.id === event);
  if (!e) notFound();
  const gates = await eventGates(v.id, event);
  return <Scanner eventId={e.id} title={e.title} gates={gates} demo={e.is_demo} />;
}
