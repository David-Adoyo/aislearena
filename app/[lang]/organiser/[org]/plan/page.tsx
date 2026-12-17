import { loadOrg } from "@/lib/server/portal";
import { organiserNav } from "@/components/app/nav";
import { PlanView } from "@/components/app/billing-views";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Plan & billing" };

export default async function Page({ params, searchParams }: PageProps<"/[lang]/organiser/[org]/plan">) {
  const { org: slug } = await params;
  const { org } = await loadOrg(slug, "organiser", `/organiser/${slug}/plan`);
  return (
    <PortalShell eyebrow={org.name} title="Plan & billing" nav={organiserNav(org.slug, `/organiser/${org.slug}/plan`)}>
      <Flash sp={await searchParams} />
      <PlanView org={org} portal="organiser" />
    </PortalShell>
  );
}
