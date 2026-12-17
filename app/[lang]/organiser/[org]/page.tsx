import Link from "next/link";
import { orgEvents } from "@/lib/server/organisations";
import { loadOrg } from "@/lib/server/portal";
import { organiserNav } from "@/components/app/nav";
import { Card, dateTime, Flash, PortalShell, SampleTag, Status, Table, Td } from "@/components/app/ui";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Events" };

export default async function OrganiserEvents({ params, searchParams }: PageProps<"/[lang]/organiser/[org]">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "organiser", `/organiser/${slug}`);
  const rows = await orgEvents(v.id, org.id);
  return (
    <PortalShell eyebrow="Organiser" title={org.name} subtitle={<SampleTag show={org.is_demo} />} nav={organiserNav(org.slug, `/organiser/${org.slug}`)}
      actions={<ButtonLink href={`/organiser/${org.slug}/events/new`}>Create event</ButtonLink>}>
      <Flash sp={await searchParams} />
      <Card>
        <Table head={["Event", "Starts", "Sold", "Capacity", "Status"]} empty="No events yet. Create your first event — it goes on sale after a quick review.">
          {rows.map((e) => (
            <tr key={e.id}>
              <Td><Link href={`/organiser/${org.slug}/events/${e.id}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{e.title}</Link><SampleTag show={e.is_demo} /></Td>
              <Td>{dateTime(e.starts_at)}</Td><Td>{e.sold}{e.held ? <span className="text-ink-3"> (+{e.held} held)</span> : null}</Td><Td>{e.capacity}</Td><Td><Status value={e.status} /></Td>
            </tr>
          ))}
        </Table>
      </Card>
    </PortalShell>
  );
}
