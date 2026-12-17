-- 0005 Ticketing: public events, ticket types and pools, holds, orders, tickets,
-- transfers, gates, devices, scans, announcements, seating, offline packs.

create type public.event_status as enum ('draft', 'in_review', 'published', 'postponed', 'cancelled', 'ended', 'settled');
create type public.fee_model as enum ('buyer_pays', 'organiser_absorbs', 'fee_inclusive');

create table public.public_events (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 3 and 140),
  type text not null,
  summary text not null default '',
  description text not null default '',
  city text not null,
  country_code char(2) not null,
  venue_name text not null,
  address text not null default '',
  timezone text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  currency char(3) not null,
  fee_model public.fee_model not null default 'buyer_pays',
  fee_rule jsonb,
  capacity integer not null check (capacity > 0),
  sold integer not null default 0,
  held integer not null default 0,
  status public.event_status not null default 'draft',
  sales_paused boolean not null default false,
  high_demand boolean not null default false,
  allow_reentry boolean not null default false,
  allow_transfers boolean not null default true,
  refund_policy text not null default '',
  review_note text,
  reviewed_by uuid,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (sold >= 0 and held >= 0 and sold + held <= capacity)
);
create index public_events_listing_idx on public.public_events (status, starts_at);
create trigger public_events_touch before update on public.public_events for each row execute function private.touch_updated_at();
create trigger public_events_demo before insert or update on public.public_events for each row execute function private.reject_demo_in_production();

create table public.inventory_pools (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  name text not null,
  capacity integer not null check (capacity > 0),
  sold integer not null default 0,
  held integer not null default 0,
  check (sold >= 0 and held >= 0 and sold + held <= capacity)
);

create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  pool_id uuid references public.inventory_pools (id),
  name text not null,
  description text not null default '',
  price bigint not null check (price >= 0),
  currency char(3) not null,
  capacity integer not null check (capacity > 0),
  sold integer not null default 0,
  held integer not null default 0,
  admissions_per_ticket integer not null default 1 check (admissions_per_ticket between 1 and 20),
  min_per_order integer not null default 1 check (min_per_order >= 1),
  max_per_order integer not null default 10 check (max_per_order >= min_per_order),
  sales_start timestamptz,
  sales_end timestamptz,
  visibility text not null default 'public' check (visibility in ('public', 'hidden', 'code')),
  transferable boolean not null default true,
  gates text[] not null default '{}',
  position integer not null default 0,
  check (sold >= 0 and held >= 0 and sold + held <= capacity)
);
create index ticket_types_event_idx on public.ticket_types (event_id);

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  code citext not null,
  kind text not null check (kind in ('percent', 'fixed')),
  value bigint not null check (value > 0),
  ticket_type_ids uuid[] not null default '{}',
  max_uses integer,
  used integer not null default 0,
  valid_from timestamptz,
  valid_until timestamptz,
  unique (event_id, code),
  check (kind <> 'percent' or value <= 100),
  check (max_uses is null or used <= max_uses)
);

create type public.order_status as enum ('pending', 'awaiting_payment', 'paid', 'fulfilled', 'expired', 'cancelled', 'refunded', 'partially_refunded');

create table public.ticket_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('TK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  event_id uuid not null references public.public_events (id),
  buyer_id uuid references auth.users (id),
  buyer_email citext not null,
  buyer_name text not null,
  buyer_phone text,
  currency char(3) not null,
  face_total bigint not null check (face_total >= 0),
  fee_total bigint not null check (fee_total >= 0),
  discount_total bigint not null default 0 check (discount_total >= 0),
  total bigint not null check (total >= 0),
  fee_rule jsonb not null,
  promo_code_id uuid references public.promo_codes (id),
  status public.order_status not null default 'pending',
  hold_expires_at timestamptz not null,
  paid_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total = face_total + fee_total - discount_total)
);
create index ticket_orders_event_idx on public.ticket_orders (event_id, status);
create index ticket_orders_buyer_idx on public.ticket_orders (buyer_id);
create index ticket_orders_hold_idx on public.ticket_orders (hold_expires_at) where status in ('pending', 'awaiting_payment');
create trigger ticket_orders_touch before update on public.ticket_orders for each row execute function private.touch_updated_at();

create table public.ticket_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ticket_orders (id) on delete cascade,
  ticket_type_id uuid not null references public.ticket_types (id),
  quantity integer not null check (quantity > 0),
  unit_face bigint not null check (unit_face >= 0),
  unit_fee bigint not null check (unit_fee >= 0)
);

