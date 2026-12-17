"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requestSignInCode, SESSION_COOKIE, signSession, verifySignInCode, type CodeTarget } from "@/lib/server/auth";
import { confirmEnrolment, disableMfa, MFA_COOKIE, signMfa, startEnrolment, verifyMfa } from "@/lib/server/mfa";
import { currentUserId } from "@/lib/server/session";
import { normaliseKenyanPhone } from "@/modules/payments/providers/mpesa";
import { dbConfigured } from "@/lib/server/db";
import { back, str } from "@/lib/server/flash";
import { claimGuestOrders } from "@/lib/server/ticketing";

const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/account");

const secure = process.env.NODE_ENV === "production";

/** Phone numbers in international form (+ and 8–15 digits); Kenyan local numbers are accepted too. */
export async function normalisePhone(input: string): Promise<string | null> {
  const t = input.trim();
  if (!t.startsWith("+")) { const ke = normaliseKenyanPhone(t); if (ke) return `+${ke}`; }
  const d = t.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(d) ? d : null;
}

export async function requestCode(form: FormData) {
  const next = safeNext(str(form, "next"));
  const via = str(form, "via") === "phone" ? "phone" : "email";
  const here = `/sign-in?next=${encodeURIComponent(next)}${via === "phone" ? "&via=phone" : ""}`;
  if (!dbConfigured) back("/sign-in", "error", "Sign-in is not available on this deployment.");
  let target: CodeTarget;
  if (via === "phone") {
    const phone = await normalisePhone(str(form, "phone"));
    if (!phone) back(here, "error", "Enter your mobile number with its country code, for example +254 712 345 678.");
    target = { phone };
  } else {
    const email = z.string().trim().toLowerCase().email().max(254).safeParse(str(form, "email"));
    if (!email.success) back(here, "error", "Enter a valid email address.");
    target = { email: email.data };
  }
  const r = await requestSignInCode(target);
  if (!r.ok) back(here, "error", r.message);
  const jar = await cookies();
  jar.delete("aa_signin_email"); jar.delete("aa_signin_phone");
  if ("phone" in target) jar.set("aa_signin_phone", target.phone, { httpOnly: true, sameSite: "lax", secure, maxAge: 900, path: "/" });
  else jar.set("aa_signin_email", target.email, { httpOnly: true, sameSite: "lax", secure, maxAge: 900, path: "/" });
  if (r.devCode) jar.set("aa_dev_code", r.devCode, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  redirect(`/sign-in?step=code&next=${encodeURIComponent(next)}`);
}

export async function verifyCode(form: FormData) {
  const next = safeNext(str(form, "next"));
  const jar = await cookies();
  const email = jar.get("aa_signin_email")?.value;
  const phone = jar.get("aa_signin_phone")?.value;
  if (!email && !phone) back(`/sign-in?next=${encodeURIComponent(next)}`, "error", "Your sign-in session expired. Start again.");
  const target: CodeTarget = email ? { email } : { phone: phone! };
  const code = str(form, "code");
  if (!/^\d{6}$/.test(code.replace(/\s/g, ""))) back(`/sign-in?step=code&next=${encodeURIComponent(next)}`, "error", "The code has 6 digits.");
  const r = await verifySignInCode(target, code);
  if (!r.ok) back(`/sign-in?step=code&next=${encodeURIComponent(next)}`, "error", r.message);
  jar.set(SESSION_COOKIE, signSession(r.uid), { httpOnly: true, sameSite: "lax", secure, maxAge: 30 * 86400, path: "/" });
  jar.delete("aa_signin_email");
  jar.delete("aa_signin_phone");
  jar.delete("aa_dev_code");
  jar.delete(MFA_COOKIE);
  if (email) await claimGuestOrders(r.uid, email);
  redirect(next);
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(MFA_COOKIE);
  redirect("/?ok=" + encodeURIComponent("You are signed out."));
}

/* ---------- Two-step verification ---------- */

async function signedIn(next: string) {
  const uid = await currentUserId();
  if (!uid) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return uid;
}

export async function startMfaAction(form: FormData) {
  const next = safeNext(str(form, "next") || "/account/security");
  const uid = await signedIn("/account/security");
  try { await startEnrolment(uid, str(form, "account") || "Aisle & Arena account"); }
  catch (e) { back("/account/security", "error", (e as Error).message); }
  redirect(`/account/security?step=confirm&next=${encodeURIComponent(next)}`);
}

export async function confirmMfaAction(form: FormData) {
  const next = safeNext(str(form, "next") || "/account/security");
  const uid = await signedIn("/account/security");
  const r = await confirmEnrolment(uid, str(form, "code"));
  if (!r.ok) back(`/account/security?step=confirm&next=${encodeURIComponent(next)}`, "error", r.message);
  const jar = await cookies();
  jar.set(MFA_COOKIE, signMfa(uid), { httpOnly: true, sameSite: "lax", secure, maxAge: 12 * 3600, path: "/" });
  // Recovery codes are shown once, from a short-lived cookie, then deleted.
  jar.set("aa_recovery", r.recovery.join(","), { httpOnly: true, sameSite: "strict", secure, maxAge: 300, path: "/" });
  redirect(`/account/security?step=done&next=${encodeURIComponent(next)}`);
}

export async function verifyMfaAction(form: FormData) {
  const next = safeNext(str(form, "next"));
  const uid = await signedIn(`/sign-in/mfa?next=${encodeURIComponent(next)}`);
  if (!(await verifyMfa(uid, str(form, "code")))) back(`/sign-in/mfa?next=${encodeURIComponent(next)}`, "error", "That code didn't work. Use the newest code from your app, or a recovery code.");
  (await cookies()).set(MFA_COOKIE, signMfa(uid), { httpOnly: true, sameSite: "lax", secure, maxAge: 12 * 3600, path: "/" });
  redirect(next);
}

export async function disableMfaAction(form: FormData) {
  const uid = await signedIn("/account/security");
  if (!(await verifyMfa(uid, str(form, "code")))) back("/account/security", "error", "Enter a current code to turn two-step verification off.");
  await disableMfa(uid);
  (await cookies()).delete(MFA_COOKIE);
  back("/account/security", "ok", "Two-step verification is off.");
}
