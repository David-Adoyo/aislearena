-- 0003 Catalogue, event projects, enquiries, quotations, bookings, availability.

-- Catalogue ---------------------------------------------------------------
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null,
  title text not null check (length(title) between 3 and 140),
  summary text not null default '',
  description text not null default '',
  city text not null,
  service_areas text[] not null default '{}',
  currency char(3) not null,
  from_price bigint check (from_price >= 0),
  price_unit text,
  attributes jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'live', 'paused', 'removed')),
  instant_book boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, slug)
);
create index listings_search_idx on public.listings using gin ((title || ' ' || summary) gin_trgm_ops);
create index listings_cat_city_idx on public.listings (category, city) where status = 'live';
create trigger listings_touch before update on public.listings for each row execute function private.touch_updated_at();
create trigger listings_demo before insert or update on public.listings for each row execute function private.reject_demo_in_production();

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  name text not null,
  price bigint not null check (price >= 0),
  currency char(3) not null,
  unit text,
  includes text[] not null default '{}',
  position integer not null default 0
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  listing_id uuid references public.listings (id) on delete cascade,
  storage_path text not null,
  alt text not null default '',
  kind text not null default 'image',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- Event projects (private workspace) ---------------------------------------
create table public.event_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(title) between 2 and 120),
  occasion text not null default 'wedding',
  city text,
  event_date date,
  guest_count integer check (guest_count >= 0),
  currency char(3) not null default 'KES',
  budget_total bigint not null default 0 check (budget_total >= 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger event_projects_touch before update on public.event_projects for each row execute function private.touch_updated_at();

create type public.project_permission as enum ('view', 'edit', 'manage');
create table public.project_collaborators (
  project_id uuid not null references public.event_projects (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  invited_email citext not null,
  permission public.project_permission not null default 'edit',
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (project_id, invited_email)
);

create or replace function public.has_project_permission(p_project uuid, p_perm public.project_permission default 'view')
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from event_projects p where p.id = p_project and p.owner_id = auth.uid())
      or exists (select 1 from project_collaborators c where c.project_id = p_project and c.user_id = auth.uid() and c.accepted_at is not null
                 and (c.permission = 'manage' or (p_perm = 'edit' and c.permission = 'edit') or p_perm = 'view'))
$$;

-- Enquiries ----------------------------------------------------------------
create type public.enquiry_status as enum ('open', 'responded', 'quoted', 'closed_converted', 'closed_declined', 'closed_expired', 'closed_withdrawn');
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.event_projects (id) on delete cascade,
  customer_id uuid not null references auth.users (id),
  organisation_id uuid not null references public.organisations (id),
  listing_id uuid references public.listings (id),
  event_date date,
  guest_count integer,
  budget bigint,
  currency char(3) not null,
  message text not null check (length(message) between 10 and 4000),
  status public.enquiry_status not null default 'open',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiries_org_idx on public.enquiries (organisation_id, status);
create index enquiries_customer_idx on public.enquiries (customer_id);
create trigger enquiries_touch before update on public.enquiries for each row execute function private.touch_updated_at();

-- Quotations (versioned; sent versions immutable) --------------------------
create type public.quotation_status as enum ('draft', 'sent', 'accepted', 'declined', 'withdrawn', 'expired');
create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries (id) on delete cascade,
  organisation_id uuid not null references public.organisations (id),
  status public.quotation_status not null default 'draft',
  current_version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger quotations_touch before update on public.quotations for each row execute function private.touch_updated_at();

create table public.quotation_versions (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations (id) on delete cascade,
  version integer not null,
  currency char(3) not null,
  subtotal bigint not null check (subtotal >= 0),
  discount bigint not null default 0 check (discount >= 0),
  tax_total bigint not null default 0 check (tax_total >= 0),
  total bigint not null check (total >= 0),
  deposit_pct integer not null check (deposit_pct between 0 and 100),
  valid_until date not null,
  cancellation_policy text not null,
  terms text not null default '',
  notes text not null default '',
  sent_at timestamptz not null default now(),
  unique (quotation_id, version),
  check (total = subtotal - discount + tax_total)
);
create trigger quotation_versions_immutable before update or delete on public.quotation_versions for each row execute function private.forbid_mutation();

create table public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.quotation_versions (id) on delete cascade,
  description text not null,
  quantity integer not null check (quantity > 0),
  unit text,
  unit_price bigint not null check (unit_price >= 0),
  line_total bigint not null check (line_total = quantity * unit_price),
  position integer not null default 0
);

