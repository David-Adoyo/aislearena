-- Paid plans (subscriptions billed monthly) and sponsored placements, both paid
-- through the same payment intents and ledger as bookings and tickets.

-- Plans: an organiser Pro plan alongside vendor Free/Pro. Prices are {{PLAN_PRICES}}.
insert into public.plans (key, audience, name, price_monthly) values
  ('organiser_free', 'organiser', 'Free', '{}'), ('organiser_pro', 'organiser', 'Pro', '{"KES": 350000}')
on conflict (key) do nothing;
update public.plans set price_monthly = '{"KES": 250000, "USD": 2000, "EUR": 1900, "GBP": 1600, "NGN": 3000000, "ZAR": 37000}' where key = 'vendor_pro';
update public.plans set price_monthly = '{"KES": 350000, "USD": 2800, "EUR": 2600, "GBP": 2200, "NGN": 4200000, "ZAR": 52000}' where key = 'organiser_pro';
insert into public.entitlements (plan_key, key, value) values
  ('vendor_free', 'promotion_discount_pct', '0'), ('vendor_pro', 'promotion_discount_pct', '20'),
  ('organiser_free', 'max_live_events', '3'), ('organiser_free', 'team_seats', '2'), ('organiser_free', 'analytics_level', '"basic"'), ('organiser_free', 'promotion_discount_pct', '0'),
  ('organiser_pro', 'max_live_events', '50'), ('organiser_pro', 'team_seats', '10'), ('organiser_pro', 'analytics_level', '"advanced"'), ('organiser_pro', 'promotion_discount_pct', '20')
on conflict do nothing;

alter table public.subscriptions add column if not exists cancel_at_period_end boolean not null default false;