create table public.inventory_holds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ticket_orders (id) on delete cascade,
  ticket_type_id uuid not null references public.ticket_types (id),
  pool_id uuid references public.inventory_pools (id),
  quantity integer not null check (quantity > 0),
  expires_at timestamptz not null,
  released_at timestamptz,
  converted_at timestamptz
);
create index inventory_holds_open_idx on public.inventory_holds (expires_at) where released_at is null and converted_at is null;

create type public.ticket_status as enum ('valid', 'checked_in', 'revoked', 'refunded', 'superseded');

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ticket_orders (id),
  order_item_id uuid not null references public.ticket_order_items (id),
  admission_index integer not null,
  event_id uuid not null references public.public_events (id),
  ticket_type_id uuid not null references public.ticket_types (id),
  holder_id uuid references auth.users (id),
  holder_name text not null,
  holder_email citext,
  credential_version integer not null default 1,
  credential_hash text,
  status public.ticket_status not null default 'valid',
  checked_in_at timestamptz,
  gate_id uuid,
  device_id uuid,
  staff_id uuid,
  superseded_by uuid references public.tickets (id),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index tickets_credential_uniq on public.tickets (credential_hash) where credential_hash is not null;
create unique index tickets_one_active_per_admission on public.tickets (order_item_id, admission_index) where status in ('valid', 'checked_in');
create index tickets_event_idx on public.tickets (event_id, status);
create index tickets_holder_idx on public.tickets (holder_id);

create table public.ticket_transfers (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets (id),
  from_user uuid references auth.users (id),
  to_email citext not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'cancelled')),
  new_ticket_id uuid references public.tickets (id),
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create unique index ticket_transfers_one_pending on public.ticket_transfers (ticket_id) where status = 'pending';

create table public.gates (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  name text not null,
  unique (event_id, name)
);

