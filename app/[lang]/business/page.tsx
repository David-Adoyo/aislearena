import Link from "next/link";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { CreateOrgForm } from "@/components/app/create-org";
import { Card, Flash, PortalShell, SampleTag } from "@/components/app/ui";

export const metadata = { title: "Business tools" };

export default async function BusinessHome({ searchParams }: PageProps<"/[lang]/business">) {
  const v = await requireViewer("/business");
  const mine = v.orgs.filter((o) => o.capabilities.includes("vendor"));
  return (
    <PortalShell eyebrow="For professionals" title="Business tools" nav={accountNav("/business", v)} subtitle="Receive enquiries, send quotations, take protected deposits and get paid out.">
      <Flash sp={await searchParams} />
      {mine.length > 0 && (
        <Card title="Your businesses" className="mb-6">
          <ul className="divide-y divide-line">{mine.map((o) => <li key={o.id} className="py-2.5"><Link href={`/business/${o.slug}`} className="font-bold text-navy underline decoration-apricot decoration-2 underline-offset-4 hover:decoration-navy">{o.name}</Link><SampleTag show={o.isDemo} /></li>)}</ul>
        </Card>
      )}
      <CreateOrgForm capability="vendor" />
    </PortalShell>
  );
}
