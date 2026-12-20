import Link from "next/link";
import { listAccounts } from "@/lib/server/admin-directory";
import { AdminPage } from "@/components/app/admin-shell";
import { DIRECTORY_ROLES, directoryLink, SearchBox } from "@/components/app/admin-directory";
import { Card, dateOnly, SampleTag, Table, Td } from "@/components/app/ui";

export default async function Accounts({ searchParams }: PageProps<"/[lang]/admin/accounts">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  return (
    <AdminPage path="/admin/accounts" title="All accounts" roles={DIRECTORY_ROLES} sp={sp} subtitle="Every customer, professional, organiser and staff account. Open one to see their organisations, bookings and tickets.">
      {async () => {
        const rows = await listAccounts(q);
        return (
          <Card>
            <SearchBox action="/admin/accounts" q={q} placeholder="Email, phone or name" />
            <Table head={["Account", "Phone", "Organisations", "Bookings", "Ticket orders", "Staff", "Joined"]} empty="No accounts match.">
              {rows.map((a) => (
                <tr key={a.id}>
                  <Td><Link href={`/admin/accounts/${a.id}`} className={directoryLink}>{a.email ?? a.phone ?? a.id.slice(0, 8)}</Link><SampleTag show={a.is_demo} />{a.name && <span className="block text-xs text-ink-3">{a.name}</span>}</Td>
                  <Td>{a.phone ?? "—"}</Td><Td className="max-w-[18rem]">{a.orgs ?? "—"}</Td><Td>{a.bookings}</Td><Td>{a.orders}</Td>
                  <Td>{a.staff_role?.replace(/_/g, " ") ?? "—"}</Td><Td>{dateOnly(a.created_at)}</Td>
                </tr>
              ))}
            </Table>
            {rows.length === 200 && <p className="mt-3 text-xs text-ink-3">Showing the newest 200. Search to narrow down.</p>}
          </Card>
        );
      }}
    </AdminPage>
  );
}
