import Link from "next/link";
import { listOrganisations } from "@/lib/server/admin-directory";
import { AdminPage } from "@/components/app/admin-shell";
import { DIRECTORY_ROLES, directoryLink, SearchBox } from "@/components/app/admin-directory";
import { Card, dateOnly, money, SampleTag, Status, Table, Td } from "@/components/app/ui";

export default async function Organisations({ searchParams }: PageProps<"/[lang]/admin/organisations">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const type = sp.type === "vendor" || sp.type === "organiser" ? sp.type : undefined;
  return (
    <AdminPage path="/admin/organisations" title="Organisers & businesses" roles={DIRECTORY_ROLES} sp={sp} subtitle="Every service provider and event organiser, with their events, bookings and balance owed to them.">
      {async () => {
        const rows = await listOrganisations(q, type);
        return (
          <Card>
            <SearchBox action="/admin/organisations" q={q} placeholder="Name or web address"
              extra={<label className="block text-sm font-bold text-navy">Type<select name="type" defaultValue={type ?? ""} className="mt-1.5 block h-[46px] rounded-xl border-2 border-navy/15 bg-white px-3 text-[0.95rem]"><option value="">All</option><option value="vendor">Service providers</option><option value="organiser">Event organisers</option></select></label>} />
            <Table head={["Name", "Type", "Town", "Verification", "Members", "Events", "Bookings", "Balance owed", "Status", "Joined"]} empty="Nothing matches.">
              {rows.map((o) => (
                <tr key={o.id}>
                  <Td><Link href={`/admin/organisations/${o.id}`} className={directoryLink}>{o.name}</Link><SampleTag show={o.is_demo} />{o.founding_member && <span className="block text-xs text-apricot-deep">Founding member</span>}</Td>
                  <Td>{o.capabilities.replace("vendor", "service provider")}</Td><Td className="capitalize">{o.city ?? "—"}</Td><Td>{(o.verification ?? "—").replace(/_/g, " ")}</Td>
                  <Td>{o.members}</Td><Td>{o.events}</Td><Td>{o.bookings}</Td><Td>{money(o.balance, o.currency)}</Td><Td><Status value={o.status} /></Td><Td>{dateOnly(o.created_at)}</Td>
                </tr>
              ))}
            </Table>
          </Card>
        );
      }}
    </AdminPage>
  );
}
