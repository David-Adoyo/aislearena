/**
 * Writes Supabase Auth email templates (supabase/templates/*.html) from the same branded
 * layout the app uses, plus a preview page (docs/email-preview.html).
 * Run: npx tsx scripts/build-email-templates.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { contentFor, renderEmailHtml, type EmailContent } from "../modules/email/layout";

const URL_MARK = "https://example.invalid/__confirmation_url__";
const withUrl = (html: string, goVar: string) => html.split(URL_MARK).join(goVar);

const auth = {
  confirmation: {
    url: "{{ .ConfirmationURL }}",
    content: {
      preheader: "Confirm your email to finish setting up your Aisle & Arena account.",
      heading: "Confirm your email",
      paragraphs: ["Welcome to Aisle & Arena — one account for planning events, booking professionals and keeping your tickets.", "Confirm this is your email address to finish setting up your account. You can also enter this code:"],
      code: "{{ .Token }}",
      cta: { label: "Confirm email", url: URL_MARK },
      footnote: "This link and code expire soon and work once. If you didn't create an account, ignore this email.",
    },
  },
  magic_link: {
    url: "{{ .ConfirmationURL }}",
    content: {
      preheader: "Your Aisle & Arena sign-in link and code.",
      heading: "Confirm it's you",
      paragraphs: ["Use the button or this code to finish signing in to Aisle & Arena."],
      code: "{{ .Token }}",
      cta: { label: "Sign in", url: URL_MARK },
      footnote: "We'll never ask for this code by phone or chat. If you didn't request it, ignore this email — nobody can sign in without it.",
    },
  },
  email_change: {
    url: "{{ .ConfirmationURL }}",
    content: {
      preheader: "Confirm the new email address for your Aisle & Arena account.",
      heading: "Confirm your new email",
      paragraphs: ["You asked to change the email on your Aisle & Arena account to {{ .NewEmail }}. Confirm to finish."],
      cta: { label: "Confirm new email", url: URL_MARK },
      footnote: "If you didn't ask for this, contact support straight away.",
    },
  },
  recovery: {
    url: "{{ .ConfirmationURL }}",
    content: {
      preheader: "Get back into your Aisle & Arena account.",
      heading: "Get back into your account",
      paragraphs: ["Use the button below or this code to get back into your account."],
      code: "{{ .Token }}",
      cta: { label: "Continue", url: URL_MARK },
      footnote: "If you didn't ask for this, ignore this email.",
    },
  },
  invite: {
    url: "{{ .ConfirmationURL }}",
    content: {
      preheader: "You've been invited to Aisle & Arena.",
      heading: "You're invited",
      paragraphs: ["You've been invited to join a team on Aisle & Arena. Accept to set up your account."],
      cta: { label: "Accept invitation", url: URL_MARK },
    },
  },
} satisfies Record<string, { content: EmailContent; url: string }>;

mkdirSync("supabase/templates", { recursive: true });
const site = "{{ .SiteURL }}";
for (const [name, t] of Object.entries(auth)) {
  writeFileSync(`supabase/templates/${name}.html`, withUrl(renderEmailHtml(t.content, { siteUrl: site }), t.url));
}

const sample = (c: EmailContent) => renderEmailHtml(c, { siteUrl: "https://aislearena.co.ke" });
const previews = [
  sample({ ...auth.confirmation.content, code: "482913", cta: { label: "Confirm email", url: "https://aislearena.co.ke/sign-in?step=code" } }),
  sample({ preheader: "Booking confirmed", heading: "Booking confirmed", paragraphs: ["Hi Amina,", "Your booking AA-7Q2K with Lens & Light Studio is confirmed.", "Total: KES 85,000 · Paid so far: KES 25,500"], cta: { label: "View booking", url: "https://aislearena.co.ke/account/bookings" } }),
  ...automationPreviews(),
];
writeFileSync("docs/email-preview.html", `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Email previews</title></head><body style="margin:0;background:#eee">${previews.map((h) => `<iframe srcdoc="${h.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" style="display:block;width:640px;height:760px;margin:24px auto;border:0;background:#fff"></iframe>`).join("")}</body></html>`);
console.log("Wrote supabase/templates/*.html and docs/email-preview.html");

/** The automated emails (migration 0027), rendered from their real texts with sample values. */
function automationPreviews() {
  const sql = readFileSync("supabase/migrations/0027_email_automations.sql", "utf8");
  const vars: Record<string, string> = {
    url: "https://aislearena.co.ke/events", unsubscribe: "https://aislearena.co.ke/unsubscribe?t=…", name: "Amina", event: "Sunset Sessions Nairobi",
    when: "Saturday 14 February, 18:00", venue: "Karura Forest Amphitheatre", business: "Lens & Light Studio", customer: "Amina", event_date: " for 14 Feb 2027",
    events: "Coming up:\n• Sunset Sessions Nairobi: Sat 14 Feb, Karura Forest Amphitheatre.\n• Comedy Night Westlands: Fri 20 Feb, The Alchemist.",
    review_line: "How was it? Rate the event from your tickets page: it takes a minute and helps the organiser and other guests.",
  };
  const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "").replace(/''/g, "'").replace(/\\n/g, "\n");
  const out: string[] = [];
  for (const m of sql.matchAll(/\('([a-z_0-9]+\.email)', 'email', '((?:[^']|'')*)',\s*'((?:[^']|'')*)'\)/g)) {
    const [, key = "", subject = "", body = ""] = m;
    out.push(sample(contentFor(key, vars, fill(subject), fill(body))));
  }
  return out;
}
