import "server-only";
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { asService, many, one } from "./db";
import { sendNotification } from "./notify";

/**
 * Email one-time-code sign-in with a signed session cookie. Users live in auth.users
 * (Supabase-compatible), so moving to Supabase Auth later keeps every user id and RLS
 * policy unchanged. In local/preview without an email provider the code is shown on
 * screen (labelled "development only"); production refuses to start without one.
 */

export const SESSION_COOKIE = "aa_session";
const SESSION_DAYS = 30;

export function sessionSecret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.APP_ENVIRONMENT === "production") throw new Error("SESSION_SECRET (32+ chars) is required in production");
  return "local-development-session-secret-change-me";
}

export function signSession(uid: string, issuedAt = Date.now()) {
  const exp = issuedAt + SESSION_DAYS * 86_400_000;
  const body = `${uid}.${exp}`;
  const mac = createHmac("sha256", sessionSecret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function verifySession(token: string | undefined | null): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [uid, exp, mac] = parts as [string, string, string];
  const expected = createHmac("sha256", sessionSecret()).update(`${uid}.${exp}`).digest("base64url");
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  if (Number(exp) < Date.now()) return null;
  if (!/^[0-9a-f-]{36}$/.test(uid)) return null;
  return uid;
}

const hashCode = (target: string, code: string) => createHash("sha256").update(`${sessionSecret()}:${target.toLowerCase()}:${code}`).digest("hex");

/** Where a sign-in code goes: an email address or an E.164 phone number. */
export type CodeTarget = { email: string } | { phone: string };
const col = (t: CodeTarget) => ("email" in t ? "email" : "phone");
const val = (t: CodeTarget) => ("email" in t ? t.email : t.phone);

export const showCodesOnScreen = (t: CodeTarget = { email: "" }) =>
  process.env.APP_ENVIRONMENT !== "production" && ("email" in t ? !process.env.RESEND_API_KEY : !(process.env.AT_USERNAME && process.env.AT_API_KEY));

/** Issue a 6-digit code. Rate limited to 5 per address per 15 minutes. */
export async function requestSignInCode(target: CodeTarget | string): Promise<{ ok: true; devCode?: string } | { ok: false; message: string }> {
  const t: CodeTarget = typeof target === "string" ? { email: target } : target;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const recent = await asService((c) =>
    one<{ n: number }>(c, `select count(*)::int as n from private.sign_in_codes where ${col(t)} = $1 and created_at > now() - interval '15 minutes'`, [val(t)]),
  );
  if ((recent?.n ?? 0) >= 5) return { ok: false, message: "Too many codes requested. Try again in 15 minutes." };
  await asService((c) => c.query(`insert into private.sign_in_codes (${col(t)}, code_hash, expires_at) values ($1, $2, now() + interval '10 minutes')`, [val(t), hashCode(val(t), code)]));
  await sendNotification({ to: val(t), templateKey: "email" in t ? "sign_in_code.email" : "sign_in_code.sms", vars: { code } });
  // Never show a platform staff member's code on screen: staff codes only travel by email or SMS,
  // so knowing a staff address is never enough to get in (tests and local runs may opt in).
  const staff = showCodesOnScreen(t) && process.env.ALLOW_STAFF_SCREEN_CODES !== "1"
    ? await asService((c) => one<{ ok: boolean }>(c, `select exists (select 1 from public.platform_staff s join auth.users u on u.id = s.user_id left join public.profiles p on p.id = s.user_id
        where lower(coalesce(p.${col(t)}, u.${col(t)})::text) = lower($1)) as ok`, [val(t)])).then((r) => !!r?.ok)
    : false;
  return { ok: true, devCode: showCodesOnScreen(t) && !staff ? code : undefined };
}

/** Verify a code; creates the account on first sign-in. Returns the user id. */
export async function verifySignInCode(target: CodeTarget | string, code: string): Promise<{ ok: true; uid: string } | { ok: false; message: string }> {
  const t: CodeTarget = typeof target === "string" ? { email: target } : target;
  return asService(async (c) => {
    const row = await one<{ id: string; code_hash: string; attempts: number }>(
      c,
      `select id, code_hash, attempts from private.sign_in_codes where ${col(t)} = $1 and used_at is null and expires_at > now() order by created_at desc limit 1 for update`,
      [val(t)],
    );
    if (!row) return { ok: false as const, message: "That code has expired. Request a new one." };
    if (row.attempts >= 5) return { ok: false as const, message: "Too many attempts. Request a new code." };
    const good = row.code_hash === hashCode(val(t), code.replace(/\s/g, ""));
    if (!good) {
      await c.query("update private.sign_in_codes set attempts = attempts + 1 where id = $1", [row.id]);
      return { ok: false as const, message: `That code is not right. Check the ${"email" in t ? "email" : "message"} and try again.` };
    }
    await c.query("update private.sign_in_codes set used_at = now() where id = $1", [row.id]);
    const user = await findOrCreateUser(c, t);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, detail) values ($1, 'auth.sign_in', 'user', $2, $3)", [user.id, user.id, JSON.stringify({ method: col(t) })]);
    return { ok: true as const, uid: user.id };
  });
}

/** Find the account for a verified email or phone, creating it on first sign-in. */
export async function findOrCreateUser(c: import("pg").PoolClient, t: CodeTarget, displayName?: string) {
  const existing = await one<{ id: string }>(c, `select id from auth.users where ${col(t)} = $1`, [val(t)]);
  if (existing) return existing;
  const user = (await one<{ id: string }>(c, `insert into auth.users (id, ${col(t)}) values (gen_random_uuid(), $1) returning id`, [val(t)]))!;
  const name = displayName ?? ("email" in t ? t.email.split("@")[0]! : `Guest ${t.phone.slice(-4)}`);
  await c.query(`insert into public.profiles (id, ${col(t)}, display_name) values ($1, $2, $3) on conflict do nothing`, [user.id, val(t), name]);
  return user;
}

export type Viewer = {
  id: string;
  email: string;
  phone: string | null;
  name: string;
  staffRole: string | null;
  orgs: { id: string; slug: string; name: string; role: string; capabilities: string[]; isDemo: boolean }[];
};

export async function loadViewer(uid: string): Promise<Viewer | null> {
  return asService(async (c) => {
    const p = await one<{ id: string; email: string | null; phone: string | null; display_name: string }>(c, "select id, email, phone, display_name from public.profiles where id = $1", [uid]);
    if (!p) return null;
    const staff = await one<{ role: string }>(c, "select role from public.platform_staff where user_id = $1", [uid]);
    const orgs = await many<Viewer["orgs"][number]>(
      c,
      `select o.id, o.slug, o.name, m.role::text as role, o.is_demo as "isDemo",
              coalesce(array_agg(oc.capability::text) filter (where oc.capability is not null), '{}') as capabilities
         from public.memberships m join public.organisations o on o.id = m.organisation_id
         left join public.organisation_capabilities oc on oc.organisation_id = o.id
        where m.user_id = $1 group by o.id, m.role order by o.name`,
      [uid],
    );
    return { id: p.id, email: p.email ?? "", phone: p.phone, name: p.display_name || p.email || "Guest", staffRole: staff?.role ?? null, orgs };
  });
}
