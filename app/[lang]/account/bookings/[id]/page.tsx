import { notFound } from "next/navigation";
import { bookingDetail } from "@/lib/server/bookings";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { BookingView } from "@/components/app/booking-view";
import { Flash, PortalShell, SampleTag } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";

export const metadata = { title: "Booking" };

export default async function BookingPage({ params, searchParams }: PageProps<"/[lang]/account/bookings/[id]">) {
  const { id } = await params;
  const path = `/account/bookings/${id}`;
  const v = await requireViewer(path);
  const T = await pageT(params);
  const d = await bookingDetail(v.id, id);
  if (!d || d.role !== "customer") notFound();
  return (
    <PortalShell T={T} eyebrow={T("Booking {ref}", { ref: d.booking.reference })} title={d.booking.vendor} subtitle={<>{d.booking.project_title}<SampleTag show={d.booking.is_demo} T={T} /></>} nav={accountNav("/account/bookings", v, T)}>
      <Flash sp={await searchParams} T={T} />
      <BookingView d={d} path={path} T={T} />
    </PortalShell>
  );
}
