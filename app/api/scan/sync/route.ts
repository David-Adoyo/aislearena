import { dbConfigured } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/session";
import { syncOfflineScans, type OfflineSyncScan } from "@/lib/server/ticketing";

export const dynamic = "force-dynamic";
const isUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/.test(s);

/** Upload scans admitted while offline. Idempotent per device sequence number. */
export async function POST(req: Request) {
  if (!dbConfigured) return Response.json({ error: "not_configured" }, { status: 503 });
  const uid = await currentUserId();
  if (!uid) return Response.json({ error: "sign_in_required" }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { event?: string; device?: string; scans?: unknown[] } | null;
  if (!b || !isUuid(b.event) || !isUuid(b.device) || !Array.isArray(b.scans) || b.scans.length > 5000) return Response.json({ error: "bad_request" }, { status: 400 });
  const scans: OfflineSyncScan[] = [];
  for (const raw of b.scans) {
    const s = raw as Record<string, unknown>;
    if (!isUuid(s.ticketId) || !Number.isInteger(s.version) || !Number.isInteger(s.deviceSeq) || typeof s.deviceTime !== "string" || Number.isNaN(Date.parse(s.deviceTime))) {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    scans.push({ ticketId: s.ticketId, version: s.version as number, deviceSeq: s.deviceSeq as number, deviceTime: new Date(s.deviceTime).toISOString(), gateId: isUuid(s.gateId) ? s.gateId : null });
  }
  try {
    return Response.json(await syncOfflineScans(uid, b.event, b.device, scans));
  } catch (e) {
    const msg = (e as Error).message;
    if (/not authoris|unknown or revoked device/i.test(msg)) return Response.json({ error: "forbidden" }, { status: 403 });
    throw e;
  }
}
