-- Reminders and notification preferences (masterplan §11).
-- Essential messages (sign-in codes, receipts, tickets, booking confirmations) always go out;
-- reminders follow each person's preferences.

alter table public.notification_preferences
  add column if not exists event_reminders boolean not null default true,
  add column if not exists payment_reminders boolean not null default true,
  add column if not exists booking_reminders boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

-- One row per reminder actually queued, so a reminder is never sent twice even if the job runs again.
create table if not exists public.reminders_sent (
  kind text not null,
  ref_id uuid not null,
  recipient citext not null,
  sent_at timestamptz not null default now(),
  primary key (kind, ref_id, recipient)
);
alter table public.reminders_sent enable row level security;
revoke all on public.reminders_sent from anon, authenticated;

insert into public.notification_templates (key, channel, subject, body) values
  ('event_reminder.email', 'email', 'Tomorrow: {{event}}',
   'Hi {{name}},\n\n{{event}} is tomorrow: {{when}} at {{venue}}.\nYou have {{count}} ticket(s) under order {{reference}}. Show the QR code at the gate; it works offline, and a screenshot works too.\n\nView my tickets: {{url}}\n\n— Aisle & Arena'),
  ('event_reminder.sms', 'sms', '', 'Aisle & Arena: {{event}} is tomorrow, {{when}} at {{venue}}. Your tickets: {{url}}'),
  ('payment_due.email', 'email', 'Payment due {{due}}: {{vendor}}',
   'Hi {{name}},\n\nA payment for your booking {{reference}} with {{vendor}} is due {{due}}.\n{{label}}: {{amount}}\n\nPay by M-Pesa or card: {{url}}\n\n— Aisle & Arena'),
  ('payment_due.sms', 'sms', '', 'Aisle & Arena: {{label}} of {{amount}} for {{vendor}} ({{reference}}) is due {{due}}. Pay: {{url}}'),
  ('booking_upcoming.email', 'email', 'Coming up: {{vendor}} on {{date}}',
   'Hi {{name}},\n\nA reminder that {{vendor}} is booked for {{date}} (booking {{reference}}). If anything has changed, message them from your booking page.\n\nView booking: {{url}}\n\n— Aisle & Arena'),
  ('booking_upcoming_vendor.email', 'email', 'Coming up: booking {{reference}} on {{date}}',
   'Hi,\n\nA reminder that {{business}} has a confirmed booking on {{date}} for {{customer}} (booking {{reference}}). Check the details and message the client from your dashboard.\n\nView booking: {{url}}\n\n— Aisle & Arena')
on conflict (key) do update set subject = excluded.subject, body = excluded.body;
