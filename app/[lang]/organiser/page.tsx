import Link from "next/link";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { CreateOrgForm } from "@/components/app/create-org";
import { Card, Flash, PortalShell, SampleTag } from "@/components/app/ui";

export const metadata = { title: "Organiser tools" };

export default async function OrganiserHome({ searchParams }: PageProps<"/[lang]/organiser">) {
  const v = await requireViewer("/organiser");
  const mine = v.orgs.filter((o) => o.capabilities.includes("organiser"));
  return (
    <PortalShell eyebrow="For event organisers" title="Organiser tools" nav={accountNav("/organiser", v)} subtitle="Sell tickets with fraud-resistant QR codes, run your gates and get settled after the event.">
      <Flash sp={await searchParams} />
      {mine.length > 0 && (
        <Card title="Your organisations" className="mb-6">
          <ul className="divide-y divide-line">{mine.map((o) => <li key={o.id} className="py-2.5"><Link href={`/organiser/${o.slug}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{o.name}</Link><SampleTag show={o.isDemo} /></li>)}</ul>
        </Card>
      )}
      <CreateOrgForm capability="organiser" />
    </PortalShell>
  );
}
