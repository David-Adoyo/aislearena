import { notFound } from "next/navigation";
import { enquiryDetail } from "@/lib/server/bookings";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { EnquiryView } from "@/components/app/enquiry-view";
import { Flash, PortalShell } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";

export const metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params, searchParams }: PageProps<"/[lang]/account/enquiries/[id]">) {
  const { id } = await params;
  const path = `/account/enquiries/${id}`;
  const v = await requireViewer(path);
  const T = await pageT(params);
  const d = await enquiryDetail(v.id, id);
  if (!d || d.role !== "customer") notFound();
  return (
    <PortalShell T={T} eyebrow={T("Enquiry")} title={d.enquiry.vendor} nav={accountNav("", v, T)}>
      <Flash sp={await searchParams} T={T} />
      <EnquiryView d={d} path={path} T={T} />
    </PortalShell>
  );
}
