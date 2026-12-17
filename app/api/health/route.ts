import { asService, dbConfigured, one } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/** Liveness + database check for uptime monitors. Reveals no data. */
export async function GET() {
  if (!dbConfigured) return Response.json({ ok: true, database: "not_configured" });
  const started = Date.now();
  try {
    await asService((c) => one(c, "select 1"));
    return Response.json({ ok: true, database: "ok", ms: Date.now() - started });
  } catch {
    return Response.json({ ok: false, database: "unreachable" }, { status: 503 });
  }
}
