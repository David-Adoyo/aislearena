import type { PoolClient } from "pg";

/**
 * Branded tickets need migration 0026. Until it is applied, queries fall back to the
 * default design instead of failing, so ticket sales and the tickets page keep working.
 * A positive answer is cached for the life of the process; a negative one is rechecked
 * after a minute, so branding switches on by itself once the migration runs.
 */
let ready = false;
let checkedAt = 0;

export async function ticketBrandingReady(c: PoolClient): Promise<boolean> {
  if (ready || Date.now() - checkedAt < 60_000) return ready;
  const r = await c.query<{ ok: boolean }>("select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_events' and column_name = 'ticket_show_cover') as ok");
  ready = Boolean(r.rows[0]?.ok);
  checkedAt = Date.now();
  return ready;
}

/** Select-list fragment for the event's ticket design, aliased so callers read the same fields either way. */
export async function brandCols(c: PoolClient, alias = "e"): Promise<string> {
  return (await ticketBrandingReady(c))
    ? `${alias}.ticket_bg, ${alias}.ticket_accent, ${alias}.ticket_message, ${alias}.ticket_show_cover`
    : "null::text as ticket_bg, null::text as ticket_accent, ''::text as ticket_message, true as ticket_show_cover";
}
