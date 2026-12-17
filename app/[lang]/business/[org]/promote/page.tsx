import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { PromoteView } from "@/components/app/billing-views";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Promote" };

export default async function Page({ params, searchParams }: PageProps<"/[lang]/business/[org]/promote">) {
  const { org: slug } = await params;
  const { org } = await loadOrg(slug, "vendor", `/business/${slug}/promote`);
  return (
    <PortalShell eyebrow={org.name} title="Promote" nav={businessNav(org.slug, `/business/${org.slug}/promote`)}>
      <Flash sp={await searchParams} />
      <PromoteView org={org} portal="business" />
    </PortalShell>
  );
}
