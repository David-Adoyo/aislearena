-- 0007 Messaging, notifications, consents, reviews, reports, disputes, risk signals,
-- plans/entitlements/subscriptions, sponsored promotions, AI request log.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  enquiry_id uuid references public.enquiries (id) on delete cascade,
  booking_id uuid references public.bookings (id),
  ticket_order_id uuid references public.ticket_orders (id),
  organisation_id uuid references public.organisations (id),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);
create unique index conversations_enquiry_uniq on public.conversations (enquiry_id) where enquiry_id is not null;

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  last_read_at timestamptz,
  blocked boolean not null default false,
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid references auth.users (id),
  body text not null check (length(body) between 1 and 5000),
  kind text not null default 'user' check (kind in ('user', 'system')),
  contact_detected boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);

create or replace function public.is_conversation_participant(p_conv uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_participants where conversation_id = p_conv and user_id = auth.uid())
      or exists (select 1 from conversations c where c.id = p_conv and c.organisation_id is not null and is_org_member(c.organisation_id))
$$;

-- Notifications -----------------------------------------------------------
create table public.notification_templates (
  key text primary key,
  channel text not null check (channel in ('email', 'sms', 'in_app', 'whatsapp')),
  subject text not null default '',
  body text not null,
  transactional boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.notification_templates (key, channel, subject, body) values
  ('booking_confirmed.email', 'email', 'Booking confirmed: {{vendor}} on {{date}}',
   'Hi {{name}},\n\nYour booking {{reference}} with {{vendor}} is confirmed.\nTotal: {{total}}\nPaid so far: {{paid}}\nNext payment: {{next_due}}\n\nView your booking: {{url}}\n\n— Aisle & Arena'),
  ('booking_confirmed.sms', 'sms', '', 'Aisle & Arena: booking {{reference}} with {{vendor}} confirmed. Paid {{paid}} of {{total}}. Details: {{url}}'),
  ('tickets_issued.email', 'email', 'Your tickets for {{event}}', 'Hi {{name}},\n\nYour order {{reference}} is confirmed. Your tickets are in your account: {{url}}\n\nShow the QR code at the gate.'),
  ('enquiry_received.email', 'email', 'New enquiry from {{customer}}', 'You have a new enquiry for {{date}} ({{guests}} guests). Reply within 24 hours: {{url}}'),
  ('quotation_sent.email', 'email', '{{vendor}} sent you a quotation', '{{vendor}} sent quotation version {{version}} for {{total}}. Compare and accept: {{url}}'),
  ('sign_in_code.email', 'email', 'Your Aisle & Arena sign-in code', 'Your sign-in code is {{code}}. It expires in 10 minutes. If you did not request it, ignore this email.'),
  ('payout_details_changed.email', 'email', 'Payout details changed', 'The payout details for {{org}} were changed. Payouts resume after {{usable_from}}. If this was not you, contact support immediately.');

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  to_address text,
  template_key text not null,
  channel text not null,
  subject text not null default '',
  body text not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  provider_reference text,
  error text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.notification_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email boolean not null default true,
  sms boolean not null default true,
  marketing_email boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end time
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  email citext,
  purpose text not null,
  granted boolean not null,
  source text not null,
  at timestamptz not null default now()
);

-- Reviews -----------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id),
  organisation_id uuid not null references public.organisations (id),
  booking_id uuid unique references public.bookings (id),
  ticket_order_id uuid references public.ticket_orders (id),
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  body text not null check (length(body) between 10 and 3000),
  status text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  moderation_note text,
  created_at timestamptz not null default now(),
  check (num_nonnulls(booking_id, ticket_order_id) = 1),
  unique (ticket_order_id, author_id)
);
create table public.review_replies (
  review_id uuid primary key references public.reviews (id) on delete cascade,
  author_id uuid not null references auth.users (id),
  body text not null check (length(body) between 2 and 2000),
  created_at timestamptz not null default now()
);

