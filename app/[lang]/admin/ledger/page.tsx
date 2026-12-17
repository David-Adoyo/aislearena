import { gmvByEngine, revenueByStream, trialBalance, trialBalanceTotals } from "@/lib/server/finance";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, money, Notice, Table, Td } from "@/components/app/ui";

export default async function Ledger({ searchParams }: PageProps<"/[lang]/admin/ledger">) {
  return (
    <AdminPage path="/admin/ledger" title="Ledger & revenue" roles={["finance"]} sp={await searchParams} subtitle="Double-entry ledger. Revenue is platform fees only — never gross transaction value.">
      {async () => {
        const [tb, totals, rev, gmv] = await Promise.all([trialBalance(), trialBalanceTotals(), revenueByStream(), gmvByEngine()]);
        const balanced = totals.every((t) => t.debits === t.credits);
        return (
          <div className="space-y-6">
            <Notice tone={balanced ? "info" : "warning"}>{balanced ? "Trial balance: debits equal credits in every currency." : "Trial balance does not balance — investigate immediately."}</Notice>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Platform revenue by stream"><Table head={["Stream", "Revenue"]} empty="No revenue recorded yet.">{rev.map((r) => <tr key={r.account + r.currency}><Td>{r.account.replace("platform_revenue:", "").replace(/_/g, " ")}</Td><Td className="font-bold">{money(r.amount, r.currency)}</Td></tr>)}</Table></Card>
              <Card title="Payments processed (GMV)"><Table head={["Engine", "Payments", "Value"]} empty="No payments yet.">{gmv.map((g) => <tr key={g.engine + g.currency}><Td className="capitalize">{g.engine}</Td><Td>{g.count}</Td><Td>{money(g.amount, g.currency)}</Td></tr>)}</Table></Card>
            </div>
            <Card title="Trial balance"><Table head={["Account", "Currency", "Debits", "Credits", "Balance (Dr − Cr)"]} empty="No entries.">{tb.map((r) => <tr key={r.account + r.currency}><Td className="font-mono text-xs">{r.account}</Td><Td>{r.currency}</Td><Td>{money(r.debits, r.currency)}</Td><Td>{money(r.credits, r.currency)}</Td><Td className="font-bold">{money(r.balance, r.currency)}</Td></tr>)}</Table></Card>
          </div>
        );
      }}
    </AdminPage>
  );
}
