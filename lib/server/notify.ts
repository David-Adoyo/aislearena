import "server-only";
import { render } from "@/modules/notifications/render";
import { contentFor, renderEmailHtml } from "@/modules/email/layout";
import { asService, dbConfigured, one } from "./db";

/**
 * Notification engine (masterplan D5): template → channel → delivery log.
 * Email is sent through Resend when RESEND_API_KEY is set (implemented, untested with a
 * real key); otherwise the message is logged and marked "skipped". SMS goes through
 * Africa's Talking when AT_USERNAME and AT_API_KEY are set ({{SMS_PROVIDER}};
 * implemented, untested with a live account); otherwise it is logged only.
 */
export async function sendNotification(p: { to: string; userId?: string | null; templateKey: string; vars: Record<string, string | number | null | undefined>; headers?: Record<string, string> }) {
  if (!dbConfigured) return { status: "skipped" as const };
  const tpl = await asService((c) => one<{ channel: string; subject: string; body: string }>(c, "select channel, subject, body from public.notification_templates where key = $1", [p.templateKey]));
  if (!tpl) throw new Error(`Unknown template ${p.templateKey}`);
  const subject = render(tpl.subject, p.vars);
  const body = render(tpl.body, p.vars);
  let status: "sent" | "failed" | "skipped" = "skipped";
  let providerRef: string | null = null;
  let error: string | null = null;
  if (tpl.channel === "email" && process.env.RESEND_API_KEY) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Aisle & Arena <hello@aislearena.co.ke>", to: [p.to], subject, text: body, html: renderEmailHtml(contentFor(p.templateKey, p.vars, subject, body), { siteUrl: process.env.APP_URL }), ...(p.headers ? { headers: p.headers } : {}) }),
      });
      const j = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
      status = r.ok ? "sent" : "failed";
      providerRef = j.id ?? null;
      error = r.ok ? null : (j.message ?? `HTTP ${r.status}`);
    } catch (e) {
      status = "failed";
      error = (e as Error).message;
    }
  } else if (tpl.channel === "sms" && process.env.AT_USERNAME && process.env.AT_API_KEY) {
    try {
      const base = process.env.AT_USERNAME === "sandbox" ? "https://api.sandbox.africastalking.com" : "https://api.africastalking.com";
      const form = new URLSearchParams({ username: process.env.AT_USERNAME, to: p.to, message: body });
      if (process.env.AT_SENDER_ID) form.set("from", process.env.AT_SENDER_ID);
      const r = await fetch(`${base}/version1/messaging`, { method: "POST", headers: { apiKey: process.env.AT_API_KEY, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body: form });
      const j = (await r.json().catch(() => ({}))) as { SMSMessageData?: { Recipients?: { status?: string; messageId?: string }[] } };
      const rec = j.SMSMessageData?.Recipients?.[0];
      status = r.ok && rec?.status === "Success" ? "sent" : "failed";
      providerRef = rec?.messageId ?? null;
      error = status === "sent" ? null : (rec?.status ?? `HTTP ${r.status}`);
    } catch (e) {
      status = "failed";
      error = (e as Error).message;
    }
  } else if (process.env.APP_ENVIRONMENT !== "production") {
    console.info(`[notify:${p.templateKey}] to=${p.to.replace(/(.).+(@.+)/, "$1***$2").replace(/^(\+\d{3})\d+(\d{2})$/, "$1***$2")} ${subject}`);
  }
  await asService((c) =>
    c.query(
      `insert into public.notifications (user_id, to_address, template_key, channel, subject, body, status, attempts, provider_reference, error, sent_at)
       values ($1, $2, $3, $4, $5, $6, $7, 1, $8, $9, case when $7 = 'sent' then now() end)`,
      [p.userId ?? null, p.to, p.templateKey, tpl.channel, subject, p.templateKey.startsWith("sign_in_code") ? "[redacted]" : body, status, providerRef, error],
    ),
  );
  return { status };
}