-- Bookings -----------------------------------------------------------------
create type public.booking_status as enum ('pending_payment', 'confirmed', 'in_service', 'completed', 'closed',
  'cancelled_by_customer', 'cancelled_by_vendor', 'no_show', 'disputed', 'resolved');
create type public.payment_state as enum ('unpaid', 'deposit_paid', 'partially_paid', 'paid', 'overdue');

create table public.booking_groups (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users (id),
  currency char(3) not null,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('BK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  booking_group_id uuid not null references public.booking_groups (id),
  project_id uuid not null references public.event_projects (id),
  customer_id uuid not null references auth.users (id),
  organisation_id uuid not null references public.organisations (id),
  quotation_version_id uuid unique references public.quotation_versions (id),
  service_date date,
  currency char(3) not null,
  total bigint not null check (total >= 0),
  deposit_amount bigint not null check (deposit_amount >= 0 and deposit_amount <= total),
  amount_paid bigint not null default 0 check (amount_paid >= 0 and amount_paid <= total),
  status public.booking_status not null default 'pending_payment',
  payment_state public.payment_state not null default 'unpaid',
  fee_rule jsonb not null,
  policy_snapshot jsonb not null,
  accepted_at timestamptz not null default now(),
  accepted_ip inet,
  vendor_marked_delivered_at timestamptz,
  customer_confirmed_at timestamptz,
  completed_at timestamptz,
  etims_invoice_number text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_org_idx on public.bookings (organisation_id, status);
create index bookings_customer_idx on public.bookings (customer_id);
create trigger bookings_touch before update on public.bookings for each row execute function private.touch_updated_at();

create table public.booking_status_history (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id),
  from_status public.booking_status,
  to_status public.booking_status not null,
  actor_id uuid,
  reason text,
  at timestamptz not null default now()
);
create trigger booking_history_append_only before update or delete on public.booking_status_history for each row execute function private.forbid_mutation();

create table public.payment_schedule_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  label text not null,
  amount bigint not null check (amount > 0),
  due_date date not null,
  paid_at timestamptz,
  position integer not null
);

-- Availability -------------------------------------------------------------
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('vendor', 'staff', 'space', 'item')),
  exclusive boolean not null default true
);

create table public.resource_blocks (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources (id) on delete cascade,
  period tstzrange not null,
  status text not null check (status in ('held', 'confirmed', 'released', 'manual')),
  booking_id uuid references public.bookings (id),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  exclude using gist (resource_id with =, period with &&) where (status in ('held', 'confirmed', 'manual'))
);

create table public.stock_items (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  name text not null,
  quantity integer not null check (quantity >= 0)
);

create table public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  stock_item_id uuid not null references public.stock_items (id) on delete cascade,
  period tstzrange not null,
  quantity integer not null check (quantity > 0),
  status text not null check (status in ('held', 'confirmed', 'released')),
  booking_id uuid references public.bookings (id),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Reserve stock: locks the inventory row so concurrent reservations serialise.
