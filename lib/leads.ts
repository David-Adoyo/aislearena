import "server-only";

/**
 * Lead sink for public forms (newsletter, enquiries, applications).
 * Operational when RESEND_API_KEY and LEADS_INBOX are set; otherwise it logs on the
 * server (local/preview only) — see /docs/integrations.md. Stage 2+ replaces this
 * with database writes (enquiries table, consents) behind the same function.
 */
export async function deliverLead(kind: string, data: Record<string, unknown>): Promise<{ ok: boolean; mode: "email" | "log" }> {
  const key = process.env.RESEND_API_KEY;
  const inbox = process.env.LEADS_INBOX;
  if (!key || !inbox) {
    console.info(`[lead:${kind}]`, JSON.stringify(data));
    return { ok: true, mode: "log" };
  }
  const rows = Object.entries(data)
    .map(([k, v]) => `<tr><th align="left" style="padding:4px 12px 4px 0">${esc(k)}</th><td>${esc(String(v ?? ""))}</td></tr>`)
    .join("");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.LEADS_FROM ?? "Aisle & Arena <noreply@aisleandarena.com>",
      to: [inbox],
      subject: `New ${kind} — Aisle & Arena`,
      html: `<table>${rows}</table>`,
    }),
  });
  return { ok: res.ok, mode: "email" };
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
