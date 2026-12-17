import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { OrgSettings } from "@/components/app/org-shared";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Verification & settings" };

export default async function Settings({ params, searchParams }: PageProps<"/[lang]/business/[org]/settings">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "vendor", `/business/${slug}/settings`);
  return (
    <PortalShell eyebrow={org.name} title="Verification & settings" nav={businessNav(org.slug, `/business/${org.slug}/settings`)}>
      <Flash sp={await searchParams} />
      <OrgSettings uid={v.id} org={org} portal="vendor" />
    </PortalShell>
  );
}
