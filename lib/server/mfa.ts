import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { decryptSecret, encryptSecret, hashRecoveryCode, newRecoveryCodes, newTotpSecret, otpauthUrl, verifyTotp } from "@/modules/auth/totp";
import { sessionSecret } from "./auth";
import { asService, one } from "./db";

/**
 * Two-step verification with an authenticator app. Required for platform staff
 * (admin and finance areas); optional for everyone else. A verified sign-in is
 * remembered for 12 hours in a signed cookie bound to the session's user id.
 */

export const MFA_COOKIE = "aa_mfa";
const MFA_HOURS = 12;

export async function mfaStatus(uid: string) {
  const f = await asService((c) => one<{ confirmed_at: Date | null }>(c, "select confirmed_at from private.mfa_factors where user_id = $1", [uid]));
  return { enrolled: Boolean(f?.confirmed_at), pending: Boolean(f && !f.confirmed_at) };
}

/** Start (or restart) enrolment: a fresh secret, not active until confirmed. */
export async function startEnrolment(uid: string, account: string) {
  const secret = newTotpSecret();
  await asService((c) => c.query(
    `insert into private.mfa_factors (user_id, secret_enc) values ($1, $2)
     on conflict (user_id) do update set secret_enc = excluded.secret_enc, confirmed_at = null, last_step = 0 where private.mfa_factors.confirmed_at is null`,
    [uid, encryptSecret(secret, sessionSecret())]));
  const f = await asService((c) => one<{ secret_enc: string; confirmed_at: Date | null }>(c, "select secret_enc, confirmed_at from private.mfa_factors where user_id = $1", [uid]));
  if (f?.confirmed_at) throw new Error("Two-step verification is already on.");
  const s = decryptSecret(f!.secret_enc, sessionSecret());
  return { secret: s, url: otpauthUrl(s, account) };
}

export async function pendingEnrolment(uid: string, account: string) {
  const f = await asService((c) => one<{ secret_enc: string; confirmed_at: Date | null }>(c, "select secret_enc, confirmed_at from private.mfa_factors where user_id = $1", [uid]));
  if (!f || f.confirmed_at) return null;
  const s = decryptSecret(f.secret_enc, sessionSecret());
  return { secret: s, url: otpauthUrl(s, account) };
}

/** Confirm with a first code; returns one-time recovery codes (shown once). */
export async function confirmEnrolment(uid: string, code: string): Promise<{ ok: true; recovery: string[] } | { ok: false; message: string }> {
  return asService(async (c) => {
    const f = await one<{ secret_enc: string; confirmed_at: Date | null }>(c, "select secret_enc, confirmed_at from private.mfa_factors where user_id = $1 for update", [uid]);
    if (!f || f.confirmed_at) return { ok: false as const, message: "Start setup again." };
    const step = verifyTotp(decryptSecret(f.secret_enc, sessionSecret()), code.replace(/\s/g, ""));
    if (step === null) return { ok: false as const, message: "That code didn't match. Check your phone's clock and try the newest code." };
    await c.query("update private.mfa_factors set confirmed_at = now(), last_step = $2 where user_id = $1", [uid, step]);
    await c.query("update public.profiles set mfa_enabled = true where id = $1", [uid]);
    await c.query("delete from private.mfa_recovery_codes where user_id = $1", [uid]);
    const recovery = newRecoveryCodes();
    for (const r of recovery) await c.query("insert into private.mfa_recovery_codes (user_id, code_hash) values ($1, $2)", [uid, hashRecoveryCode(r, sessionSecret())]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id) values ($1, 'auth.mfa_enabled', 'user', $2)", [uid, uid]);
    return { ok: true as const, recovery };
  });
}

/** Check an authenticator code or a recovery code at sign-in. */
export async function verifyMfa(uid: string, input: string): Promise<boolean> {
  return asService(async (c) => {
    const f = await one<{ secret_enc: string; last_step: string; confirmed_at: Date | null }>(c, "select secret_enc, last_step::text, confirmed_at from private.mfa_factors where user_id = $1 for update", [uid]);
    if (!f?.confirmed_at) return false;
    const code = input.replace(/\s/g, "");
    if (/^\d{6}$/.test(code)) {
      const step = verifyTotp(decryptSecret(f.secret_enc, sessionSecret()), code, Date.now(), Number(f.last_step));
      if (step === null) return false;
      await c.query("update private.mfa_factors set last_step = $2 where user_id = $1", [uid, step]);
      return true;
    }
    const used = await c.query("update private.mfa_recovery_codes set used_at = now() where user_id = $1 and code_hash = $2 and used_at is null", [uid, hashRecoveryCode(code, sessionSecret())]);
    if (used.rowCount) await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id) values ($1, 'auth.mfa_recovery_code_used', 'user', $2)", [uid, uid]);
    return Boolean(used.rowCount);
  });
}

export async function disableMfa(uid: string) {
  await asService(async (c) => {
    await c.query("delete from private.mfa_factors where user_id = $1", [uid]);
    await c.query("delete from private.mfa_recovery_codes where user_id = $1", [uid]);
    await c.query("update public.profiles set mfa_enabled = false where id = $1", [uid]);
    await c.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id) values ($1, 'auth.mfa_disabled', 'user', $2)", [uid, uid]);
  });
}

export function signMfa(uid: string, now = Date.now()) {
  const exp = now + MFA_HOURS * 3_600_000;
  const mac = createHmac("sha256", sessionSecret()).update(`mfa.${uid}.${exp}`).digest("base64url");
  return `${exp}.${mac}`;
}

export function mfaCookieValid(uid: string, token: string | undefined) {
  if (!token) return false;
  const [exp, mac] = token.split(".");
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  const expected = createHmac("sha256", sessionSecret()).update(`mfa.${uid}.${exp}`).digest("base64url");
  return mac.length === expected.length && timingSafeEqual(Buffer.from(mac), Buffer.from(expected));
}