create table public.gate_staff (
  event_id uuid not null references public.public_events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  gate_id uuid references public.gates (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.scanner_devices (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  label text not null,
  pairing_code text not null,
  paired_by uuid references auth.users (id),
  paired_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, pairing_code)
);

create table public.ticket_scans (
  id bigint generated always as identity primary key,
  ticket_id uuid,
  event_id uuid not null,
  gate_id uuid,
  device_id uuid,
  staff_id uuid,
  accepted boolean not null,
  reason text not null,
  mode text not null default 'online' check (mode in ('online', 'offline')),
  device_time timestamptz,
  device_seq bigint,
  conflict boolean not null default false,
  at timestamptz not null default now()
);
create index ticket_scans_event_idx on public.ticket_scans (event_id, at desc);
create trigger ticket_scans_append_only before update or delete on public.ticket_scans for each row execute function private.forbid_mutation();

create table public.event_announcements (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  title text not null,
  body text not null,
  sent_by uuid references auth.users (id),
  recipients integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  ticket_type_id uuid references public.ticket_types (id),
  email citext not null,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  unique (event_id, email)
);

-- Seating (8c) -------------------------------------------------------------
create table public.seats (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  ticket_type_id uuid references public.ticket_types (id),
  section text not null,
  row_label text not null,
  seat_number integer not null,
  accessible boolean not null default false,
  unique (event_id, section, row_label, seat_number)
);
create table public.seat_allocations (
  id uuid primary key default gen_random_uuid(),
  seat_id uuid not null references public.seats (id) on delete cascade,
  order_id uuid references public.ticket_orders (id),
  ticket_id uuid references public.tickets (id),
  status text not null check (status in ('held', 'sold', 'released')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index seat_allocations_one_active on public.seat_allocations (seat_id) where status in ('held', 'sold');

-- Offline packs (8b) -------------------------------------------------------
create table public.offline_packs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.public_events (id) on delete cascade,
  device_id uuid not null references public.scanner_devices (id) on delete cascade,
  ticket_count integer not null,
  signature text not null,
  key_id text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Helpers ------------------------------------------------------------------
create or replace function public.is_gate_staff(p_event uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from gate_staff where event_id = p_event and user_id = auth.uid())
      or exists (select 1 from public_events e where e.id = p_event and is_org_member(e.organisation_id, array['owner', 'admin', 'staff']::member_role[]))
$$;

-- Release expired holds (sweeper; also called lazily before new holds).
create or replace function public.release_expired_holds() returns integer language plpgsql security definer set search_path = public as $$
declare h record; n integer := 0;
begin
  for h in
    select ih.* from inventory_holds ih
    where ih.released_at is null and ih.converted_at is null and ih.expires_at <= now()
    order by ih.id for update skip locked
  loop
    update ticket_types set held = held - h.quantity where id = h.ticket_type_id;
    if h.pool_id is not null then update inventory_pools set held = held - h.quantity where id = h.pool_id; end if;
    update public_events set held = held - h.quantity * (select admissions_per_ticket from ticket_types where id = h.ticket_type_id)
      where id = (select event_id from ticket_types where id = h.ticket_type_id);
    update inventory_holds set released_at = now() where id = h.id;
    n := n + 1;
  end loop;
  update ticket_orders set status = 'expired' where status in ('pending', 'awaiting_payment') and hold_expires_at <= now()
    and not exists (select 1 from inventory_holds ih where ih.order_id = ticket_orders.id and ih.released_at is null and ih.converted_at is null);
  return n;
end $$;

-- Create an order with inventory holds. p_lines: [{ticket_type_id, quantity}].
-- Pricing is computed server-side from the snapshotted fee rule (p_fee_pct as basis points).
-- Each hold is one conditional UPDATE; a zero-row result aborts the whole order.
create or replace function public.create_ticket_order(p_event uuid, p_lines jsonb, p_buyer_email text, p_buyer_name text, p_buyer_phone text,
  p_fee_bps integer, p_promo text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare e record; l jsonb; tt record; v_order uuid; v_qty integer; v_face bigint := 0; v_fee bigint := 0; v_unit_fee bigint; v_unit_face bigint;
  v_admissions integer := 0; v_hold_mins integer := setting_int('checkout_hold_minutes'); v_expires timestamptz; v_ok integer;
  v_promo promo_codes%rowtype; v_discount bigint := 0; v_eligible_face bigint := 0;
begin
  perform release_expired_holds();
  select * into e from public_events where id = p_event;
  if not found or e.status <> 'published' then raise exception 'event is not on sale' using errcode = 'check_violation'; end if;
  if e.sales_paused then raise exception 'sales are paused' using errcode = 'check_violation'; end if;
  if e.ends_at < now() then raise exception 'sales have ended' using errcode = 'check_violation'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then raise exception 'choose at least one ticket'; end if;
  if p_promo is not null and length(trim(p_promo)) > 0 then
    select * into v_promo from promo_codes where event_id = p_event and code = trim(p_promo)
      and (valid_from is null or valid_from <= now()) and (valid_until is null or valid_until > now()) for update;
    if not found then raise exception 'promo code is not valid' using errcode = 'check_violation'; end if;
    if v_promo.max_uses is not null and v_promo.used >= v_promo.max_uses then raise exception 'promo code has been fully used' using errcode = 'check_violation'; end if;
  end if;
  v_expires := now() + make_interval(mins => v_hold_mins);
  insert into ticket_orders (event_id, buyer_id, buyer_email, buyer_name, buyer_phone, currency, face_total, fee_total, total, fee_rule, status, hold_expires_at, is_demo)
    values (p_event, auth.uid(), p_buyer_email, p_buyer_name, p_buyer_phone, e.currency, 0, 0, 0,
            jsonb_build_object('model', e.fee_model, 'fee_bps', p_fee_bps), 'pending', v_expires, e.is_demo)
    returning id into v_order;
  for l in select * from jsonb_array_elements(p_lines) loop
    v_qty := (l ->> 'quantity')::integer;
    if v_qty is null or v_qty <= 0 then continue; end if;
    select * into tt from ticket_types where id = (l ->> 'ticket_type_id')::uuid and event_id = p_event;
    if not found then raise exception 'unknown ticket type'; end if;
    if tt.visibility = 'code' and v_promo.id is null then raise exception '% needs an access code', tt.name; end if;
    if v_qty < tt.min_per_order or v_qty > tt.max_per_order then
      raise exception 'you can buy between % and % of %', tt.min_per_order, tt.max_per_order, tt.name using errcode = 'check_violation';
    end if;
    if (tt.sales_start is not null and tt.sales_start > now()) or (tt.sales_end is not null and tt.sales_end < now()) then
      raise exception '% is not on sale right now', tt.name using errcode = 'check_violation';
    end if;
    update ticket_types set held = held + v_qty where id = tt.id and sold + held + v_qty <= capacity;
    get diagnostics v_ok = row_count;
    if v_ok = 0 then raise exception 'not enough % tickets left', tt.name using errcode = 'P0001', hint = 'sold_out'; end if;
    if tt.pool_id is not null then
      update inventory_pools set held = held + v_qty where id = tt.pool_id and sold + held + v_qty <= capacity;
      get diagnostics v_ok = row_count;
      if v_ok = 0 then raise exception 'not enough % tickets left', tt.name using errcode = 'P0001', hint = 'sold_out'; end if;
    end if;
    update public_events set held = held + v_qty * tt.admissions_per_ticket where id = p_event and sold + held + v_qty * tt.admissions_per_ticket <= capacity;
    get diagnostics v_ok = row_count;
    if v_ok = 0 then raise exception 'this event is sold out' using errcode = 'P0001', hint = 'sold_out'; end if;
    insert into inventory_holds (order_id, ticket_type_id, pool_id, quantity, expires_at) values (v_order, tt.id, tt.pool_id, v_qty, v_expires);
    -- Fee per ticket: banker's rounding is applied in the app engine; here half-up integer maths mirrors lib/fees.
    if tt.price = 0 then v_unit_fee := 0; v_unit_face := 0;
    elsif e.fee_model = 'buyer_pays' then v_unit_face := tt.price; v_unit_fee := round(tt.price * p_fee_bps / 10000.0);
    elsif e.fee_model = 'fee_inclusive' then v_unit_fee := round(tt.price * p_fee_bps / (10000.0 + p_fee_bps)); v_unit_face := tt.price - v_unit_fee;
    else v_unit_face := tt.price; v_unit_fee := 0; end if;
    insert into ticket_order_items (order_id, ticket_type_id, quantity, unit_face, unit_fee) values (v_order, tt.id, v_qty, v_unit_face, v_unit_fee);
    v_face := v_face + v_unit_face * v_qty;
    v_fee := v_fee + v_unit_fee * v_qty;
    v_admissions := v_admissions + v_qty * tt.admissions_per_ticket;
    if v_promo.id is not null and (cardinality(v_promo.ticket_type_ids) = 0 or tt.id = any (v_promo.ticket_type_ids)) then
      v_eligible_face := v_eligible_face + v_unit_face * v_qty;
    end if;
  end loop;
  if v_admissions = 0 then raise exception 'choose at least one ticket'; end if;
  if v_promo.id is not null then
    v_discount := least(v_eligible_face, case when v_promo.kind = 'percent' then (v_eligible_face * v_promo.value) / 100 else v_promo.value end);
    update promo_codes set used = used + 1 where id = v_promo.id;
  end if;
  update ticket_orders set face_total = v_face, fee_total = v_fee, discount_total = v_discount, total = v_face + v_fee - v_discount,
    promo_code_id = v_promo.id,
    status = case when v_face + v_fee - v_discount = 0 then 'pending'::order_status else 'awaiting_payment'::order_status end
    where id = v_order;
  return v_order;
end $$;

-- Fulfil a paid (or free) order: convert holds to sold and issue tickets in one transaction.
-- Late payment after hold expiry: re-reserve if inventory allows, else return 'refund_required'.
create or replace function public.fulfil_ticket_order(p_order uuid) returns text language plpgsql security definer set search_path = public as $$
declare o record; h record; it record; tt record; i integer; v_ok integer; v_name text;
begin
  select * into o from ticket_orders where id = p_order for update;
  if not found then raise exception 'order not found'; end if;
  if o.status = 'fulfilled' then return 'already_fulfilled'; end if;
  if o.status not in ('pending', 'awaiting_payment', 'paid', 'expired') then return 'not_fulfillable'; end if;
  for h in select * from inventory_holds where order_id = p_order order by id loop
    select * into tt from ticket_types where id = h.ticket_type_id for update;
    if h.converted_at is not null then continue; end if;
    if h.released_at is null then
      update ticket_types set held = held - h.quantity, sold = sold + h.quantity where id = h.ticket_type_id;
      if h.pool_id is not null then update inventory_pools set held = held - h.quantity, sold = sold + h.quantity where id = h.pool_id; end if;
      update public_events set held = held - h.quantity * tt.admissions_per_ticket, sold = sold + h.quantity * tt.admissions_per_ticket where id = o.event_id;
    else
      -- hold already released by the sweeper: try to re-reserve directly as sold
      update ticket_types set sold = sold + h.quantity where id = h.ticket_type_id and sold + held + h.quantity <= capacity;
      get diagnostics v_ok = row_count;
      if v_ok = 0 then
        raise exception 'refund_required' using errcode = 'P0001', hint = 'refund_required';
      end if;
      if h.pool_id is not null then
        update inventory_pools set sold = sold + h.quantity where id = h.pool_id and sold + held + h.quantity <= capacity;
        get diagnostics v_ok = row_count;
        if v_ok = 0 then raise exception 'refund_required' using errcode = 'P0001', hint = 'refund_required'; end if;
      end if;
      update public_events set sold = sold + h.quantity * tt.admissions_per_ticket where id = o.event_id and sold + held + h.quantity * tt.admissions_per_ticket <= capacity;
      get diagnostics v_ok = row_count;
      if v_ok = 0 then raise exception 'refund_required' using errcode = 'P0001', hint = 'refund_required'; end if;
    end if;
    update inventory_holds set converted_at = now() where id = h.id;
  end loop;
  for it in select oi.*, t.admissions_per_ticket from ticket_order_items oi join ticket_types t on t.id = oi.ticket_type_id where oi.order_id = p_order loop
    for i in 1 .. it.quantity * it.admissions_per_ticket loop
      insert into tickets (order_id, order_item_id, admission_index, event_id, ticket_type_id, holder_id, holder_name, holder_email, is_demo)
        values (p_order, it.id, i, o.event_id, it.ticket_type_id, o.buyer_id, o.buyer_name, o.buyer_email, o.is_demo);
    end loop;
  end loop;
  update ticket_orders set status = 'fulfilled', paid_at = coalesce(paid_at, now()) where id = p_order;
  return 'fulfilled';
end $$;

-- Atomic online check-in (masterplan D3). Returns a JSON result with the reason.
create or replace function public.check_in_ticket(p_ticket uuid, p_event uuid, p_version integer, p_gate uuid, p_device uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t record; v_gate_name text; v_reason text; v_allow_reentry boolean; tt record;
begin
  if not is_gate_staff(p_event) then raise exception 'not authorised for this event' using errcode = 'insufficient_privilege'; end if;
  select allow_reentry into v_allow_reentry from public_events where id = p_event;
  update tickets set status = 'checked_in', checked_in_at = now(), gate_id = p_gate, device_id = p_device, staff_id = auth.uid()
    where id = p_ticket and event_id = p_event and credential_version = p_version and status = 'valid'
      and (p_gate is null or not exists (select 1 from ticket_types x where x.id = tickets.ticket_type_id and cardinality(x.gates) > 0 and not (p_gate::text = any (x.gates))))
    returning * into t;
  if found then
    select * into tt from ticket_types where id = t.ticket_type_id;
    insert into ticket_scans (ticket_id, event_id, gate_id, device_id, staff_id, accepted, reason) values (p_ticket, p_event, p_gate, p_device, auth.uid(), true, 'accepted');
    return jsonb_build_object('accepted', true, 'reason', 'accepted', 'holder', t.holder_name, 'ticket_type', tt.name);
  end if;
  select * into t from tickets where id = p_ticket;
  if not found then v_reason := 'not_found';
  elsif t.event_id <> p_event then v_reason := 'wrong_event';
  elsif t.status = 'checked_in' then v_reason := 'already_checked_in';
  elsif t.status in ('revoked', 'refunded', 'superseded') then v_reason := t.status::text;
  elsif t.credential_version <> p_version then v_reason := 'superseded';
  else v_reason := 'gate_not_permitted'; end if;
  insert into ticket_scans (ticket_id, event_id, gate_id, device_id, staff_id, accepted, reason) values (case when t.id is null then null else p_ticket end, p_event, p_gate, p_device, auth.uid(), false, v_reason);
  select name into v_gate_name from gates where id = t.gate_id;
  select * into tt from ticket_types where id = t.ticket_type_id;
  return jsonb_build_object('accepted', false, 'reason', v_reason, 'holder', t.holder_name, 'ticket_type', tt.name,
    'first_scan_at', t.checked_in_at, 'first_scan_gate', v_gate_name);
end $$;

-- Re-entry: an organiser with pass-out enabled can return a checked-in ticket to valid.
create or replace function public.pass_out_ticket(p_ticket uuid) returns void language plpgsql security definer set search_path = public as $$
declare t record;
begin
  select tk.*, e.allow_reentry into t from tickets tk join public_events e on e.id = tk.event_id where tk.id = p_ticket for update;
  if not is_gate_staff(t.event_id) then raise exception 'not authorised' using errcode = 'insufficient_privilege'; end if;
  if not t.allow_reentry then raise exception 're-entry is not enabled for this event'; end if;
  update tickets set status = 'valid' where id = p_ticket and status = 'checked_in';
end $$;

-- Transfer: recipient accepts → new ticket issued, old one superseded (credential version bumps).
create or replace function public.accept_ticket_transfer(p_transfer uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare tr record; t record; v_email citext; v_new uuid; v_cut integer := setting_int('transfer_cutoff_hours'); e record;
begin
  select email into v_email from auth.users where id = auth.uid();
  select * into tr from ticket_transfers where id = p_transfer and status = 'pending' for update;
  if not found or tr.to_email <> v_email then raise exception 'transfer not found'; end if;
  select * into t from tickets where id = tr.ticket_id for update;
  select * into e from public_events where id = t.event_id;
  if t.status <> 'valid' then raise exception 'ticket can no longer be transferred'; end if;
  if e.starts_at - make_interval(hours => v_cut) < now() then raise exception 'transfers closed % hours before the event', v_cut; end if;
  update tickets set status = 'superseded' where id = t.id;
  insert into tickets (order_id, order_item_id, admission_index, event_id, ticket_type_id, holder_id, holder_name, holder_email, credential_version, is_demo)
    values (t.order_id, t.order_item_id, t.admission_index, t.event_id, t.ticket_type_id, auth.uid(),
            coalesce((select display_name from profiles where id = auth.uid()), v_email), v_email, t.credential_version + 1, t.is_demo)
    returning id into v_new;
  update tickets set superseded_by = v_new where id = t.id;
  update ticket_transfers set status = 'accepted', accepted_at = now(), new_ticket_id = v_new where id = p_transfer;
  perform audit('ticket.transferred', 'ticket', t.id::text, jsonb_build_object('new_ticket', v_new));
  return v_new;
end $$;

-- Event review (platform staff) — mandatory before first publish.
create or replace function public.review_event(p_event uuid, p_approve boolean, p_note text) returns void language plpgsql security definer set search_path = public as $$
declare e record;
begin
  if not is_platform_staff(array['operations', 'trust_safety']::staff_role[]) then raise exception 'staff only' using errcode = 'insufficient_privilege'; end if;
  update public_events set status = case when p_approve then 'published'::event_status else 'draft'::event_status end,
    review_note = p_note, reviewed_by = auth.uid() where id = p_event and status = 'in_review' returning * into e;
  if not found then raise exception 'event is not in review'; end if;
  if p_approve then update organiser_profiles set events_published = events_published + 1 where organisation_id = e.organisation_id; end if;
  perform audit('event.reviewed', 'public_event', p_event::text, jsonb_build_object('approved', p_approve, 'note', p_note), e.organisation_id);
end $$;

-- RLS ----------------------------------------------------------------------
alter table public.public_events enable row level security;
alter table public.inventory_pools enable row level security;
alter table public.ticket_types enable row level security;
alter table public.promo_codes enable row level security;
alter table public.ticket_orders enable row level security;
alter table public.ticket_order_items enable row level security;
alter table public.inventory_holds enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_transfers enable row level security;
alter table public.gates enable row level security;
alter table public.gate_staff enable row level security;
alter table public.scanner_devices enable row level security;
alter table public.ticket_scans enable row level security;
alter table public.event_announcements enable row level security;
alter table public.waitlist_entries enable row level security;
alter table public.seats enable row level security;
alter table public.seat_allocations enable row level security;
alter table public.offline_packs enable row level security;

create policy events_public on public.public_events for select to anon, authenticated
  using (status in ('published', 'postponed', 'cancelled', 'ended') or public.is_org_member(organisation_id) or public.is_platform_staff());
create policy events_org_insert on public.public_events for insert to authenticated
  with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]) and public.has_capability(organisation_id, 'organiser') and status = 'draft');
create policy events_org_update on public.public_events for update to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]))
  with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]) and status in ('draft', 'in_review', 'published', 'postponed', 'cancelled'));

