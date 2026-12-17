import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { findOrCreateUser } from "./auth";
import { asService, one } from "./db";
import { appUrl } from "./payments";

/**
 * Google sign-in (OpenID Connect, authorisation code flow with PKCE). Needs
 * GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET; implemented, untested against Google.
 * The ID token comes straight from Google's token endpoint over TLS, which OIDC
 * accepts in place of a signature check; we still verify issuer, audience, expiry
 * and that Google has verified the email.
 */

export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const redirectUri = () => `${appUrl()}/api/auth/google/callback`;

export function googleAuthStart() {
  const state = randomBytes(16).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: "code", scope: "openid email profile",
    state, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  return { url: u.toString(), state, verifier };
}

type Claims = { iss: string; aud: string; exp: number; sub: string; email?: string; email_verified?: boolean; name?: string };

export async function googleAuthFinish(code: string, verifier: string): Promise<{ ok: true; uid: string; email: string } | { ok: false; message: string }> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri(), grant_type: "authorization_code", code_verifier: verifier }),
  });
  if (!r.ok) return { ok: false, message: "Google sign-in didn't complete. Try again." };
  const { id_token } = (await r.json()) as { id_token?: string };
  const payload = id_token?.split(".")[1];
  if (!payload) return { ok: false, message: "Google sign-in didn't complete. Try again." };
  const c = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Claims;
  if (!["https://accounts.google.com", "accounts.google.com"].includes(c.iss) || c.aud !== process.env.GOOGLE_CLIENT_ID || c.exp * 1000 < Date.now()) {
    return { ok: false, message: "Google sign-in couldn't be verified." };
  }
  if (!c.email || !c.email_verified) return { ok: false, message: "Your Google account's email isn't verified, so we can't use it to sign in." };
  const email = c.email.toLowerCase();
  const uid = await asService(async (db) => {
    const linked = await one<{ user_id: string }>(db, "update private.identities set last_used_at = now() where provider = 'google' and subject = $1 returning user_id", [c.sub]);
    if (linked) return linked.user_id;
    const user = await findOrCreateUser(db, { email }, c.name?.slice(0, 80));
    await db.query("insert into private.identities (provider, subject, user_id, email, last_used_at) values ('google', $1, $2, $3, now()) on conflict do nothing", [c.sub, user.id, email]);
    await db.query("insert into public.audit_logs (actor_id, action, entity_type, entity_id, detail) values ($1, 'auth.sign_in', 'user', $2, '{\"method\":\"google\"}')", [user.id, user.id]);
    return user.id;
  });
  return { ok: true, uid, email };
}
