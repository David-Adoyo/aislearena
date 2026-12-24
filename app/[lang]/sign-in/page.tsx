import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requestCode, verifyCode } from "@/lib/actions/auth";
import { showCodesOnScreen } from "@/lib/server/auth";
import { Field, Flash, Input, Notice, PlatformUnavailable } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { Container } from "@/components/ui";
import { dbConfigured } from "@/lib/server/db";
import { getViewer } from "@/lib/server/session";
import { googleEnabled } from "@/lib/server/google";
import { pageT } from "@/lib/app-i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function SignInPage({ params, searchParams }: PageProps<"/[lang]/sign-in">) {
  if (!dbConfigured) return <PlatformUnavailable />;
  const T = await pageT(params);
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/account";
  if (await getViewer()) redirect(next.startsWith("/") ? next : "/account");
  const jar = await cookies();
  const sentTo = jar.get("aa_signin_email")?.value ?? jar.get("aa_signin_phone")?.value;
  const step = sp.step === "code" && sentTo ? "code" : "email";
  const byPhone = step === "code" ? !jar.get("aa_signin_email") : sp.via === "phone";
  const devCode = jar.get("aa_dev_code")?.value;
  const tab = (phone: boolean) => `/sign-in?next=${encodeURIComponent(next)}${phone ? "&via=phone" : ""}`;
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <p className="eyebrow mb-3">{T("Your account")}</p>
        <h1 className="display text-4xl">{step === "email" ? T("Sign in or create an account") : byPhone ? T("Check your messages") : T("Check your email")}</h1>
        <p className="mt-3 text-ink-2">
          {step === "email" ? T("One account for planning, bookings and tickets. We send you a 6-digit code — no password needed.") : T("We sent a 6-digit code to {to}. It expires in 10 minutes.", { to: sentTo! })}
        </p>
        <div className="mt-8"><Flash sp={sp} T={T} /></div>
        {step === "email" ? (
          <>
            <div role="tablist" aria-label={T("Sign in with")} className="mb-5 grid grid-cols-2 rounded border border-line p-1 text-sm font-bold">
              <a role="tab" aria-selected={!byPhone} href={tab(false)} className={`rounded px-3 py-2 text-center ${!byPhone ? "bg-navy text-white" : "text-navy"}`}>{T("Email")}</a>
              <a role="tab" aria-selected={byPhone} href={tab(true)} className={`rounded px-3 py-2 text-center ${byPhone ? "bg-navy text-white" : "text-navy"}`}>{T("Mobile number")}</a>
            </div>
            <form action={requestCode} className="space-y-4">
              <input type="hidden" name="next" value={next} />
              <input type="hidden" name="via" value={byPhone ? "phone" : "email"} />
              {byPhone ? (
                <Field label={T("Mobile number")} hint={T("Include your country code, for example +254 712 345 678.")}><Input type="tel" name="phone" required autoComplete="tel" inputMode="tel" placeholder="+254 712 345 678" /></Field>
              ) : (
                <Field label={T("Email address")}><Input type="email" name="email" required autoComplete="email" inputMode="email" /></Field>
              )}
              <Submit className="w-full">{byPhone ? T("Text me a code") : T("Email me a code")}</Submit>
            </form>
            {googleEnabled() && (
              <>
                <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-ink-3"><span className="h-px flex-1 bg-line" />{T("or")}<span className="h-px flex-1 bg-line" /></div>
                <a href={`/api/auth/google/start?next=${encodeURIComponent(next)}`} className="flex w-full items-center justify-center gap-3 rounded border border-navy px-4 py-3 text-sm font-medium tracking-wide text-navy hover:bg-navy hover:text-white">
                  <svg aria-hidden width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                  {T("Continue with Google")}
                </a>
              </>
            )}
          </>
        ) : (
          <form action={verifyCode} className="space-y-4">
            <input type="hidden" name="next" value={next} />
            {!devCode && showCodesOnScreen(byPhone ? { phone: "" } : { email: "" }) && <Notice>{byPhone ? T("Codes for platform staff accounts are only sent by text message, never shown on screen.") : T("Codes for platform staff accounts are only sent by email, never shown on screen.")}</Notice>}
            {devCode && <Notice tone="warning">{byPhone ? T("Development only — no SMS provider is configured, so your code is shown here:") : T("Development only — no email provider is configured, so your code is shown here:")} <strong className="tabular-nums">{devCode}</strong></Notice>}
            <Field label={T("6-digit code")}><Input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} className="text-center text-2xl tracking-[0.4em]" /></Field>
            <Submit className="w-full">{T("Sign in")}</Submit>
            <a href={tab(byPhone)} className="block text-center text-sm font-bold text-navy underline underline-offset-4">{byPhone ? T("Use a different number") : T("Use a different email")}</a>
          </form>
        )}
        <p className="mt-8 text-xs leading-relaxed text-ink-3">{T("By continuing you agree to the")} <a className="underline" href={T.L("/legal/terms")}>{T("terms")}</a> {T("and")} <a className="underline" href={T.L("/legal/privacy")}>{T("privacy notice")}</a>.</p>
      </div>
    </Container>
  );
}
