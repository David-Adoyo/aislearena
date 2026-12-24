import { requireViewer } from "@/lib/server/session";
import { getPrefs, recentMessages } from "@/lib/server/reminders";
import { notificationPrefsAction } from "@/lib/actions/account";
import { accountNav } from "@/components/app/nav";
import { Card, dateTime, Flash, Notice, PortalShell, Status, Table, Td } from "@/components/app/ui";
import { pageT } from "@/lib/app-i18n";
import { Submit } from "@/components/app/client";

export const metadata = { title: "Notifications", robots: { index: false } };

function Toggle({ name, label, hint, on }: { name: string; label: string; hint: string; on: boolean }) {
  return (
    <label className="flex items-start gap-3 border-b border-sand py-4 last:border-0">
      <input type="checkbox" name={name} defaultChecked={on} className="mt-1 h-5 w-5 shrink-0 accent-navy" />
      <span><span className="block font-semibold text-navy">{label}</span><span className="block text-sm text-ink-2">{hint}</span></span>
    </label>
  );
}

const channelLabel: Record<string, string> = { email: "Email", sms: "Text message", whatsapp: "WhatsApp" };

export default async function Notifications({ params, searchParams }: PageProps<"/[lang]/account/notifications">) {
  const v = await requireViewer("/account/notifications");
  const T = await pageT(params);
  const sp = await searchParams;
  const loaded = await Promise.all([getPrefs(v.id), recentMessages(v.id)]).catch(() => null);
  if (!loaded) {
    return (
      <PortalShell T={T} eyebrow={T("My account")} title={T("Notifications")} nav={accountNav("/account/notifications", v, T)}>
        <Notice tone="info">{T("Notification settings are being set up. Please check back shortly; your essential messages are still sent as normal.")}</Notice>
      </PortalShell>
    );
  }
  const [p, msgs] = loaded;
  return (
    <PortalShell T={T} eyebrow={T("My account")} title={T("Notifications")} nav={accountNav("/account/notifications", v, T)}
      subtitle={T("Choose which reminders you get and how. Sign-in codes, receipts, tickets and booking confirmations are always sent, because you need them.")}>
      <Flash sp={sp} T={T} />
      <div className="grid min-w-0 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card title={T("Your settings")}>
          <form action={notificationPrefsAction}>
            <fieldset>
              <legend className="caps text-xs font-bold text-apricot-deep">{T("How to reach you")}</legend>
              <Toggle name="email" label={T("Email")} hint={T("To {email}.", { email: v.email ?? T("your email address") })} on={p.email} />
              <Toggle name="sms" label={T("Text message")} hint={T("To the phone number on your account, where we have one.")} on={p.sms} />
            </fieldset>
            <fieldset className="mt-6">
              <legend className="caps text-xs font-bold text-apricot-deep">{T("Reminders")}</legend>
              <Toggle name="event_reminders" label={T("Event reminders")} hint={T("The day before an event you have tickets for.")} on={p.event_reminders} />
              <Toggle name="payment_reminders" label={T("Payment reminders")} hint={T("Three days before, and on the day, a booking payment is due.")} on={p.payment_reminders} />
              <Toggle name="booking_reminders" label={T("Booking reminders")} hint={T("Two days before a booked service, for you and for businesses you run.")} on={p.booking_reminders} />
            </fieldset>
            <fieldset className="mt-6">
              <legend className="caps text-xs font-bold text-apricot-deep">{T("News and offers")}</legend>
              <Toggle name="marketing_email" label={T("Ideas and offers by email")} hint={T("Occasional event ideas and offers. Off unless you turn it on; you can stop any time.")} on={p.marketing_email} />
            </fieldset>
            <div className="mt-6"><Submit>{T("Save settings")}</Submit></div>
          </form>
        </Card>
        <Card title={T("Recent messages")}>
          <Table T={T} head={[T("Message"), T("Sent by"), T("Status"), T("When")]} empty={T("No messages yet.")}>
            {msgs.map((m) => (
              <tr key={m.id}>
                <Td>{m.subject}</Td>
                <Td>{T(channelLabel[m.channel] ?? m.channel)}</Td>
                <Td><Status value={m.status === "sent" ? "completed" : m.status === "failed" ? "cancelled" : "pending"} label={m.status === "sent" ? T("sent") : m.status === "failed" ? T("not delivered") : T("not sent")} /></Td>
                <Td className="whitespace-nowrap">{dateTime(m.created_at, undefined, T.locale)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
    </PortalShell>
  );
}
