import Link from "next/link";
import { vendorEnquiries } from "@/lib/server/bookings";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { Card, dateOnly, Flash, money, PortalShell, SampleTag, Status, Table, Td } from "@/components/app/ui";

export const metadata = { title: "Enquiries" };

export default async function Enquiries({ params, searchParams }: PageProps<"/[lang]/business/[org]/enquiries">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/enquiries`);
  const rows = await vendorEnquiries(v.id, org.id);
  return (
    <PortalShell eyebrow={org.name} title="Enquiries" nav={businessNav(org.slug, `/business/${org.slug}/enquiries`, { enquiries: rows.filter((e) => e.status === "open").length })}>
      <Flash sp={await searchParams} />
      <Card>
        <Table head={["Received", "Occasion", "Date", "Guests", "Budget", "Status"]} empty="No enquiries yet. Keep your listings live and your profile complete.">
          {rows.map((e) => (
            <tr key={e.id}>
              <Td><Link href={`/business/${org.slug}/enquiries/${e.id}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{dateOnly(e.created_at)}</Link><SampleTag show={e.is_demo} /></Td>
              <Td className="capitalize">{e.occasion.replace(/-/g, " ")}{e.city ? ` · ${e.city}` : ""}</Td><Td>{e.event_date ? dateOnly(e.event_date) : "Flexible"}</Td>
              <Td>{e.guest_count ?? "—"}</Td><Td>{e.budget ? money(e.budget, e.currency) : "—"}</Td><Td><Status value={e.status} /></Td>
            </tr>
          ))}
        </Table>
      </Card>
    </PortalShell>
  );
}
