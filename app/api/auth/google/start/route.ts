import { NextResponse, type NextRequest } from "next/server";
import { googleAuthStart, googleEnabled } from "@/lib/server/google";

export async function GET(req: NextRequest) {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/sign-in?error=" + encodeURIComponent("Google sign-in isn't available yet."), req.url));
  const n = req.nextUrl.searchParams.get("next") ?? "/account";
  const next = n.startsWith("/") && !n.startsWith("//") ? n : "/account";
  const { url, state, verifier } = googleAuthStart();
  const res = NextResponse.redirect(url);
  const opts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/api/auth/google" };
  res.cookies.set("aa_g_state", state, opts);
  res.cookies.set("aa_g_verifier", verifier, opts);
  res.cookies.set("aa_g_next", next, opts);
  return res;
}
