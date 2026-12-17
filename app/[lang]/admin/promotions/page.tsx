import { adminPullPromotionAction } from "@/lib/actions/billing";
import { adminPromotions, placementInfo } from "@/lib/server/billing";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateOnly, Input, money, Status, Table, Td } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Promotions({ searchParams }: PageProps<"/[lang]/admin/promotions">) {
  return (
    <AdminPage path="/admin/promotions" title="Sponsored placements" roles={["trust_safety", "operations"]} sp={await searchParams}>
      {async () => {
        const rows = await adminPromotions();
        return <Card><Table head={["Organisation", "What", "Placement", "Dates", "Paid", "Status", ""]} empty="No current or upcoming placements.">{rows.map((r) => (
          <tr key={r.id}><Td>{r.org}</Td><Td>{r.target}</Td><Td>{placementInfo[r.placement].name}</Td><Td>{dateOnly(r.starts_at)} – {dateOnly(r.ends_at)}</Td><Td>{r.amount != null ? money(r.amount, r.currency!) : "—"}</Td><Td><Status value={r.status} /></Td>
            <Td><form action={adminPullPromotionAction} className="flex gap-2"><input type="hidden" name="promotion" value={r.id} /><Input name="reason" placeholder="Reason" required minLength={5} className="!h-8 !text-xs" /><Submit variant="secondary" className="!h-8 !px-3 !text-xs">Pull</Submit></form></Td></tr>
        ))}</Table></Card>;
      }}
    </AdminPage>
  );
}
