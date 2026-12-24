/** Month grids for availability calendars. Dates are plain calendar days ("YYYY-MM-DD"), no time zone. */

export type DayState = "available" | "booked" | "blocked" | "tentative";

export function isoDay(y: number, m: number, d: number) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Parses "YYYY-MM"; anything else falls back to the month of `today`. */
export function parseMonth(raw: string | undefined, today: string): { y: number; m: number } {
  const v = /^(\d{4})-(\d{2})$/.exec(raw ?? "");
  const y = Number(v?.[1]), m = Number(v?.[2]);
  if (v && m >= 1 && m <= 12 && y >= 2000 && y <= 2100) return { y, m };
  return { y: +today.slice(0, 4), m: +today.slice(5, 7) };
}

export function shiftMonth(y: number, m: number, by: number) {
  const i = y * 12 + (m - 1) + by;
  return { y: Math.floor(i / 12), m: (i % 12) + 1 };
}

export const monthKey = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;

/** Weeks of a month, Monday first; days outside the month are null. */
export function monthGrid(y: number, m: number): (string | null)[][] {
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => isoDay(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

export function monthRange(y: number, m: number) {
  return { from: isoDay(y, m, 1), to: isoDay(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()) };
}

/** Every day from `from` to `to` inclusive; null if the range is backwards, invalid or longer than `max` days. */
export function daysBetween(from: string, to: string, max = 92): string[] | null {
  const a = Date.parse(`${from}T00:00:00Z`), b = Date.parse(`${to}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  const n = Math.round((b - a) / 86400000) + 1;
  if (n > max) return null;
  return Array.from({ length: n }, (_, i) => new Date(a + i * 86400000).toISOString().slice(0, 10));
}

/** Today's date in a time zone, as "YYYY-MM-DD". */
export function todayIn(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
