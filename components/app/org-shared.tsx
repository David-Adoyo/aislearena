import { payoutAccountAction, requestPayoutAction, verificationAction } from "@/lib/actions/business";
import type { OrgContext } from "@/lib/server/organisations";
import { orgBalances, orgPayouts, payoutAccount } from "@/lib/server/finance";
import { verificationCases } from "@/lib/server/organisations";
import { Card, dateOnly, dateTime, Field, Input, money, Notice, Select, Stat, Status, Table, Td, Textarea } from "./ui";
import { Submit } from "./client";

const label: Record<string, string> = {
  vendor_payable: "Held for you (bookings)", organiser_payable: "Ticket sales owed to you", customer_funds_held: "Customer funds held",
};

export async function OrgEarnings({ uid, org, portal }: { uid: string; org: OrgContext; portal: "vendor" | "organiser" }) {
  const [bal, payouts, acct] = await Promise.all([orgBalances(org.id), orgPayouts(uid, org.id), payoutAccount(uid, org.id)]);
  const payable = bal.rows.filter((r) => r.account === "vendor_payable" || r.account === "organiser_payable");
  const total = payable.filter((r) => r.currency === org.currency).reduce((s, r) => s + r.balance, 0);
  const pending = bal.pending.find((p) => p.currency === org.currency)?.amount ?? 0;
  const canManage = ["owner", "finance"].includes(org.role);
  const coolingOff = acct && new Date(acct.usable_from) > new Date();
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Balance owed to you" value={money(total, org.currency)} hint="From completed and in-progress work" />
        <Stat label="Payouts in progress" value={money(pending, org.currency)} />
        <Stat label="Payout method" value={acct ? (acct.method === "mpesa" ? "M-Pesa" : "Bank") : "Not set"} hint={acct ? `${acct.account_name} · ••••${acct.account_number.slice(-4)}` : undefined} />
      </div>
      {payable.length > 1 && (
        <Card title="Balances by source">
          <Table head={["Source", "Currency", "Balance"]}>{payable.map((r) => <tr key={r.account + r.currency}><Td>{label[r.account] ?? r.account}</Td><Td>{r.currency}</Td><Td>{money(r.balance, r.currency)}</Td></tr>)}</Table>
        </Card>
      )}
      <Card title="Request a payout">
        <p className="text-sm text-ink-2">
          {portal === "vendor" ? "Deposits are released as bookings are confirmed and completed." : `Ticket revenue becomes available after the event ends and the settlement window passes.`} Payouts are approved by our finance team; large payouts need two approvers.
        </p>
        {coolingOff && <div className="mt-3"><Notice tone="warning">Your payout details changed recently. For security, payouts resume after {dateTime(acct!.usable_from)}.</Notice></div>}
        {canManage ? (
          <form action={requestPayoutAction} className="mt-4"><input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} /><Submit>Request payout of available balance</Submit></form>
        ) : <p className="mt-3 text-sm text-ink-3">Only owners and finance members can request payouts.</p>}
      </Card>
      <Card title="Payouts">
        <Table head={["Requested", "Gross", "Tax withheld", "Net", "Status", "Reference"]} empty="No payouts yet.">
          {payouts.map((p) => <tr key={p.id}><Td>{dateOnly(p.created_at)}</Td><Td>{money(p.gross, p.currency)}</Td><Td>{money(p.tax_withheld, p.currency)}</Td><Td className="font-bold">{money(p.net, p.currency)}</Td><Td><Status value={p.status} /></Td><Td>{p.provider_reference ?? "—"}</Td></tr>)}
        </Table>
      </Card>
      {canManage && (
        <Card title={acct ? "Change payout details" : "Add payout details"}>
          <form action={payoutAccountAction} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} />
            <Field label="Method"><Select name="method" defaultValue={acct?.method ?? "mpesa"}><option value="mpesa">M-Pesa</option><option value="bank">Bank transfer</option></Select></Field>
            <Field label="Account name"><Input name="name" required defaultValue={acct?.account_name} maxLength={120} /></Field>
            <Field label="Phone or account number"><Input name="number" required inputMode="numeric" maxLength={40} /></Field>
            <Field label="Bank (if bank transfer)"><Input name="bank" maxLength={80} /></Field>
            <div className="sm:col-span-2"><Submit confirm={acct ? "Changing payout details pauses payouts for 48 hours and notifies your team. Continue?" : undefined}>Save payout details</Submit></div>
          </form>
        </Card>
      )}
    </div>
  );
}

export async function OrgSettings({ uid, org, portal }: { uid: string; org: OrgContext; portal: "vendor" | "organiser" }) {
  const cases = await verificationCases(uid, org.id);
  const open = cases.find((c) => c.status === "submitted" || c.status === "in_review");
  return (
    <div className="space-y-6">
      <Card title="Verification">
        <p className="text-sm text-ink-2">Current level: <strong className="capitalize">{(org.verification ?? "registered").replace(/_/g, " ")}</strong>. Verified profiles rank higher and can receive payouts. We check documents manually and never show them publicly.</p>
        {open ? <div className="mt-4"><Notice>Your {open.level} verification was submitted on {dateOnly(open.created_at)} and is {open.status.replace(/_/g, " ")}.</Notice></div> : (
          <form action={verificationAction} className="mt-4 grid gap-4">
            <input type="hidden" name="org" value={org.slug} /><input type="hidden" name="portal" value={portal} />
            <Field label="What are you verifying?"><Select name="level"><option value="identity">Identity (owner's ID)</option><option value="business">Business registration</option><option value="professional">Professional licence / membership</option></Select></Field>
            <Field label="Details" hint="e.g. registration number, ID type and last 4 digits. Our team will request uploads securely by email."><Textarea name="notes" required minLength={10} maxLength={2000} rows={3} /></Field>
            <Submit>Submit for verification</Submit>
          </form>
        )}
        {cases.length > 0 && (
          <div className="mt-6"><Table head={["Submitted", "Level", "Status", "Note"]}>{cases.map((c) => <tr key={c.id}><Td>{dateOnly(c.created_at)}</Td><Td className="capitalize">{c.level}</Td><Td><Status value={c.status} /></Td><Td>{c.decision_reason ?? ""}</Td></tr>)}</Table></div>
        )}
      </Card>
      <Card title="Organisation">
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-ink-3">Name</dt><dd className="font-bold">{org.name}</dd></div>
          <div><dt className="text-ink-3">Your role</dt><dd className="capitalize">{org.role}</dd></div>
          <div><dt className="text-ink-3">Country & currency</dt><dd>{org.country_code} · {org.currency}</dd></div>
          <div><dt className="text-ink-3">Founding member</dt><dd>{org.founding_member ? "Yes — reduced commission" : "No"}</dd></div>
        </dl>
      </Card>
    </div>
  );
}
