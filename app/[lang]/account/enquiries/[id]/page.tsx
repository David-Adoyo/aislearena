import { notFound } from "next/navigation";
import { enquiryDetail } from "@/lib/server/bookings";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { EnquiryView } from "@/components/app/enquiry-view";
import { Flash, PortalShell } from "@/components/app/ui";

export const metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params, searchParams }: PageProps<"/[lang]/account/enquiries/[id]">) {
  const { id } = await params;
  const path = `/account/enquiries/${id}`;
  const v = await requireViewer(path);
  const d = await enquiryDetail(v.id, id);
  if (!d || d.role !== "customer") notFound();
  return (
    <PortalShell eyebrow="Enquiry" title={d.enquiry.vendor} nav={accountNav("", v)}>
      <Flash sp={await searchParams} />
      <EnquiryView d={d} path={path} />
    </PortalShell>
  );
}
