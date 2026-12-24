import "server-only";
import { asUser, many, one } from "./db";

export type SavedKind = "vendor" | "event";
export const isSavedKind = (k: string): k is SavedKind => k === "vendor" || k === "event";
const SLUG = /^[a-z0-9-]{1,120}$/;

export async function isSaved(uid: string, kind: SavedKind, slug: string) {
  if (!SLUG.test(slug)) return false;
  return !!(await asUser(uid, (c) => one(c, "select 1 from public.saved_items where user_id = $1 and kind = $2 and slug = $3", [uid, kind, slug])));
}

/** Toggle and return the new state. Runs as the user, so row-level security applies. */
export async function toggleSaved(uid: string, kind: SavedKind, slug: string): Promise<boolean> {
  if (!SLUG.test(slug)) return false;
  return asUser(uid, async (c) => {
    const del = await c.query("delete from public.saved_items where user_id = $1 and kind = $2 and slug = $3", [uid, kind, slug]);
    if (del.rowCount) return false;
    await c.query("insert into public.saved_items (user_id, kind, slug) values ($1, $2, $3) on conflict do nothing", [uid, kind, slug]);
    return true;
  });
}

export async function listSaved(uid: string) {
  return asUser(uid, (c) => many<{ kind: SavedKind; slug: string; created_at: Date }>(c,
    "select kind, slug, created_at from public.saved_items where user_id = $1 order by created_at desc limit 200", [uid]));
}
