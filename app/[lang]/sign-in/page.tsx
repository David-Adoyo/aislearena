import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requestCode, verifyCode } from "@/lib/actions/auth";
import { Field, Flash, Input, Notice, PlatformUnavailable } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { Container } from "@/components/ui";
import { dbConfigured } from "@/lib/server/db";
import { getViewer } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: PageProps<"/[lang]/sign-in">) {
  if (!dbConfigured) return <PlatformUnavailable />;
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/account";
  if (await getViewer()) redirect(next.startsWith("/") ? next : "/account");
  const jar = await cookies();
  const step = sp.step === "code" && jar.get("aa_signin_email") ? "code" : "email";
  const devCode = jar.get("aa_dev_code")?.value;
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <p className="eyebrow mb-3">Your account</p>
        <h1 className="display text-4xl">{step === "email" ? "Sign in or create an account" : "Check your email"}</h1>
        <p className="mt-3 text-ink-2">
          {step === "email" ? "One account for planning, bookings and tickets. We email you a 6-digit code — no password needed." : `We sent a 6-digit code to ${jar.get("aa_signin_email")?.value}. It expires in 10 minutes.`}
        </p>
        <div className="mt-8"><Flash sp={sp} /></div>
        {step === "email" ? (
          <form action={requestCode} className="space-y-4">
            <input type="hidden" name="next" value={next} />
            <Field label="Email address"><Input type="email" name="email" required autoComplete="email" inputMode="email" /></Field>
            <Submit className="w-full">Email me a code</Submit>
          </form>
        ) : (
          <form action={verifyCode} className="space-y-4">
            <input type="hidden" name="next" value={next} />
            {devCode && <Notice tone="warning">Development only — no email provider is configured, so your code is shown here: <strong className="tabular-nums">{devCode}</strong></Notice>}
            <Field label="6-digit code"><Input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} className="text-center text-2xl tracking-[0.4em]" /></Field>
            <Submit className="w-full">Sign in</Submit>
            <a href={`/sign-in?next=${encodeURIComponent(next)}`} className="block text-center text-sm font-bold text-navy underline underline-offset-4">Use a different email</a>
          </form>
        )}
        <p className="mt-8 text-xs leading-relaxed text-ink-3">By continuing you agree to the <a className="underline" href="/legal/terms">terms</a> and <a className="underline" href="/legal/privacy">privacy notice</a>.</p>
      </div>
    </Container>
  );
}
