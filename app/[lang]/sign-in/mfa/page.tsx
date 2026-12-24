import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { verifyMfaAction } from "@/lib/actions/auth";
import { Field, Flash, Input } from "@/components/app/ui";
import { Submit } from "@/components/app/client";
import { Container } from "@/components/ui";
import { currentUserId } from "@/lib/server/session";
import { pageT } from "@/lib/app-i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Two-step verification", robots: { index: false, follow: false } };

export default async function MfaPage({ params, searchParams }: PageProps<"/[lang]/sign-in/mfa">) {
  const T = await pageT(params);
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/admin";
  if (!(await currentUserId())) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <p className="eyebrow mb-3">{T("Staff area")}</p>
        <h1 className="display text-4xl">{T("Enter your verification code")}</h1>
        <p className="mt-3 text-ink-2">{T("Open your authenticator app and type the 6-digit code. Lost your phone? Use one of your recovery codes.")}</p>
        <div className="mt-8"><Flash sp={sp} T={T} /></div>
        <form action={verifyMfaAction} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <Field label={T("Code")}><Input name="code" required autoComplete="one-time-code" autoFocus maxLength={20} className="text-center text-2xl tracking-[0.3em]" /></Field>
          <Submit className="w-full">{T("Verify")}</Submit>
        </form>
      </div>
    </Container>
  );
}
