import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, signSession } from "@/lib/server/auth";
import { googleAuthFinish, googleEnabled } from "@/lib/server/google";
import { claimGuestOrders } from "@/lib/server/ticketing";

export async function GET(req: NextRequest) {
  const fail = (m: string) => NextResponse.redirect(new URL("/sign-in?error=" + encodeURIComponent(m), req.url));
  if (!googleEnabled()) return fail("Google sign-in isn't available yet.");
  const sp = req.nextUrl.searchParams;
  const state = req.cookies.get("aa_g_state")?.value;
  const verifier = req.cookies.get("aa_g_verifier")?.value;
  if (sp.get("error")) return fail("Google sign-in was cancelled.");
  if (!state || !verifier || sp.get("state") !== state || !sp.get("code")) return fail("Google sign-in expired. Try again.");
  const r = await googleAuthFinish(sp.get("code")!, verifier);
  if (!r.ok) return fail(r.message);
  await claimGuestOrders(r.uid, r.email);
  const res = NextResponse.redirect(new URL(req.cookies.get("aa_g_next")?.value ?? "/account", req.url));
  res.cookies.set(SESSION_COOKIE, signSession(r.uid), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 30 * 86400, path: "/" });
  for (const c of ["aa_g_state", "aa_g_verifier", "aa_g_next"]) res.cookies.set(c, "", { maxAge: 0, path: "/api/auth/google" });
  return res;
}