create policy types_public on public.ticket_types for select to anon, authenticated
  using (exists (select 1 from public.public_events e where e.id = event_id and (e.status in ('published', 'postponed', 'cancelled', 'ended') or public.is_org_member(e.organisation_id))) and (visibility = 'public' or exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id))));
create policy pools_read on public.inventory_pools for select to anon, authenticated using (true);
do $$ declare t text; begin
  foreach t in array array['ticket_types', 'inventory_pools', 'promo_codes', 'gates', 'event_announcements', 'seats'] loop
    execute format('create policy %1$s_org_write on public.%1$s for all to authenticated
      using (exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id, array[''owner'', ''admin'', ''staff'']::public.member_role[])))
      with check (exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id, array[''owner'', ''admin'', ''staff'']::public.member_role[])))', t);
  end loop;
end $$;
create policy gates_staff_read on public.gates for select to authenticated using (public.is_gate_staff(event_id));
create policy announcements_holders on public.event_announcements for select to authenticated
  using (exists (select 1 from public.tickets tk where tk.event_id = event_announcements.event_id and tk.holder_id = auth.uid()));
create policy seats_public on public.seats for select to anon, authenticated using (true);
create policy seat_alloc_read on public.seat_allocations for select to anon, authenticated using (true);

create policy orders_read on public.ticket_orders for select to authenticated
  using (buyer_id = auth.uid() or exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id)) or public.is_platform_staff());
