/** Template rendering and messaging safety helpers (masterplan D5). */

export function render(template: string, vars: Record<string, string | number | null | undefined>) {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_, k: string) => {
    const v = vars[k];
    return v === null || v === undefined ? "" : String(v);
  }).replace(/\\n/g, "\n");
}

/** Missing variables in a template — shown as a warning in the admin preview. */
export function missingVars(template: string, vars: Record<string, unknown>) {
  return [...template.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/g)].map((m) => m[1]!).filter((k) => vars[k] === undefined);
}

const phone = /(?:\+?\d[\s-]?){9,14}\d/;
const email = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

/** Contact details before a booking exists trigger a gentle payment-protection notice. */
export function detectContactDetails(body: string) {
  return phone.test(body) || email.test(body);
}

export function inQuietHours(now: Date, start?: string | null, end?: string | null) {
  if (!start || !end) return false;
  const m = now.getHours() * 60 + now.getMinutes();
  const toM = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const a = toM(start);
  const b = toM(end);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