-- Reviews only from completed bookings or checked-in attendees, within the window.
create or replace function public.submit_review(p_booking uuid, p_order uuid, p_rating integer, p_title text, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_id uuid; v_window integer := setting_int('review_window_days'); b record; o record;
begin
  if p_booking is not null then
    select * into b from bookings where id = p_booking and customer_id = auth.uid();
    if not found or b.status not in ('completed', 'closed') then raise exception 'reviews open once the booking is completed' using errcode = 'check_violation'; end if;
    if coalesce(b.completed_at, b.updated_at) + make_interval(days => v_window) < now() then raise exception 'the review window has closed'; end if;
    v_org := b.organisation_id;
  else
    select o2.*, e.organisation_id as org into o from ticket_orders o2 join public_events e on e.id = o2.event_id where o2.id = p_order and o2.buyer_id = auth.uid();
    if not found or not exists (select 1 from tickets where order_id = p_order and status = 'checked_in') then
      raise exception 'reviews open to checked-in attendees' using errcode = 'check_violation';
    end if;
    v_org := o.org;
  end if;
  insert into reviews (author_id, organisation_id, booking_id, ticket_order_id, rating, title, body)
    values (auth.uid(), v_org, p_booking, p_order, p_rating, coalesce(p_title, ''), p_body) returning id into v_id;
  return v_id;
end $$;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users (id),
  entity_type text not null check (entity_type in ('listing', 'event', 'message', 'review', 'organisation', 'user')),
  entity_id text not null,
  reason text not null,
  detail text not null default '',
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  handled_by uuid,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings (id),
  ticket_order_id uuid references public.ticket_orders (id),
  opened_by uuid not null references auth.users (id),
  organisation_id uuid not null references public.organisations (id),
  reason text not null,
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved_customer', 'resolved_vendor', 'resolved_split', 'withdrawn')),
  resolution_note text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(booking_id, ticket_order_id) = 1)
);
create unique index disputes_one_open_booking on public.disputes (booking_id) where status in ('open', 'under_review');
create table public.dispute_evidence (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes (id) on delete cascade,
  author_id uuid not null references auth.users (id),
  body text not null,
  created_at timestamptz not null default now()
);

-- Open dispute: freezes the booking (status disputed) and therefore its payouts.
create or replace function public.open_dispute(p_booking uuid, p_reason text) returns uuid language plpgsql security definer set search_path = public as $$
declare b record; v_id uuid;
begin
  select * into b from bookings where id = p_booking for update;
  if not found or not (b.customer_id = auth.uid() or is_org_member(b.organisation_id, array['owner', 'admin']::member_role[])) then
    raise exception 'not allowed' using errcode = 'insufficient_privilege';
  end if;
  insert into disputes (booking_id, opened_by, organisation_id, reason) values (p_booking, auth.uid(), b.organisation_id, p_reason) returning id into v_id;
  update bookings set status = 'disputed' where id = p_booking;
  perform audit('dispute.opened', 'dispute', v_id::text, jsonb_build_object('booking', p_booking), b.organisation_id);
  return v_id;
end $$;

create table public.risk_signals (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  signal text not null,
  score integer not null check (score between 1 and 100),
  detail jsonb not null default '{}'::jsonb,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Plans & entitlements ----------------------------------------------------
create table public.plans (
  key text primary key,
  audience text not null check (audience in ('vendor', 'organiser')),
  name text not null,
  price_monthly jsonb not null default '{}'::jsonb,
  active boolean not null default true
);
create table public.entitlements (
  plan_key text not null references public.plans (key) on delete cascade,
  key text not null,
  value jsonb not null,
  primary key (plan_key, key)
);
insert into public.plans (key, audience, name, price_monthly) values
  ('vendor_free', 'vendor', 'Free', '{}'), ('vendor_pro', 'vendor', 'Pro', '{"KES": 250000}');
insert into public.entitlements (plan_key, key, value) values
  ('vendor_free', 'max_listings', '2'), ('vendor_free', 'portfolio_items', '12'), ('vendor_free', 'team_seats', '1'), ('vendor_free', 'analytics_level', '"basic"'),
  ('vendor_pro', 'max_listings', '15'), ('vendor_pro', 'portfolio_items', '100'), ('vendor_pro', 'team_seats', '5'), ('vendor_pro', 'analytics_level', '"advanced"');

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  plan_key text not null references public.plans (key),
  status text not null default 'active' check (status in ('trialing', 'active', 'past_due', 'cancelled')),
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);
create unique index subscriptions_one_active on public.subscriptions (organisation_id) where status in ('trialing', 'active', 'past_due');

create or replace function public.entitlement(p_org uuid, p_key text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(
    (select e.value from subscriptions s join entitlements e on e.plan_key = s.plan_key
      where s.organisation_id = p_org and s.status in ('trialing', 'active', 'past_due') and e.key = p_key),
    (select value from entitlements where plan_key = 'vendor_free' and key = p_key))
$$;

-- Enforce listing limit via entitlements (code checks entitlements, not plan names).
create or replace function private.enforce_listing_limit() returns trigger language plpgsql as $$
declare v_max integer; v_count integer;
begin
  if new.is_demo then return new; end if;
  v_max := (public.entitlement(new.organisation_id, 'max_listings') #>> '{}')::integer;
  select count(*) into v_count from public.listings where organisation_id = new.organisation_id and status <> 'removed' and id <> new.id;
  if v_max is not null and v_count >= v_max then raise exception 'your plan allows % listings', v_max using errcode = 'check_violation'; end if;
  return new;
end $$;
create trigger listings_limit before insert on public.listings for each row execute function private.enforce_listing_limit();

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  listing_id uuid references public.listings (id),
  event_id uuid references public.public_events (id),
  placement text not null check (placement in ('category_top', 'events_featured', 'home_featured')),
  scope_value text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'active', 'ended', 'cancelled')),
  label text not null default 'Sponsored' check (label = 'Sponsored'),
  created_at timestamptz not null default now(),
  check (num_nonnulls(listing_id, event_id) = 1),
  check (ends_at > starts_at)
);

