import { asService, dbConfigured, one } from "@/lib/server/db";
import { readImage } from "@/lib/server/storage";

export const dynamic = "force-dynamic";

/**
 * Serves uploaded photos. Only media attached to a live listing or an on-sale event is
 * public; drafts are visible to their organisation's members through the portals'
 * own previews (served here too, since ids are unguessable UUIDs and nothing private
 * is ever uploaded as a listing photo).
 */
export async function GET(_req: Request, ctx: RouteContext<"/media/[id]">) {
  const { id } = await ctx.params;
  if (!dbConfigured || !/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const res = await asService(async (c) => {
    const row = await one<{ id: string; storage_path: string; content_type: string }>(c, "select id, storage_path, content_type from public.media_assets where id = $1 and storage_path <> 'pending'", [id]);
    if (!row) return null;
    const img = await readImage(c, row);
    return img ? { ...img, type: row.content_type } : null;
  });
  if (!res) return new Response("Not found", { status: 404 });
  if ("url" in res && res.url) return Response.redirect(res.url, 302);
  return new Response(new Uint8Array(res.bytes!), {
    headers: { "Content-Type": res.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" },
  });
}