-- An entitlement only counts while the paid period runs; the free plan for the
-- organisation's audience applies otherwise.
create or replace function public.entitlement(p_org uuid, p_key text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(
    (select e.value from subscriptions s join entitlements e on e.plan_key = s.plan_key
      where s.organisation_id = p_org and s.status in ('trialing', 'active', 'past_due')
        and (s.current_period_end is null or s.current_period_end > now()) and e.key = p_key),
    (select value from entitlements where key = p_key and plan_key =
       case when exists (select 1 from organisation_capabilities where organisation_id = p_org and capability = 'vendor') then 'vendor_free' else 'organiser_free' end),
    (select value from entitlements where plan_key = 'vendor_free' and key = p_key))
$$;

create table if not exists public.subscription_invoices (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  plan_key text not null references public.plans (key),
  amount bigint not null check (amount > 0),
  currency char(3) not null,
  status text not null default 'open' check (status in ('open', 'paid', 'void')),
  period_start timestamptz,
  period_end timestamptz,
  paid_at timestamptz,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
create index if not exists subscription_invoices_org on public.subscription_invoices (organisation_id, created_at desc);

-- Placement prices per week, by currency ({{PROMOTION_PRICES}}).
create table if not exists public.promotion_prices (
  placement text not null check (placement in ('category_top', 'events_featured', 'home_featured')),
  currency char(3) not null,
  price_per_week bigint not null check (price_per_week > 0),
  max_concurrent integer not null default 3,
  primary key (placement, currency)
);
insert into public.promotion_prices (placement, currency, price_per_week, max_concurrent) values
  ('category_top', 'KES', 150000, 3), ('events_featured', 'KES', 200000, 4), ('home_featured', 'KES', 500000, 4),
  ('category_top', 'USD', 1200, 3), ('events_featured', 'USD', 1600, 4), ('home_featured', 'USD', 4000, 4),
  ('category_top', 'EUR', 1100, 3), ('events_featured', 'EUR', 1500, 4), ('home_featured', 'EUR', 3700, 4),
  ('category_top', 'GBP', 950, 3), ('events_featured', 'GBP', 1300, 4), ('home_featured', 'GBP', 3200, 4)
on conflict do nothing;

alter table public.promotions drop constraint if exists promotions_status_check;
alter table public.promotions add constraint promotions_status_check check (status in ('pending_payment', 'scheduled', 'active', 'ended', 'cancelled'));
alter table public.promotions add column if not exists created_by uuid references auth.users (id);

create table if not exists public.promotion_orders (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.promotions (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  amount bigint not null check (amount > 0),
  currency char(3) not null,
  status text not null default 'open' check (status in ('open', 'paid', 'void')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.payment_intents drop constraint if exists payment_intents_subscription_invoice_fk;
alter table public.payment_intents add constraint payment_intents_subscription_invoice_fk foreign key (subscription_invoice_id) references public.subscription_invoices (id);
alter table public.payment_intents drop constraint if exists payment_intents_promotion_order_fk;
alter table public.payment_intents add constraint payment_intents_promotion_order_fk foreign key (promotion_order_id) references public.promotion_orders (id);

-- Apply a paid plan invoice: one active subscription per organisation. Renewing the
-- same plan extends the period; switching plans starts a fresh period now.
create or replace function private.apply_subscription_invoice(p_invoice uuid) returns void language plpgsql security definer set search_path = public as $$
declare v public.subscription_invoices; s public.subscriptions; v_start timestamptz; v_end timestamptz;
begin
  select * into v from subscription_invoices where id = p_invoice for update;
  if v.status = 'paid' then return; end if;
  select * into s from subscriptions where organisation_id = v.organisation_id and status in ('trialing', 'active', 'past_due') for update;
  if s.id is not null and s.plan_key = v.plan_key and s.current_period_end > now() then
    v_start := s.current_period_end;
  else
    v_start := now();
    if s.id is not null then update subscriptions set status = 'cancelled' where id = s.id; end if;
  end if;
  v_end := v_start + interval '30 days';
  if s.id is not null and s.plan_key = v.plan_key and s.current_period_end > now() then
    update subscriptions set current_period_end = v_end, cancel_at_period_end = false where id = s.id;
  else
    insert into subscriptions (organisation_id, plan_key, status, current_period_end) values (v.organisation_id, v.plan_key, 'active', v_end);
  end if;
  update subscription_invoices set status = 'paid', paid_at = now(), period_start = v_start, period_end = v_end where id = v.id;
  update vendor_profiles set plan = case when v.plan_key like '%_pro' then 'pro' else 'free' end where organisation_id = v.organisation_id;
  insert into audit_logs (action, entity_type, entity_id, organisation_id, detail)
    values ('subscription.paid', 'subscription_invoice', v.id::text, v.organisation_id, jsonb_build_object('plan', v.plan_key, 'until', v_end));
end $$;

create or replace function private.apply_promotion_order(p_order uuid) returns void language plpgsql security definer set search_path = public as $$
declare o public.promotion_orders;
begin
  select * into o from promotion_orders where id = p_order for update;
  if o.status = 'paid' then return; end if;
  update promotion_orders set status = 'paid', paid_at = now() where id = o.id;
  update promotions set status = case when starts_at <= now() then 'active' else 'scheduled' end where id = o.promotion_id and status = 'pending_payment';
  insert into audit_logs (action, entity_type, entity_id, organisation_id) values ('promotion.paid', 'promotion', o.promotion_id::text, o.organisation_id);
end $$;

-- Time-based housekeeping: start/end promotions, lapse subscriptions, drop unpaid bookings of slots.
create or replace function public.sweep_billing() returns jsonb language plpgsql security definer set search_path = public as $$
declare a int; b int; c int; d int;
begin
  update promotions set status = 'active' where status = 'scheduled' and starts_at <= now() and ends_at > now(); get diagnostics a = row_count;
  update promotions set status = 'ended' where status in ('scheduled', 'active') and ends_at <= now(); get diagnostics b = row_count;
  update promotions set status = 'cancelled' where status = 'pending_payment' and created_at < now() - interval '1 day'; get diagnostics d = row_count;
  update subscriptions set status = 'cancelled' where status in ('trialing', 'active', 'past_due') and current_period_end <= now(); get diagnostics c = row_count;
  update vendor_profiles vp set plan = 'free' where plan <> 'free' and not exists (
    select 1 from subscriptions s where s.organisation_id = vp.organisation_id and s.status in ('trialing', 'active', 'past_due'));
  return jsonb_build_object('promotions_started', a, 'promotions_ended', b, 'unpaid_promotions_dropped', d, 'subscriptions_lapsed', c);
end $$;

alter table public.subscription_invoices enable row level security;
alter table public.promotion_orders enable row level security;
alter table public.promotion_prices enable row level security;
create policy subscription_invoices_org on public.subscription_invoices for select to authenticated using (public.is_org_member(organisation_id) or public.is_platform_staff());
create policy promotion_orders_org on public.promotion_orders for select to authenticated using (public.is_org_member(organisation_id) or public.is_platform_staff());
create policy promotion_prices_read on public.promotion_prices for select to anon, authenticated using (true);
grant select on public.subscription_invoices, public.promotion_orders, public.promotion_prices to authenticated;
grant select on public.promotion_prices to anon;
revoke all on function public.sweep_billing() from public, anon, authenticated;
