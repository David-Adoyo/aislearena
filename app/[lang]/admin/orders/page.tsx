import { listTicketOrders } from "@/lib/server/admin-directory";
import { AdminPage } from "@/components/app/admin-shell";
import { DIRECTORY_ROLES, OrdersTable, SearchBox } from "@/components/app/admin-directory";
import { Card } from "@/components/app/ui";

export default async function Orders({ searchParams }: PageProps<"/[lang]/admin/orders">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  return (
    <AdminPage path="/admin/orders" title="All ticket orders" roles={DIRECTORY_ROLES} sp={sp} subtitle="Every ticket order across all events, including guest checkouts.">
      {async () => (
        <Card>
          <SearchBox action="/admin/orders" q={q} placeholder="Reference, buyer email or name, or event" />
          <OrdersTable rows={await listTicketOrders(q)} />
        </Card>
      )}
    </AdminPage>
  );
}
