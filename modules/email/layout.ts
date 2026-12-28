import { ticketTheme } from "../../lib/ticket-theme";
/**
 * Branded HTML email (navy #0E1A3B + saffron gold #F6B72F on #FFFEFD). Table layout with
 * inline styles so it renders in Gmail, Outlook and Apple Mail; every email also keeps
 * its plain-text body. Variables are HTML-escaped; URLs must be http(s).
 */

export type EmailContent = {
  preheader: string;
  heading: string;
  paragraphs: string[];
  /** A one-time code shown large (sign-in / email confirmation). */
  code?: string;
  cta?: { label: string; url: string };
  footnote?: string;
  /** An event card in the organiser's ticket colours (tickets emails). Colours are pre-resolved for contrast. */
  eventCard?: { title: string; when: string; venue: string; message: string; bg: string; fg: string; muted: string; accent: string; logoUrl?: string };
};

const NAVY = "#0E1A3B";
const APRICOT = "#f6b72f";
const GROUND = "#FFFEFD";
const INK = "#434B69";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? esc(u) : "#");
const font = "font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif";

export function renderEmailHtml(c: EmailContent, opts: { siteUrl?: string; address?: string } = {}) {
  const site = opts.siteUrl ?? "https://aislearena.co.ke";
  const para = c.paragraphs.map((p) => `<p style="margin:0 0 16px;${font};font-size:16px;line-height:1.6;color:${NAVY}">${esc(p)}</p>`).join("");
  const code = c.code
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="background:${APRICOT};border-radius:12px;padding:18px 28px;${font};font-size:34px;font-weight:800;letter-spacing:10px;color:${NAVY}">${esc(c.code)}</td></tr></table>`
    : "";
  const cta = c.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="background:${NAVY};border-radius:12px"><a href="${safeUrl(c.cta.url)}" style="display:inline-block;padding:15px 28px;${font};font-size:14px;font-weight:800;letter-spacing:0.5px;text-transform:uppercase;color:${APRICOT};text-decoration:none">${esc(c.cta.label)}</a></td></tr></table>
       <p style="margin:0 0 16px;${font};font-size:13px;line-height:1.5;color:${INK}">Button not working? Paste this link into your browser:<br><a href="${safeUrl(c.cta.url)}" style="color:${NAVY};word-break:break-all">${esc(c.cta.url)}</a></p>`
    : "";
  const ec = c.eventCard;
  const card = ec
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;border-radius:14px;overflow:hidden"><tr><td style="background:${esc(ec.bg)};padding:20px 22px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:top">
          <p style="margin:0;${font};font-size:20px;font-weight:800;line-height:1.25;color:${esc(ec.fg)}">${esc(ec.title)}</p>
          <p style="margin:6px 0 0;${font};font-size:14px;line-height:1.5;color:${esc(ec.muted)}">${esc(ec.when)}<br>${esc(ec.venue)}</p>
          ${ec.message ? `<p style="margin:10px 0 0;${font};font-size:14px;font-weight:700;line-height:1.5;color:${esc(ec.fg)}">${esc(ec.message)}</p>` : ""}
        </td>${ec.logoUrl ? `<td style="vertical-align:top;width:64px;padding-left:12px"><img src="${safeUrl(ec.logoUrl)}" width="56" height="56" alt="" style="display:block;width:56px;height:56px;object-fit:contain;background:#FFFFFF;border-radius:10px;padding:4px"></td>` : ""}</tr></table>
      </td></tr><tr><td style="background:${esc(ec.accent)};height:8px;line-height:8px;font-size:0">&nbsp;</td></tr></table>`
    : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(c.heading)}</title></head>
<body style="margin:0;padding:0;background:${GROUND}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${GROUND}"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td style="background:${NAVY};border-radius:20px 20px 0 0;padding:26px 32px">
      <a href="${esc(site)}" style="${font};font-size:20px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#FFFFFF;text-decoration:none">Aisle <span style="color:${APRICOT}">&amp;</span> Arena</a>
    </td></tr>
    <tr><td style="background:${APRICOT};height:6px;line-height:6px;font-size:0">&nbsp;</td></tr>
    <tr><td style="background:#FFFFFF;border:1px solid #f3dc9c;border-top:0;border-radius:0 0 20px 20px;padding:36px 32px 28px">
      <h1 style="margin:0 0 20px;${font};font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-0.3px;color:${NAVY}">${esc(c.heading)}</h1>
      ${para}${card}${code}${cta}
      ${c.footnote ? `<p style="margin:16px 0 0;padding-top:16px;border-top:1px solid #f3dc9c;${font};font-size:13px;line-height:1.5;color:${INK}">${esc(c.footnote)}</p>` : ""}
    </td></tr>
    <tr><td style="padding:22px 8px;text-align:center;${font};font-size:12px;line-height:1.6;color:${INK}">
      Aisle &amp; Arena — plan events, book professionals, sell tickets.<br>
      ${opts.address ? esc(opts.address) + "<br>" : ""}<a href="${esc(site)}/legal/privacy" style="color:${NAVY}">Privacy</a> · <a href="${esc(site)}/help" style="color:${NAVY}">Help</a>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

/** Map a notification template + its rendered text to branded email content. */
export function contentFor(key: string, vars: Record<string, string | number | null | undefined>, subject: string, text: string): EmailContent {
  const v = (k: string) => (vars[k] == null ? "" : String(vars[k]));
  const url = v("url");
  switch (key) {
    case "sign_in_code.email":
    case "email_confirmation.email":
      return {
        preheader: `Your code is ${v("code")}. It expires in 10 minutes.`,
        heading: key === "sign_in_code.email" ? "Confirm it's you" : "Confirm your email",
        paragraphs: [key === "sign_in_code.email" ? "Use this code to finish signing in to Aisle & Arena." : "Welcome to Aisle & Arena. Enter this code to confirm your email address and finish setting up your account."],
        code: v("code"),
        cta: url ? { label: "Confirm email", url } : undefined,
        footnote: "The code expires in 10 minutes and works once. We'll never ask for it by phone or chat. If you didn't request it, you can ignore this email — nobody can sign in without the code.",
      };
    case "booking_confirmed.email":
      return { preheader: subject, heading: "Booking confirmed", paragraphs: text.split(/\n\n/).slice(0, -2).flatMap((p) => p.split("\n")).filter(Boolean), cta: url ? { label: "View booking", url } : undefined };
    case "tickets_issued.email": {
      const th = ticketTheme(vars.brand_bg as string | null, vars.brand_accent as string | null);
      return {
        preheader: subject, heading: "You're going", paragraphs: [`Hi ${v("name")},`, `Your order ${v("reference")} for ${v("event")} is confirmed. Your tickets are in your account — show the QR code at the gate.`],
        eventCard: v("when") ? { title: v("event"), when: v("when"), venue: v("venue"), message: v("brand_message"), bg: th.bg, fg: th.fg, muted: th.fg === "#ffffff" ? "#E7E9F0" : th.fg, accent: th.accent, logoUrl: v("brand_logo") || undefined } : undefined,
        cta: url ? { label: "View my tickets", url } : undefined,
      };
    }
    case "event_reminder.email":
    case "payment_due.email":
    case "booking_upcoming.email":
    case "booking_upcoming_vendor.email": {
      const label = { "event_reminder.email": "View my tickets", "payment_due.email": "Pay now", "booking_upcoming.email": "View booking", "booking_upcoming_vendor.email": "View booking" }[key];
      const heading = { "event_reminder.email": "See you tomorrow", "payment_due.email": "A payment is due", "booking_upcoming.email": "Coming up soon", "booking_upcoming_vendor.email": "Coming up soon" }[key];
      return {
        preheader: subject, heading,
        paragraphs: text.split(/\n+/).filter((l) => l && !l.includes(url || "\u0000") && l !== "— Aisle & Arena"),
        cta: url ? { label, url } : undefined,
        footnote: `You're getting this because reminders are on in your account. Change them any time: ${(process.env.APP_URL ?? "").replace(/\/$/, "")}/account/notifications`,
      };
    }
    default: {
      const auto = AUTOMATIONS[key];
      if (auto) {
        const unsub = v("unsubscribe");
        const site = (process.env.APP_URL ?? "").replace(/\/$/, "");
        return {
          preheader: subject, heading: auto.heading,
          // Body lines without the bare links (the button and footnote carry them).
          paragraphs: text.split(/\n+/).filter((l) => l && !(url && l.endsWith(url)) && !(unsub && l.includes(unsub))),
          cta: url ? { label: auto.cta, url } : undefined,
          footnote: auto.marketing
            ? `You're getting this because you signed up for news from Aisle & Arena. Unsubscribe with one click: ${unsub}`
            : `You're getting this because of your Aisle & Arena account. Change which emails you get: ${site}/account/notifications`,
        };
      }
      return { preheader: subject, heading: subject, paragraphs: text.split(/\n+/).filter((l) => l && !l.includes(url || "\u0000")), cta: url ? { label: "Open", url } : undefined };
    }
  }
}

