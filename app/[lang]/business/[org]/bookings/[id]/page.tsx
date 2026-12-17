import { notFound } from "next/navigation";
import { bookingDetail } from "@/lib/server/bookings";
import { loadOrg } from "@/lib/server/portal";
import { businessNav } from "@/components/app/nav";
import { BookingView } from "@/components/app/booking-view";
import { Flash, PortalShell, SampleTag } from "@/components/app/ui";

export const metadata = { title: "Booking" };

export default async function VendorBooking({ params, searchParams }: PageProps<"/[lang]/business/[org]/bookings/[id]">) {
  const { org: slug, id } = await params;
  const path = `/business/${slug}/bookings/${id}`;
  const { v, org } = await loadOrg(slug, "vendor", path);
  const d = await bookingDetail(v.id, id);
  if (!d || d.role !== "vendor" || d.booking.organisation_id !== org.id) notFound();
  return (
    <PortalShell eyebrow={org.name} title={`Booking ${d.booking.reference}`} subtitle={<SampleTag show={d.booking.is_demo} />} nav={businessNav(org.slug, `/business/${org.slug}/bookings`)}>
      <Flash sp={await searchParams} />
      <BookingView d={d} path={path} />
    </PortalShell>
  );
}
