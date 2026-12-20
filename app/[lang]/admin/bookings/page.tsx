import { listBookings } from "@/lib/server/admin-directory";
import { AdminPage } from "@/components/app/admin-shell";
import { BookingsTable, DIRECTORY_ROLES, SearchBox } from "@/components/app/admin-directory";
import { Card } from "@/components/app/ui";

export default async function Bookings({ searchParams }: PageProps<"/[lang]/admin/bookings">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  return (
    <AdminPage path="/admin/bookings" title="All bookings" roles={DIRECTORY_ROLES} sp={sp} subtitle="Every booking between customers and service providers, newest first.">
      {async () => (
        <Card>
          <SearchBox action="/admin/bookings" q={q} placeholder="Reference, customer email or business" />
          <BookingsTable rows={await listBookings(q)} />
        </Card>
      )}
    </AdminPage>
  );
}