/** Automated emails (lib/server/marketing.ts): heading, button, and whether it is marketing (needs consent, carries an unsubscribe link). */
export const AUTOMATIONS: Record<string, { heading: string; cta: string; marketing: boolean }> = {
  "welcome_1.email": { heading: "Karibu", cta: "Explore Aisle & Arena", marketing: true },
  "welcome_2.email": { heading: "Start with a plan", cta: "Start planning", marketing: true },
  "welcome_3.email": { heading: "What's on in Kenya", cta: "See what's on", marketing: true },
  "winback.email": { heading: "Here's what's on", cta: "See what's on", marketing: true },
  "checkout_abandoned.email": { heading: "Still want to go?", cta: "Get tickets", marketing: false },
  "event_followup.email": { heading: "Thanks for coming", cta: "See the event page", marketing: false },
  "organiser_onboarding_1.email": { heading: "Your first event", cta: "Create your first event", marketing: false },
  "organiser_onboarding_2.email": { heading: "Need a hand?", cta: "Create an event", marketing: false },
  "vendor_onboarding_1.email": { heading: "Finish your profile", cta: "Finish your profile", marketing: false },
  "vendor_onboarding_2.email": { heading: "You're not live yet", cta: "Finish your profile", marketing: false },
  "enquiry_nudge.email": { heading: "A customer is waiting", cta: "Reply now", marketing: false },
};
