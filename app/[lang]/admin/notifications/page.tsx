import { saveTemplateAction } from "@/lib/actions/admin";
import { notificationLog, templates } from "@/lib/server/admin";
import { AdminPage } from "@/components/app/admin-shell";
import { Card, dateTime, Field, Input, Status, Table, Td, Textarea } from "@/components/app/ui";
import { Submit } from "@/components/app/client";

export default async function Notifications({ searchParams }: PageProps<"/[lang]/admin/notifications">) {
  return (
    <AdminPage path="/admin/notifications" title="Notifications" roles={["operations", "content", "support"]} sp={await searchParams} subtitle="Templates use {{variables}}. Email sends through Resend when configured; otherwise messages are logged only.">
      {async () => {
        const [tpl, log] = await Promise.all([templates(), notificationLog()]);
        return (
          <div className="space-y-6">
            <Card title="Delivery log"><Table head={["Sent", "Template", "Channel", "To", "Status"]} empty="Nothing sent yet.">{log.map((n) => <tr key={n.id}><Td>{dateTime(n.created_at)}</Td><Td>{n.template_key}</Td><Td>{n.channel}</Td><Td>{n.to_address ?? "—"}</Td><Td><Status value={n.status} />{n.error && <span className="block text-xs text-error">{n.error}</span>}</Td></tr>)}</Table></Card>
            {tpl.map((t) => (
              <Card key={t.key} title={`${t.key} · ${t.channel}`}>
                <form action={saveTemplateAction} className="space-y-3"><input type="hidden" name="key" value={t.key} />
                  {t.channel === "email" && <Field label="Subject"><Input name="subject" defaultValue={t.subject} maxLength={200} /></Field>}
                  <Field label="Body"><Textarea name="body" defaultValue={t.body} rows={4} maxLength={4000} /></Field>
                  <Submit variant="secondary">Save</Submit></form>
              </Card>
            ))}
          </div>
        );
      }}
    </AdminPage>
  );
}
