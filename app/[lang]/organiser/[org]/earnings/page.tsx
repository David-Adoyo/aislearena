import { loadOrg } from "@/lib/server/portal";
import { organiserNav } from "@/components/app/nav";
import { OrgEarnings } from "@/components/app/org-shared";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Earnings & payouts" };

export default async function Earnings({ params, searchParams }: PageProps<"/[lang]/organiser/[org]/earnings">) {
  const { org: slug } = await params;
  const { v, org } = await loadOrg(slug, "organiser", `/organiser/${slug}/earnings`);
  return (
    <PortalShell eyebrow={org.name} title="Earnings & payouts" nav={organiserNav(org.slug, `/organiser/${org.slug}/earnings`)}>
      <Flash sp={await searchParams} />
      <OrgEarnings uid={v.id} org={org} portal="organiser" />
    </PortalShell>
  );
}