create policy order_items_read on public.ticket_order_items for select to authenticated using (exists (select 1 from public.ticket_orders o where o.id = order_id));
create policy holds_read on public.inventory_holds for select to authenticated using (exists (select 1 from public.ticket_orders o where o.id = order_id));
create policy tickets_read on public.tickets for select to authenticated
  using (holder_id = auth.uid() or public.is_gate_staff(event_id) or public.is_platform_staff());
create policy transfers_read on public.ticket_transfers for select to authenticated
  using (from_user = auth.uid() or to_email = (select email from auth.users where id = auth.uid()) or public.is_platform_staff());
create policy transfers_create on public.ticket_transfers for insert to authenticated
  with check (from_user = auth.uid() and status = 'pending' and exists (select 1 from public.tickets t join public.ticket_types x on x.id = t.ticket_type_id join public.public_events e on e.id = t.event_id
    where t.id = ticket_id and t.holder_id = auth.uid() and t.status = 'valid' and x.transferable and e.allow_transfers));
create policy transfers_cancel on public.ticket_transfers for update to authenticated using (from_user = auth.uid()) with check (from_user = auth.uid() and status = 'cancelled');

create policy gate_staff_read on public.gate_staff for select to authenticated using (user_id = auth.uid() or public.is_gate_staff(event_id));
create policy gate_staff_manage on public.gate_staff for all to authenticated
  using (exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id, array['owner', 'admin']::public.member_role[])))
  with check (exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id, array['owner', 'admin']::public.member_role[])));
