"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requestSignInCode, SESSION_COOKIE, signSession, verifySignInCode } from "@/lib/server/auth";
import { dbConfigured } from "@/lib/server/db";
import { back, str } from "@/lib/server/flash";
import { claimGuestOrders } from "@/lib/server/ticketing";

const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/account");

export async function requestCode(form: FormData) {
  const next = safeNext(str(form, "next"));
  if (!dbConfigured) back("/sign-in", "error", "Sign-in is not available on this deployment.");
  const email = z.string().trim().toLowerCase().email().max(254).safeParse(str(form, "email"));
  if (!email.success) back(`/sign-in?next=${encodeURIComponent(next)}`, "error", "Enter a valid email address.");
  const r = await requestSignInCode(email.data);
  if (!r.ok) back(`/sign-in?next=${encodeURIComponent(next)}`, "error", r.message);
  const jar = await cookies();
  jar.set("aa_signin_email", email.data, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 900, path: "/" });
  if (r.devCode) jar.set("aa_dev_code", r.devCode, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });
  redirect(`/sign-in?step=code&next=${encodeURIComponent(next)}`);
}

export async function verifyCode(form: FormData) {
  const next = safeNext(str(form, "next"));
  const jar = await cookies();
  const email = jar.get("aa_signin_email")?.value;
  if (!email) back(`/sign-in?next=${encodeURIComponent(next)}`, "error", "Your sign-in session expired. Enter your email again.");
  const code = str(form, "code");
  if (!/^\d{6}$/.test(code.replace(/\s/g, ""))) back(`/sign-in?step=code&next=${encodeURIComponent(next)}`, "error", "The code has 6 digits.");
  const r = await verifySignInCode(email, code);
  if (!r.ok) back(`/sign-in?step=code&next=${encodeURIComponent(next)}`, "error", r.message);
  jar.set(SESSION_COOKIE, signSession(r.uid), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 30 * 86400, path: "/" });
  jar.delete("aa_signin_email");
  jar.delete("aa_dev_code");
  await claimGuestOrders(r.uid, email);
  redirect(next);
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/?ok=" + encodeURIComponent("You are signed out."));
}
