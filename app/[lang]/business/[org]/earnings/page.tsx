import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { OrgEarnings } from "@/components/app/org-shared";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Earnings & payouts" };

export default async function Earnings({ params, searchParams }: PageProps<"/[lang]/business/[org]/earnings">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/earnings`);
  return (
    <PortalShell eyebrow={org.name} title="Earnings & payouts" nav={businessNav(org.slug, `/business/${org.slug}/earnings`)}>
      <Flash sp={await searchParams} />
      <OrgEarnings uid={v.id} org={org} portal="vendor" />
    </PortalShell>
  );
}