create or replace function public.reserve_stock(p_item uuid, p_period tstzrange, p_qty integer, p_booking uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_stock integer; v_used integer; v_id uuid;
begin
  select quantity into v_stock from stock_items where id = p_item for update;
  if not found then raise exception 'unknown stock item'; end if;
  select coalesce(sum(quantity), 0) into v_used from stock_reservations
    where stock_item_id = p_item and period && p_period
      and (status = 'confirmed' or (status = 'held' and expires_at > now()));
  if v_used + p_qty > v_stock then
    raise exception 'insufficient stock: % available', v_stock - v_used using errcode = 'check_violation';
  end if;
  insert into stock_reservations (stock_item_id, period, quantity, status, booking_id, expires_at)
    values (p_item, p_period, p_qty, case when p_booking is null then 'held' else 'confirmed' end, p_booking,
            case when p_booking is null then now() + make_interval(mins => setting_int('booking_hold_minutes')) end)
    returning id into v_id;
  return v_id;
end $$;

-- Enquiry state machine: open → responded → quoted → closed_*
create or replace function private.enquiry_transition_allowed(f public.enquiry_status, t public.enquiry_status) returns boolean language sql immutable as $$
  select case
    when f = 'open' then t in ('responded', 'quoted', 'closed_declined', 'closed_expired', 'closed_withdrawn')
    when f = 'responded' then t in ('quoted', 'closed_declined', 'closed_expired', 'closed_withdrawn')
    when f = 'quoted' then t in ('quoted', 'closed_converted', 'closed_declined', 'closed_expired', 'closed_withdrawn')
    else false end
$$;

create or replace function private.enquiry_guard() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status and not private.enquiry_transition_allowed(old.status, new.status) then
    raise exception 'invalid enquiry transition % -> %', old.status, new.status using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger enquiries_state before update of status on public.enquiries for each row execute function private.enquiry_guard();

-- Booking state machine.
create or replace function private.booking_transition_allowed(f public.booking_status, t public.booking_status) returns boolean language sql immutable as $$
  select case
    when f = 'pending_payment' then t in ('confirmed', 'cancelled_by_customer', 'cancelled_by_vendor')
    when f = 'confirmed' then t in ('in_service', 'completed', 'cancelled_by_customer', 'cancelled_by_vendor', 'no_show', 'disputed')
    when f = 'in_service' then t in ('completed', 'disputed', 'no_show')
    when f = 'completed' then t in ('closed', 'disputed')
    when f = 'disputed' then t in ('resolved')
    when f = 'resolved' then t in ('closed')
    else false end
$$;

create or replace function private.booking_guard() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if not private.booking_transition_allowed(old.status, new.status) then
      raise exception 'invalid booking transition % -> %', old.status, new.status using errcode = 'check_violation';
    end if;
    insert into public.booking_status_history (booking_id, from_status, to_status, actor_id)
      values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end $$;
create trigger bookings_state before update of status on public.bookings for each row execute function private.booking_guard();

-- Send a quotation version (vendor). Inserts an immutable version and its items.
create or replace function public.send_quotation(p_enquiry uuid, p_items jsonb, p_discount bigint, p_tax bigint, p_deposit_pct integer,
  p_valid_until date, p_policy text, p_terms text, p_notes text)
returns uuid language plpgsql security definer set search_path = public as $$
declare e record; q record; v_version uuid; v_sub bigint := 0; it jsonb; v_pos integer := 0;
begin
  select * into e from enquiries where id = p_enquiry for update;
  if not found then raise exception 'enquiry not found'; end if;
  if not is_org_member(e.organisation_id, array['owner', 'admin', 'staff']::member_role[]) then
    raise exception 'not allowed' using errcode = 'insufficient_privilege';
  end if;
  if e.status::text like 'closed%' then raise exception 'enquiry is closed'; end if;
  if jsonb_array_length(p_items) = 0 then raise exception 'a quotation needs at least one line'; end if;
  select * into q from quotations where enquiry_id = p_enquiry and status in ('draft', 'sent') for update;
  if not found then
    insert into quotations (enquiry_id, organisation_id) values (p_enquiry, e.organisation_id) returning * into q;
  end if;
  for it in select * from jsonb_array_elements(p_items) loop
    v_sub := v_sub + (it ->> 'quantity')::integer * (it ->> 'unit_price')::bigint;
  end loop;
  insert into quotation_versions (quotation_id, version, currency, subtotal, discount, tax_total, total, deposit_pct, valid_until, cancellation_policy, terms, notes)
    values (q.id, q.current_version + 1, e.currency, v_sub, coalesce(p_discount, 0), coalesce(p_tax, 0), v_sub - coalesce(p_discount, 0) + coalesce(p_tax, 0),
            p_deposit_pct, p_valid_until, p_policy, coalesce(p_terms, ''), coalesce(p_notes, ''))
    returning id into v_version;
  for it in select * from jsonb_array_elements(p_items) loop
    insert into quotation_items (version_id, description, quantity, unit, unit_price, line_total, position)
      values (v_version, it ->> 'description', (it ->> 'quantity')::integer, it ->> 'unit', (it ->> 'unit_price')::bigint,
              (it ->> 'quantity')::integer * (it ->> 'unit_price')::bigint, v_pos);
    v_pos := v_pos + 1;
  end loop;
  update quotations set status = 'sent', current_version = current_version + 1 where id = q.id;
  if e.status <> 'quoted' then update enquiries set status = 'quoted' where id = p_enquiry; end if;
  perform audit('quotation.sent', 'quotation', q.id::text, jsonb_build_object('version', q.current_version + 1), e.organisation_id);
  return v_version;
end $$;

-- Accept a quotation version (customer) → booking. One booking per version (UNIQUE).
create or replace function public.accept_quotation(p_version uuid, p_fee_rule jsonb, p_ip inet default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v record; q record; e record; v_group uuid; v_booking uuid; v_existing uuid; v_deposit bigint;
begin
  select * into v from quotation_versions where id = p_version;
  if not found then raise exception 'quotation version not found'; end if;
  select * into q from quotations where id = v.quotation_id for update;
  select * into e from enquiries where id = q.enquiry_id;
  if e.customer_id <> auth.uid() then raise exception 'not allowed' using errcode = 'insufficient_privilege'; end if;
  -- Idempotent: a double tap returns the booking already created.
  select id into v_existing from bookings where quotation_version_id = p_version;
  if found then return v_existing; end if;
  if q.status <> 'sent' or q.current_version <> v.version then raise exception 'this version can no longer be accepted'; end if;
  if v.valid_until < current_date then raise exception 'this quotation has expired'; end if;
  v_deposit := (v.total * v.deposit_pct) / 100;
  insert into booking_groups (customer_id, currency) values (auth.uid(), v.currency) returning id into v_group;
  insert into bookings (booking_group_id, project_id, customer_id, organisation_id, quotation_version_id, service_date, currency, total,
                        deposit_amount, fee_rule, policy_snapshot, accepted_ip, is_demo)
    values (v_group, e.project_id, auth.uid(), e.organisation_id, p_version, e.event_date, v.currency, v.total, v_deposit, p_fee_rule,
            jsonb_build_object('cancellation_policy', v.cancellation_policy, 'terms', v.terms, 'deposit_pct', v.deposit_pct, 'version', v.version),
            p_ip, e.is_demo)
    returning id into v_booking;
  if v_deposit > 0 then
    insert into payment_schedule_items (booking_id, label, amount, due_date, position) values (v_booking, 'Deposit', v_deposit, current_date, 0);
  end if;
  if v.total - v_deposit > 0 then
    insert into payment_schedule_items (booking_id, label, amount, due_date, position)
      values (v_booking, 'Balance', v.total - v_deposit, greatest(current_date, coalesce(e.event_date - 14, current_date)), 1);
  end if;
  update quotations set status = 'accepted' where id = q.id;
  update enquiries set status = 'closed_converted' where id = e.id;
  perform audit('quotation.accepted', 'booking', v_booking::text, jsonb_build_object('version_id', p_version), e.organisation_id);
  return v_booking;
end $$;

-- RLS ----------------------------------------------------------------------
alter table public.listings enable row level security;
alter table public.packages enable row level security;
alter table public.media_assets enable row level security;
alter table public.event_projects enable row level security;
alter table public.project_collaborators enable row level security;
alter table public.enquiries enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_versions enable row level security;
alter table public.quotation_items enable row level security;
alter table public.booking_groups enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_status_history enable row level security;
alter table public.payment_schedule_items enable row level security;
alter table public.resources enable row level security;
alter table public.resource_blocks enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_reservations enable row level security;

create policy listings_public on public.listings for select to anon, authenticated using (status = 'live' or public.is_org_member(organisation_id) or public.is_platform_staff());
create policy listings_write on public.listings for all to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]))
  with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]));
