import "server-only";
import { Pool, types, type PoolClient } from "pg";

// bigint (int8) money columns: minor units stay well inside Number.MAX_SAFE_INTEGER.
types.setTypeParser(20, (v) => Number(v));

/**
 * Postgres access (Supabase-compatible). The app connects with DATABASE_URL as a
 * privileged role and, for every user request, switches to the `authenticated`
 * (or `anon`) role and sets the JWT subject so Row Level Security applies exactly
 * as it does through Supabase's API (masterplan E3). Service operations (webhooks,
 * sweepers, ledger posting) run without the role switch — equivalent to service_role.
 */

declare global {
  var __aaPool: Pool | undefined;
}

export const dbConfigured = Boolean(process.env.DATABASE_URL);

export function pool(): Pool {
  if (!process.env.DATABASE_URL) throw new DbNotConfigured();
  if (!globalThis.__aaPool) {
    globalThis.__aaPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
      ssl: process.env.DATABASE_SSL === "off" || /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? undefined : { rejectUnauthorized: false },
    });
  }
  return globalThis.__aaPool;
}

export class DbNotConfigured extends Error {
  constructor() {
    super("The platform database is not configured (DATABASE_URL).");
  }
}

export type Db = PoolClient;

async function tx<T>(setup: (c: PoolClient) => Promise<void>, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("begin");
    await setup(c);
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Run as a signed-in user (RLS enforced) or as anon when uid is null. */
export function asUser<T>(uid: string | null, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  return tx(async (c) => {
    if (process.env.APP_ENVIRONMENT) await c.query("select set_config('app.environment', $1, true)", [process.env.APP_ENVIRONMENT]);
    await c.query(uid ? "set local role authenticated" : "set local role anon");
    await c.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ""]);
  }, fn);
}

/** Service context: bypasses RLS. Only for server-side jobs, webhooks and audited system actions. */
export function asService<T>(fn: (c: PoolClient) => Promise<T>, actingUser?: string | null): Promise<T> {
  return tx(async (c) => {
    if (process.env.APP_ENVIRONMENT) await c.query("select set_config('app.environment', $1, true)", [process.env.APP_ENVIRONMENT]);
    if (actingUser) await c.query("select set_config('request.jwt.claim.sub', $1, true)", [actingUser]);
  }, fn);
}

export async function one<T = Record<string, unknown>>(c: PoolClient, sql: string, params: unknown[] = []): Promise<T | undefined> {
  const r = await c.query(sql, params);
  return r.rows[0] as T | undefined;
}

export async function many<T = Record<string, unknown>>(c: PoolClient, sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await c.query(sql, params);
  return r.rows as T[];
}

/** Human-readable message from a Postgres error raised by our functions. */
export function dbErrorMessage(e: unknown): string {
  if (e instanceof DbNotConfigured) return e.message;
  const err = e as { message?: string; code?: string };
  if (err?.code === "23P01") return "That date is no longer available.";
  if (err?.code === "23505") return "This has already been done.";
  if (err?.code === "42501") return "You do not have permission to do that.";
  return err?.message?.replace(/^.*?ERROR:\s*/, "") ?? "Something went wrong.";
}