create table public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id),
  feature text not null,
  input jsonb not null,
  output jsonb,
  sources jsonb not null default '[]'::jsonb,
  provider text not null default 'rules',
  cost_micros bigint not null default 0,
  created_at timestamptz not null default now()
);

-- RLS ----------------------------------------------------------------------
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.notification_templates enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.consents enable row level security;
alter table public.reviews enable row level security;
alter table public.review_replies enable row level security;
alter table public.reports enable row level security;
alter table public.disputes enable row level security;
alter table public.dispute_evidence enable row level security;
alter table public.risk_signals enable row level security;
alter table public.plans enable row level security;
alter table public.entitlements enable row level security;
alter table public.subscriptions enable row level security;
alter table public.promotions enable row level security;
alter table public.ai_requests enable row level security;

create policy conv_read on public.conversations for select to authenticated using (public.is_conversation_participant(id) or public.is_platform_staff(array['support', 'trust_safety']::public.staff_role[]));
create policy convp_read on public.conversation_participants for select to authenticated using (public.is_conversation_participant(conversation_id));
create policy convp_update on public.conversation_participants for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy msg_read on public.messages for select to authenticated using (public.is_conversation_participant(conversation_id) or public.is_platform_staff(array['support', 'trust_safety']::public.staff_role[]));
create policy msg_insert on public.messages for insert to authenticated with check (sender_id = auth.uid() and kind = 'user' and public.is_conversation_participant(conversation_id));
create policy templates_staff on public.notification_templates for select to authenticated using (public.is_platform_staff());
create policy notif_self on public.notifications for select to authenticated using (user_id = auth.uid() or public.is_platform_staff(array['support']::public.staff_role[]));
create policy notif_read_mark on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy prefs_self on public.notification_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy consents_self on public.consents for select to authenticated using (user_id = auth.uid() or public.is_platform_staff());
create policy reviews_public on public.reviews for select to anon, authenticated using (status = 'published' or author_id = auth.uid() or public.is_org_member(organisation_id) or public.is_platform_staff());
create policy replies_public on public.review_replies for select to anon, authenticated using (true);
create policy replies_org on public.review_replies for insert to authenticated
  with check (author_id = auth.uid() and exists (select 1 from public.reviews r where r.id = review_id and public.is_org_member(r.organisation_id, array['owner', 'admin']::public.member_role[])));
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid() and status = 'open');
create policy reports_read on public.reports for select to authenticated using (reporter_id = auth.uid() or public.is_platform_staff(array['trust_safety', 'support']::public.staff_role[]));
create policy disputes_read on public.disputes for select to authenticated
  using (opened_by = auth.uid() or public.is_org_member(organisation_id) or public.is_platform_staff(array['trust_safety', 'finance', 'support']::public.staff_role[])
    or exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = auth.uid()));
create policy evidence_read on public.dispute_evidence for select to authenticated using (exists (select 1 from public.disputes d where d.id = dispute_id));
create policy evidence_insert on public.dispute_evidence for insert to authenticated with check (author_id = auth.uid() and exists (select 1 from public.disputes d where d.id = dispute_id and d.status in ('open', 'under_review')));
create policy risk_staff on public.risk_signals for select to authenticated using (public.is_platform_staff(array['trust_safety']::public.staff_role[]));
create policy plans_read on public.plans for select to anon, authenticated using (active);
create policy entitlements_read on public.entitlements for select to anon, authenticated using (true);
create policy subs_org on public.subscriptions for select to authenticated using (public.is_org_member(organisation_id) or public.is_platform_staff());
create policy promotions_public on public.promotions for select to anon, authenticated using (status = 'active' or public.is_org_member(organisation_id) or public.is_platform_staff());
create policy ai_self on public.ai_requests for select to authenticated using (user_id = auth.uid() or public.is_platform_staff());

grant select on public.reviews, public.review_replies, public.plans, public.entitlements, public.promotions to anon;
grant select on public.conversations, public.conversation_participants, public.notification_templates, public.consents, public.risk_signals,
  public.subscriptions, public.disputes, public.ai_requests, public.reviews, public.plans, public.entitlements, public.promotions to authenticated;
grant select, insert on public.messages, public.reports, public.dispute_evidence, public.review_replies to authenticated;
grant select, update on public.notifications, public.conversation_participants to authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
