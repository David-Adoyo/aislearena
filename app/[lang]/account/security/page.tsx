import QRCode from "qrcode";
import { cookies } from "next/headers";
import { confirmMfaAction, disableMfaAction, startMfaAction } from "@/lib/actions/auth";
import { mfaStatus, pendingEnrolment } from "@/lib/server/mfa";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { Card, Field, Flash, Input, Notice, PortalShell } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";
import { Submit } from "@/components/app/client";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Security" };

export default async function SecurityPage({ params, searchParams }: PageProps<"/[lang]/account/security">) {
  const v = await requireViewer("/account/security");
  const T = await pageT(params);
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account/security";
  const status = await mfaStatus(v.id);
  const account = v.email || v.phone || "Aisle & Arena account";
  const pending = status.enrolled ? null : await pendingEnrolment(v.id, account);
  const jar = await cookies();
  const recovery = sp.step === "done" ? jar.get("aa_recovery")?.value?.split(",") : undefined;
  const qr = pending ? await QRCode.toString(pending.url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }) : null;
  return (
    <PortalShell T={T} eyebrow={T("My account")} title={T("Security")} subtitle={T("How you sign in, and two-step verification.")} nav={accountNav("/account/security", v, T)}>
      <Flash sp={sp} T={T} />
      {sp.setup === "1" && !status.enrolled && <Notice tone="warning">{T("Platform staff must turn on two-step verification before opening the admin area.")}</Notice>}

      <Card title={T("Signing in")} className="mt-6">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-ink-3">{T("Email")}</dt><dd className="font-bold">{v.email || T("Not added")}</dd></div>
          <div><dt className="text-ink-3">{T("Mobile")}</dt><dd className="font-bold">{v.phone || T("Not added")}</dd></div>
        </dl>
        <p className="mt-3 text-sm text-ink-2">{T("We send a one-time code each time you sign in, so there is no password to steal or forget.")}</p>
      </Card>

      <Card title={T("Two-step verification")} className="mt-6">
        {recovery && (
          <div className="mb-6">
            <Notice>{T("Two-step verification is on. Save these recovery codes somewhere safe — each works once if you lose your phone. They won't be shown again.")}</Notice>
            <ul className="mt-4 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-4" data-testid="recovery-codes">
              {recovery.map((r) => <li key={r} className="rounded border border-line bg-white px-3 py-2 text-center">{r}</li>)}
            </ul>
            {next !== "/account/security" && <ButtonLink href={next} className="mt-4">{T("Continue")}</ButtonLink>}
          </div>
        )}
        {status.enrolled ? (
          <>
            {!recovery && <p className="text-sm">{T("On. You'll be asked for a code from your authenticator app when you open staff areas.")}</p>}
            <form action={disableMfaAction} className="mt-4 flex flex-wrap items-end gap-3">
              <Field label={T("Current code to turn it off")}><Input name="code" required inputMode="numeric" autoComplete="one-time-code" /></Field>
              <Submit variant="secondary">{T("Turn off")}</Submit>
            </form>
          </>
        ) : pending ? (
          <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
            <div className="rounded bg-white p-2" aria-label={T("QR code for your authenticator app")} role="img" dangerouslySetInnerHTML={{ __html: qr! }} />
            <div>
              <ol className="list-decimal space-y-2 pl-5 text-sm">
                <li>{T("Open an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Authy…).")}</li>
                <li>{T("Scan the code, or enter this key:")} <code className="break-all font-mono font-bold" data-testid="mfa-secret">{pending.secret}</code></li>
                <li>{T("Type the 6-digit code the app shows.")}</li>
              </ol>
              <form action={confirmMfaAction} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="next" value={next} />
                <Field label={T("6-digit code")}><Input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} /></Field>
                <Submit>{T("Turn on")}</Submit>
              </form>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-ink-2">{T("Add a code from an authenticator app on top of your sign-in code. Required for platform staff; recommended for business owners.")}</p>
            <form action={startMfaAction} className="mt-4">
              <input type="hidden" name="next" value={next} />
              <input type="hidden" name="account" value={account} />
              <Submit>{T("Set up two-step verification")}</Submit>
            </form>
          </>
        )}
      </Card>
    </PortalShell>
  );
}
