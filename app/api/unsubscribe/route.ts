import { unsubscribeByToken } from "@/lib/server/marketing";

export const dynamic = "force-dynamic";

/**
 * One-click unsubscribe (RFC 8058): mail apps POST here from their own "Unsubscribe" button,
 * using the List-Unsubscribe header on every marketing email. A GET (someone opening the link)
 * goes to the confirmation page instead, so link scanners can't unsubscribe anyone.
 */
export async function POST(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const email = await unsubscribeByToken(t);
  return new Response(email ? "Unsubscribed" : "Unknown link", { status: email ? 200 : 404 });
}

export function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  return Response.redirect(new URL(`/unsubscribe?t=${encodeURIComponent(t)}`, req.url), 303);
}
