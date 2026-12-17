import { notFound } from "next/navigation";
import { bookingDetail } from "@/lib/server/bookings";
import { requireViewer } from "@/lib/server/session";
import { accountNav } from "@/components/app/nav";
import { BookingView } from "@/components/app/booking-view";
import { Flash, PortalShell, SampleTag } from "@/components/app/ui";

export const metadata = { title: "Booking" };

export default async function BookingPage({ params, searchParams }: PageProps<"/[lang]/account/bookings/[id]">) {
  const { id } = await params;
  const path = `/account/bookings/${id}`;
  const v = await requireViewer(path);
  const d = await bookingDetail(v.id, id);
  if (!d || d.role !== "customer") notFound();
  return (
    <PortalShell eyebrow={`Booking ${d.booking.reference}`} title={d.booking.vendor} subtitle={<>{d.booking.project_title}<SampleTag show={d.booking.is_demo} /></>} nav={accountNav("/account/bookings", v)}>
      <Flash sp={await searchParams} />
      <BookingView d={d} path={path} />
    </PortalShell>
  );
}
