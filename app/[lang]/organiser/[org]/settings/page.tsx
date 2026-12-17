import { loadOrg } from "@/lib/server/portal";
import { organiserNav } from "@/components/app/nav";
import { OrgSettings } from "@/components/app/org-shared";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Verification & settings" };

export default async function Settings({ params, searchParams }: PageProps<"/[lang]/organiser/[org]/settings">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "organiser", `/organiser/${slug}/settings`);
  return (
    <PortalShell eyebrow={org.name} title="Verification & settings" nav={organiserNav(org.slug, `/organiser/${org.slug}/settings`)}>
      <Flash sp={await searchParams} />
      <OrgSettings uid={v.id} org={org} portal="organiser" />
    </PortalShell>
  );
}
