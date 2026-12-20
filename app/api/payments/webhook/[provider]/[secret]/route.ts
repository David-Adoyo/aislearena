import { timingSafeEqual } from "node:crypto";
import { dbConfigured } from "@/lib/server/db";
import { handleWebhook } from "@/lib/server/payments";

export const dynamic = "force-dynamic";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Payment provider callbacks. The raw body is stored before anything else; the payment is
 * only marked successful after a status query to the provider (see confirmIntent).
 * M-Pesa callbacks carry no signature, so the URL holds an unguessable secret.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/payments/webhook/[provider]/[secret]">) {
  if (!dbConfigured) return new Response("Not configured", { status: 503 });
  const { provider, secret } = await ctx.params;
  // Paystack signs its webhooks (HMAC-SHA512, checked in the adapter), so its path is fixed.
  const expected = provider === "mpesa" ? process.env.MPESA_CALLBACK_SECRET : provider === "paystack" ? (process.env.PAYSTACK_SECRET_KEY ? "events" : undefined) : provider === "sandbox" ? "sandbox" : undefined;
  if (!expected || !same(secret, expected)) return new Response("Not found", { status: 404 });
  const body = await req.text();
  if (body.length > 64_000) return new Response("Too large", { status: 413 });
  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => { headers[k] = v; });
  const r = await handleWebhook(provider, { headers, body });
  if (provider === "paystack") return new Response(null, { status: r.status });
  // Daraja expects a 200 JSON acknowledgement.
  return Response.json({ ResultCode: r.status === 200 ? 0 : 1, ResultDesc: r.status === 200 ? "Accepted" : "Rejected" }, { status: r.status });
}
