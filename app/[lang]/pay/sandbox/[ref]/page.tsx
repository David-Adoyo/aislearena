import { notFound, redirect } from "next/navigation";
import { simulateAction } from "@/lib/actions/tickets";
import { asService, one } from "@/lib/server/db";
import { sandboxAllowed } from "@/lib/server/payments";
import { Submit } from "@/components/app/client";
import { Card, money, Notice } from "@/components/app/ui";
import { Container } from "@/components/ui";
import { pageT } from "@/lib/app-i18n";

/** Sandbox card page (stands in for a PSP's hosted checkout). Refused in production. */
export default async function SandboxCard({ params, searchParams }: PageProps<"/[lang]/pay/sandbox/[ref]">) {
  if (!sandboxAllowed()) redirect("/");
  const { ref } = await params;
  const T = await pageT(params);
  if (!/^SBX[A-Z0-9]+$/.test(ref)) notFound();
  const charge = await asService((c) => one<{ amount: number; currency: string; outcome: string | null }>(c, "select amount, currency, outcome from private.sandbox_charges where reference = $1", [ref]));
  if (!charge) notFound();
  const sp = await searchParams;
  const ret = typeof sp.return === "string" ? sp.return : "/account";
  return (
    <Container className="py-16">
      <div className="mx-auto max-w-md">
        <Card title={T("Sandbox card payment")}>
          <Notice tone="warning">{T("Test mode — this page simulates a card provider. No card details are collected and no money moves.")}</Notice>
          <p className="my-6 text-center text-3xl font-semibold text-navy">{money(charge.amount, charge.currency)}</p>
          {charge.outcome ? <p className="text-center">{T("Already {outcome}.", { outcome: T.status(charge.outcome) })}</p> : (
            <div className="flex flex-wrap justify-center gap-3">
              {(["succeeded", "failed"] as const).map((o) => (
                <form key={o} action={simulateAction}><input type="hidden" name="ref" value={ref} /><input type="hidden" name="outcome" value={o} /><input type="hidden" name="return" value={ret} />
                  <Submit variant={o === "succeeded" ? "primary" : "secondary"}>{o === "succeeded" ? T("Approve payment") : T("Decline card")}</Submit></form>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Container>
  );
}
