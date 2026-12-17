import { dbConfigured } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/session";
import { offlinePack, publicKeysForScanner } from "@/lib/server/ticketing";

export const dynamic = "force-dynamic";
const isUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/.test(s);

/** Signed offline pack for one event and device (gate staff only). Conflicts are resolved on sync. */
export async function GET(req: Request) {
  if (!dbConfigured) return Response.json({ error: "not_configured" }, { status: 503 });
  const uid = await currentUserId();
  if (!uid) return Response.json({ error: "sign_in_required" }, { status: 401 });
  const url = new URL(req.url);
  const event = url.searchParams.get("event");
  const device = url.searchParams.get("device");
  if (!isUuid(event)) return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    const pack = await offlinePack(uid, event, isUuid(device) ? device : null, (url.searchParams.get("label") ?? "").slice(0, 60));
    return Response.json({ ...pack, publicKeys: publicKeysForScanner() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (/not authoris/i.test((e as Error).message)) return Response.json({ error: "forbidden" }, { status: 403 });
    throw e;
  }
}
