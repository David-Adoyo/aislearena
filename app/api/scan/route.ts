import { dbConfigured } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/session";
import { lookupTickets, manualCheckIn, scanToken } from "@/lib/server/ticketing";

export const dynamic = "force-dynamic";
const isUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/.test(s);

/** Gate scanning. Gate-staff permission is enforced in the database (check_in_ticket / RLS). */
export async function POST(req: Request) {
  if (!dbConfigured) return Response.json({ error: "not_configured" }, { status: 503 });
  const uid = await currentUserId();
  if (!uid) return Response.json({ error: "sign_in_required" }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { action?: string; event?: string; token?: string; gate?: string; device?: string; q?: string; ticket?: string } | null;
  if (!b || !isUuid(b.event)) return Response.json({ error: "bad_request" }, { status: 400 });
  const gate = isUuid(b.gate) ? b.gate : null;
  const device = isUuid(b.device) ? b.device : null;
  try {
    if (b.action === "lookup") {
      if (!b.q || b.q.trim().length < 2) return Response.json({ results: [] });
      return Response.json({ results: await lookupTickets(uid, b.event, b.q.slice(0, 80)) });
    }
    if (b.action === "manual") {
      if (!isUuid(b.ticket)) return Response.json({ error: "bad_request" }, { status: 400 });
      return Response.json(await manualCheckIn(uid, b.event, b.ticket, gate));
    }
    if (typeof b.token !== "string" || b.token.length > 2000) return Response.json({ error: "bad_request" }, { status: 400 });
    return Response.json(await scanToken(uid, b.event, b.token.trim(), gate, device));
  } catch (e) {
    const msg = (e as Error).message;
    if (/not authoris|permission|not allowed/i.test(msg)) return Response.json({ accepted: false, reason: "not_authorised" }, { status: 403 });
    return Response.json({ accepted: false, reason: "error" }, { status: 500 });
  }
}
