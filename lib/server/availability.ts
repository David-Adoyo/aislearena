import "server-only";
import { asService, asUser, dbConfigured, many } from "@/lib/server/db";
import type { DayState } from "@/lib/calendar";

export type CalendarDay = { state: DayState; note?: string; bookings: { reference: string; status: string }[] };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** The business's own view: bookings with references, plus blocked and tentative days with notes. */
export async function orgCalendar(uid: string, orgId: string, from: string, to: string): Promise<Record<string, CalendarDay>> {
  if (!ISO.test(from) || !ISO.test(to)) return {};
  return asUser(uid, async (c) => {
    const [bookings, blocks] = await Promise.all([
      many<{ day: string; reference: string; status: string }>(c, `select service_date::text as day, reference, status::text from public.bookings
          where organisation_id = $1 and service_date between $2 and $3 and status in ('pending_payment', 'confirmed', 'in_service', 'completed')
          order by reference`, [orgId, from, to]),
      many<{ day: string; kind: "blocked" | "tentative"; note: string }>(c, `select day::text, kind, note from public.availability_blocks
          where organisation_id = $1 and day between $2 and $3`, [orgId, from, to]),
    ]);
    const out: Record<string, CalendarDay> = {};
    for (const b of blocks) out[b.day] = { state: b.kind, note: b.note || undefined, bookings: [] };
    for (const b of bookings) {
      const d = (out[b.day] ??= { state: "available", bookings: [] });
      d.bookings.push({ reference: b.reference, status: b.status });
      if (b.status !== "pending_payment") d.state = "booked";
    }
    return out;
  });
}

/** Marks days as blocked, tentative or available again. Team members only (enforced by row security). */
export async function setDays(uid: string, orgId: string, days: string[], state: "available" | "blocked" | "tentative", note: string) {
  if (days.length === 0 || days.some((d) => !ISO.test(d))) return { ok: false as const, message: "Choose valid dates." };
  const clean = note.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 200);
  return asUser(uid, async (c) => {
    const allowed = await many<{ ok: boolean }>(c, "select public.is_org_member($1, array['owner','admin','staff']::public.member_role[]) as ok", [orgId]);
    if (!allowed[0]?.ok) return { ok: false as const, message: "Only the business's owner, admins and staff can change the calendar." };
    if (state === "available") {
      await c.query("delete from public.availability_blocks where organisation_id = $1 and day = any($2::date[])", [orgId, days]);
    } else {
      await c.query(`insert into public.availability_blocks (organisation_id, day, kind, note, created_by)
                     select $1, d, $3, $4, auth.uid() from unnest($2::date[]) d
                     on conflict (organisation_id, day) do update set kind = excluded.kind, note = excluded.note`, [orgId, days, state, clean]);
    }
    return { ok: true as const };
  });
}

/** Public view: busy days only, no details. Empty when the database isn't configured. */
export async function publicBusyDays(orgSlug: string, from: string, to: string): Promise<Record<string, DayState>> {
  if (!dbConfigured || !ISO.test(from) || !ISO.test(to)) return {};
  try {
    const rows = await asService((c) => many<{ day: string; state: DayState }>(c, "select day::text, state from public.public_busy_days($1, $2::date, $3::date)", [orgSlug, from, to]));
    return Object.fromEntries(rows.map((r) => [r.day, r.state]));
  } catch (e) {
    console.error("[availability] public read failed", (e as Error).message);
    return {};
  }
}
