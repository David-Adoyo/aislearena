import { loadOrg } from "@/lib/server/portal";
import { organiserNav } from "@/components/app/nav";
import { PromoteView } from "@/components/app/billing-views";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Promote" };

export default async function Page({ params, searchParams }: PageProps<"/[lang]/organiser/[org]/promote">) {
  const { org: slug } = await params;
  const { org } = await loadOrg(slug, "organiser", `/organiser/${slug}/promote`);
  return (
    <PortalShell eyebrow={org.name} title="Promote" nav={organiserNav(org.slug, `/organiser/${org.slug}/promote`)}>
      <Flash sp={await searchParams} />
      <PromoteView org={org} portal="organiser" />
    </PortalShell>
  );
}
