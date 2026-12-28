import { timingSafeEqual } from "node:crypto";
import { asService, dbConfigured, many } from "@/lib/server/db";
import { autoCompleteDue } from "@/lib/server/bookings";
import { confirmIntent } from "@/lib/server/payments";
import { runReminders } from "@/lib/server/reminders";
import { runAutomations } from "@/lib/server/marketing";

export const dynamic = "force-dynamic";

/**
 * Scheduled sweeper (Vercel Cron or pg_cron): releases expired ticket holds, re-queries
 * payments stuck in "pending" (missed callbacks), auto-completes delivered bookings,
 * sends the day's reminders (events tomorrow, payments due, services coming up) and runs the email
 * automations (welcome series, unfinished checkouts, after-event thanks, onboarding, enquiry nudges, win-back).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (!secret || auth.length !== expected.length || !timingSafeEqual(Buffer.from(auth), Buffer.from(expected))) return new Response("Unauthorised", { status: 401 });
  if (!dbConfigured) return Response.json({ skipped: "no database" });
  const released = await asService((c) => c.query("select public.release_expired_holds() as n").then((r) => r.rows[0]?.n ?? 0));
  const stuck = await asService((c) => many<{ id: string }>(c, "select id from public.payment_intents where status = 'pending' and updated_at < now() - interval '2 minutes' and created_at > now() - interval '2 days' limit 50"));
  const confirmed: Record<string, number> = {};
  for (const s of stuck) { const o = await confirmIntent({ intentId: s.id }); confirmed[o] = (confirmed[o] ?? 0) + 1; }
  await asService((c) => c.query("update public.payment_intents set status = 'timed_out', failure_reason = 'No response from provider' where status in ('pending', 'created') and created_at < now() - interval '2 days'"));
  const completed = await autoCompleteDue();
  const billing = await asService((c) => c.query("select public.sweep_billing() as r").then((r) => r.rows[0]?.r ?? {}));
  // Reminders never block the rest of the sweep (e.g. before their database change is applied).
  const reminders = await runReminders().catch((e: Error) => ({ error: e.message.slice(0, 200) }));
  const automations = await runAutomations().catch((e: Error) => ({ error: e.message.slice(0, 200) }));
  return Response.json({ released, requeried: stuck.length, confirmed, completed, billing, reminders, automations });
}