create policy packages_public on public.packages for select to anon, authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and (l.status = 'live' or public.is_org_member(l.organisation_id))));
create policy packages_write on public.packages for all to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and public.is_org_member(l.organisation_id, array['owner', 'admin', 'staff']::public.member_role[])))
  with check (exists (select 1 from public.listings l where l.id = listing_id and public.is_org_member(l.organisation_id, array['owner', 'admin', 'staff']::public.member_role[])));
create policy media_public on public.media_assets for select to anon, authenticated using (true);
create policy media_write on public.media_assets for all to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]))
  with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]));

create policy projects_read on public.event_projects for select to authenticated using (public.has_project_permission(id, 'view'));
create policy projects_insert on public.event_projects for insert to authenticated with check (owner_id = auth.uid());
create policy projects_update on public.event_projects for update to authenticated using (public.has_project_permission(id, 'edit')) with check (public.has_project_permission(id, 'edit'));
create policy projects_delete on public.event_projects for delete to authenticated using (owner_id = auth.uid());
create policy collaborators_read on public.project_collaborators for select to authenticated using (public.has_project_permission(project_id, 'view') or user_id = auth.uid());
create policy collaborators_manage on public.project_collaborators for all to authenticated
  using (public.has_project_permission(project_id, 'manage')) with check (public.has_project_permission(project_id, 'manage'));