create policy devices_staff on public.scanner_devices for select to authenticated using (public.is_gate_staff(event_id));
create policy devices_manage on public.scanner_devices for all to authenticated
  using (exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id, array['owner', 'admin']::public.member_role[])))
  with check (exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id, array['owner', 'admin']::public.member_role[])));
create policy scans_read on public.ticket_scans for select to authenticated using (public.is_gate_staff(event_id) or public.is_platform_staff());
create policy waitlist_insert on public.waitlist_entries for insert to anon, authenticated with check (true);
create policy waitlist_org on public.waitlist_entries for select to authenticated
  using (exists (select 1 from public.public_events e where e.id = event_id and public.is_org_member(e.organisation_id)));
create policy packs_staff on public.offline_packs for select to authenticated using (public.is_gate_staff(event_id));

grant select on public.public_events, public.ticket_types, public.inventory_pools, public.seats, public.seat_allocations to anon;
grant select, insert, update on public.public_events to authenticated;
grant select, insert, update, delete on public.ticket_types, public.inventory_pools, public.promo_codes, public.gates, public.event_announcements,
  public.seats, public.gate_staff, public.scanner_devices to authenticated;
grant select on public.ticket_orders, public.ticket_order_items, public.inventory_holds, public.tickets, public.ticket_scans, public.seat_allocations, public.offline_packs to authenticated;
grant select, insert, update on public.ticket_transfers to authenticated;
grant select, insert on public.waitlist_entries to anon, authenticated;
