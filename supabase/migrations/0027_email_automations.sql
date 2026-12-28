-- Email automations (docs/marketing-automation.md, step 1).
-- A consent-based mailing list, and the texts of the automated emails. Sends are recorded in
-- reminders_sent (0024), so each email goes to each person once.

-- Who agreed to news and offers by email, where they agreed, and whether they have since left.
-- Only people with unsubscribed_at null receive marketing emails. The token is the
-- one-click unsubscribe key in every marketing email; it reveals nothing else.
create table if not exists public.marketing_contacts (
  email citext primary key,
  user_id uuid references auth.users (id) on delete set null,
  source text not null check (source in ('newsletter', 'checkout', 'account')),
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  token uuid not null default gen_random_uuid() unique,
  is_demo boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists marketing_contacts_user on public.marketing_contacts (user_id);
alter table public.marketing_contacts enable row level security;
revoke all on public.marketing_contacts from anon, authenticated;

insert into public.notification_templates (key, channel, subject, body) values
  -- Welcome series: consented contacts only (day 0, day 2, day 6).
  ('welcome_1.email', 'email', 'Karibu to Aisle & Arena',
   'Hi there,\n\nThanks for joining Aisle & Arena, the one place in Kenya to plan a celebration, book the people who make it happen and get tickets to the events worth going to.\n\nHere is what you can do:\n• Plan for free: a checklist, budget, guest list and schedule for your event.\n• Book with confidence: send one request and compare itemised quotes from photographers, caterers, venues and more.\n• Get tickets by M-Pesa: your QR ticket lives on your phone.\n\nExplore Aisle & Arena: {{url}}\n\nUnsubscribe: {{unsubscribe}}'),
  ('welcome_2.email', 'email', 'Planning something? Start with a free checklist',
   'Hi there,\n\nWeddings, ruracio, birthdays and company events all go smoother with a plan. Tell us the occasion, the date and roughly how many guests, and we will set up a checklist and a budget split you can share with everyone involved.\n\nIt is free, and you can invite your partner, family or committee to plan with you.\n\nStart planning: {{url}}\n\nUnsubscribe: {{unsubscribe}}'),
  ('welcome_3.email', 'email', 'What''s on in Kenya',
   'Hi there,\n\nConcerts, festivals, comedy nights, conferences and food fairs are listed on Aisle & Arena with tickets you can pay for by M-Pesa or card. Your ticket arrives as a QR code that works offline at the gate.\n\n{{events}}\n\nSee what''s on: {{url}}\n\nUnsubscribe: {{unsubscribe}}'),
  -- Win-back: consented contacts quiet for 90 days, once.
  ('winback.email', 'email', 'It''s been a while: here''s what''s on',
   'Hi there,\n\nIt has been a few months, so here is a quick look at what is happening on Aisle & Arena.\n\n{{events}}\n\nPlanning something of your own? Your checklist, budget and quotes are where you left them.\n\nSee what''s on: {{url}}\n\nUnsubscribe: {{unsubscribe}}'),
  -- Service emails about something the person started; each follows their notification settings.
  ('checkout_abandoned.email', 'email', 'Your tickets for {{event}} are still available',
   'Hi {{name}},\n\nYou started buying tickets for {{event}} ({{when}}, {{venue}}) but the payment did not go through, so the tickets were released.\n\nTickets are still on sale. If you would still like to go, you can pick up where you left off.\n\nGet tickets: {{url}}'),
  ('event_followup.email', 'email', 'Thanks for coming to {{event}}',
   'Hi {{name}},\n\nThanks for being at {{event}}. We hope it was a great one.\n\n{{review_line}}\n\nSee the event page: {{url}}'),
  ('organiser_onboarding_1.email', 'email', 'Put your first event on sale',
   'Hi,\n\nWelcome to Aisle & Arena, {{business}}. Your organiser account is ready; here is how to get your first event on sale:\n1. Create the event: date, venue, description and a cover photo.\n2. Add ticket types: early bird, regular, VIP or group, each with its own price and sales window.\n3. Submit it for a quick review, then share the link.\n\nCreate your first event: {{url}}'),
  ('organiser_onboarding_2.email', 'email', 'Need a hand with your first event?',
   'Hi,\n\n{{business}} has no events on sale yet. Setting one up takes about ten minutes, and it is free: you only pay a fee on paid tickets, and free events cost nothing.\n\nIf something is in the way, reply to this email or write to support@aislearena.co.ke and we will help.\n\nCreate an event: {{url}}'),
  ('vendor_onboarding_1.email', 'email', 'Finish your profile to start getting enquiries',
   'Hi,\n\nWelcome to Aisle & Arena, {{business}}. Customers can only find you once your profile is live. To finish it:\n1. Add a clear description of what you offer and where.\n2. Upload real photos of your work.\n3. Add a starting price so people know what to expect.\n4. Publish it.\n\nFinish your profile: {{url}}'),
  ('vendor_onboarding_2.email', 'email', 'Your profile isn''t live yet',
   'Hi,\n\n{{business}} does not have a live profile yet, so customers can''t find you or send you enquiries. Listing is free and you only pay commission when you are booked.\n\nIf you are stuck, reply to this email or write to support@aislearena.co.ke.\n\nFinish your profile: {{url}}'),
  ('enquiry_nudge.email', 'email', 'A customer is waiting for your reply',
   'Hi,\n\n{{customer}} sent {{business}} an enquiry{{event_date}} and has not had a reply yet. Customers usually book the business that answers first, so a quick reply or quote makes a difference.\n\nReply now: {{url}}')
on conflict (key) do update set subject = excluded.subject, body = excluded.body;