create policy enquiries_read on public.enquiries for select to authenticated
  using (customer_id = auth.uid() or public.has_project_permission(project_id, 'view') or public.is_org_member(organisation_id) or public.is_platform_staff());
create policy enquiries_insert on public.enquiries for insert to authenticated
  with check (customer_id = auth.uid() and public.has_project_permission(project_id, 'edit') and status = 'open');
create policy enquiries_vendor_update on public.enquiries for update to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]) or customer_id = auth.uid())
  with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]) or customer_id = auth.uid());

create policy quotations_read on public.quotations for select to authenticated
  using (public.is_org_member(organisation_id) or exists (select 1 from public.enquiries e where e.id = enquiry_id and (e.customer_id = auth.uid() or public.has_project_permission(e.project_id, 'view'))) or public.is_platform_staff());
create policy qversions_read on public.quotation_versions for select to authenticated
  using (exists (select 1 from public.quotations q where q.id = quotation_id));
create policy qitems_read on public.quotation_items for select to authenticated
  using (exists (select 1 from public.quotation_versions v where v.id = version_id));

create policy bgroups_read on public.booking_groups for select to authenticated using (customer_id = auth.uid() or public.is_platform_staff());
create policy bookings_read on public.bookings for select to authenticated
  using (customer_id = auth.uid() or public.has_project_permission(project_id, 'view') or public.is_org_member(organisation_id) or public.is_platform_staff());
create policy bhistory_read on public.booking_status_history for select to authenticated using (exists (select 1 from public.bookings b where b.id = booking_id));
create policy schedule_read on public.payment_schedule_items for select to authenticated using (exists (select 1 from public.bookings b where b.id = booking_id));

create policy resources_member on public.resources for all to authenticated
  using (public.is_org_member(organisation_id)) with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]));
create policy blocks_member on public.resource_blocks for select to authenticated
  using (exists (select 1 from public.resources r where r.id = resource_id and public.is_org_member(r.organisation_id)));
create policy blocks_manual on public.resource_blocks for insert to authenticated
  with check (status = 'manual' and exists (select 1 from public.resources r where r.id = resource_id and public.is_org_member(r.organisation_id, array['owner', 'admin', 'staff']::public.member_role[])));
create policy stock_member on public.stock_items for all to authenticated
  using (public.is_org_member(organisation_id)) with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]));
create policy stockres_member on public.stock_reservations for select to authenticated
  using (exists (select 1 from public.stock_items s where s.id = stock_item_id and public.is_org_member(s.organisation_id)));

grant select on public.listings, public.packages, public.media_assets to anon;
grant select, insert, update, delete on public.listings, public.packages, public.media_assets, public.event_projects, public.project_collaborators,
  public.resources, public.stock_items to authenticated;
grant select, insert, update on public.enquiries to authenticated;
grant select on public.quotations, public.quotation_versions, public.quotation_items, public.booking_groups, public.bookings,
  public.booking_status_history, public.payment_schedule_items, public.stock_reservations to authenticated;
grant select, insert on public.resource_blocks to authenticated;
