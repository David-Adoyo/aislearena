import { dbConfigured } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/session";
import { offlinePack, publicKeysForScanner } from "@/lib/server/ticketing";
import { asUser, one } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/** Signed offline pack for one event (gate staff only). Conflicts are resolved on sync. */
export async function GET(req: Request) {
  if (!dbConfigured) return Response.json({ error: "not_configured" }, { status: 503 });
  const uid = await currentUserId();
  if (!uid) return Response.json({ error: "sign_in_required" }, { status: 401 });
  const event = new URL(req.url).searchParams.get("event") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(event)) return Response.json({ error: "bad_request" }, { status: 400 });
  const allowed = await asUser(uid, (c) => one<{ ok: boolean }>(c, "select public.is_gate_staff($1) as ok", [event]));
  if (!allowed?.ok) return Response.json({ error: "forbidden" }, { status: 403 });
  const pack = await offlinePack(uid, event);
  return Response.json({ ...pack, publicKeys: publicKeysForScanner() }, { headers: { "Cache-Control": "no-store" } });
}
