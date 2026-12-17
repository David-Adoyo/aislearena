-- 0002 Identity & access: profiles, organisations, capabilities, memberships,
-- platform staff, verification, sign-in codes. RLS helpers.

create type public.capability as enum ('vendor', 'organiser', 'corporate_buyer');
create type public.member_role as enum ('owner', 'admin', 'finance', 'staff', 'gate_staff', 'viewer');
create type public.staff_role as enum ('super_admin', 'operations', 'finance', 'trust_safety', 'support', 'content');
create type public.verification_level as enum ('registered', 'profile_complete', 'identity', 'business', 'professional', 'track_record');
create type public.case_status as enum ('submitted', 'in_review', 'approved', 'rejected', 'more_info');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  email citext,
  phone text,
  country_code char(2) not null default 'KE',
  locale text not null default 'en',
  timezone text not null default 'Africa/Nairobi',
  marketing_consent boolean not null default false,
  mfa_enabled boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger profiles_demo before insert or update on public.profiles for each row execute function private.reject_demo_in_production();

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 2 and 120),
  country_code char(2) not null default 'KE',
  city text,
  about text not null default '',
  currency char(3) not null default 'KES',
  timezone text not null default 'Africa/Nairobi',
  status text not null default 'active' check (status in ('active', 'suspended')),
  founding_member boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid,
  updated_at timestamptz not null default now()
);
create trigger organisations_touch before update on public.organisations for each row execute function private.touch_updated_at();
create trigger organisations_demo before insert or update on public.organisations for each row execute function private.reject_demo_in_production();

create table public.organisation_capabilities (
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  capability public.capability not null,
  created_at timestamptz not null default now(),
  primary key (organisation_id, capability)
);

create table public.vendor_profiles (
  organisation_id uuid primary key references public.organisations (id) on delete cascade,
  primary_category text not null,
  service_areas text[] not null default '{}',
  languages text[] not null default '{en}',
  response_time_hours integer,
  cancellation_policy text not null default 'moderate' check (cancellation_policy in ('flexible', 'moderate', 'strict', 'custom')),
  deposit_pct integer not null default 30 check (deposit_pct between 0 and 100),
  verification_level public.verification_level not null default 'registered',
  plan text not null default 'free'
);

create table public.organiser_profiles (
  organisation_id uuid primary key references public.organisations (id) on delete cascade,
  verification_level public.verification_level not null default 'registered',
  events_published integer not null default 0,
  settlement_enabled boolean not null default false
);

create table public.memberships (
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (organisation_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.platform_staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null,
  mfa_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.verification_cases (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  level public.verification_level not null,
  status public.case_status not null default 'submitted',
  submitted_by uuid references auth.users (id),
  notes text not null default '',
  decided_by uuid references auth.users (id),
  decided_at timestamptz,
  decision_reason text,
  created_at timestamptz not null default now()
);
create unique index verification_cases_open_uniq on public.verification_cases (organisation_id, level) where status in ('submitted', 'in_review', 'more_info');

create table public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.verification_cases (id) on delete cascade,
  kind text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- One-time sign-in codes (hashed). Internal only.
create table private.sign_in_codes (
  id uuid primary key default gen_random_uuid(),
  email citext not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index sign_in_codes_email_idx on private.sign_in_codes (email, created_at desc);

-- RLS helper functions (masterplan E3).
create or replace function public.is_org_member(p_org uuid, p_roles public.member_role[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.organisation_id = p_org and m.user_id = auth.uid()
      and (p_roles is null or m.role = any (p_roles))
  )
$$;

create or replace function public.is_platform_staff(p_roles public.staff_role[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.platform_staff s
    where s.user_id = auth.uid() and (p_roles is null or s.role = any (p_roles) or s.role = 'super_admin')
  )
$$;

create or replace function public.has_capability(p_org uuid, p_cap public.capability)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organisation_capabilities where organisation_id = p_org and capability = p_cap)
$$;

-- Create an organisation with the caller as owner (server-side, audited).
create or replace function public.create_organisation(p_slug text, p_name text, p_caps public.capability[], p_country char(2), p_city text, p_currency char(3), p_category text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_cap public.capability;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = 'insufficient_privilege'; end if;
  insert into organisations (slug, name, country_code, city, currency, created_by)
    values (p_slug, p_name, p_country, p_city, p_currency, auth.uid()) returning id into v_id;
  insert into memberships (organisation_id, user_id, role) values (v_id, auth.uid(), 'owner');
  foreach v_cap in array p_caps loop
    insert into organisation_capabilities values (v_id, v_cap);
    if v_cap = 'vendor' then insert into vendor_profiles (organisation_id, primary_category) values (v_id, coalesce(p_category, 'event-planners')); end if;
    if v_cap = 'organiser' then insert into organiser_profiles (organisation_id) values (v_id); end if;
  end loop;
  perform audit('organisation.created', 'organisation', v_id::text, jsonb_build_object('caps', p_caps), v_id);
  return v_id;
end $$;

-- Decide a verification case (platform staff only).
create or replace function public.decide_verification(p_case uuid, p_approve boolean, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if not is_platform_staff(array['operations', 'trust_safety']::staff_role[]) then
    raise exception 'staff only' using errcode = 'insufficient_privilege';
  end if;
  update verification_cases set status = case when p_approve then 'approved'::case_status else 'rejected'::case_status end,
    decided_by = auth.uid(), decided_at = now(), decision_reason = p_reason
    where id = p_case and status in ('submitted', 'in_review', 'more_info') returning * into c;
  if not found then raise exception 'case not open'; end if;
  if p_approve then
    update vendor_profiles set verification_level = greatest(verification_level, c.level) where organisation_id = c.organisation_id;
    update organiser_profiles set verification_level = greatest(verification_level, c.level),
      settlement_enabled = settlement_enabled or c.level in ('identity', 'business') where organisation_id = c.organisation_id;
  end if;
  perform audit('verification.decided', 'verification_case', p_case::text, jsonb_build_object('approved', p_approve, 'reason', p_reason), c.organisation_id);
end $$;

-- RLS
alter table public.profiles enable row level security;
alter table public.organisations enable row level security;
alter table public.organisation_capabilities enable row level security;
alter table public.vendor_profiles enable row level security;
alter table public.organiser_profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.platform_staff enable row level security;
alter table public.verification_cases enable row level security;
alter table public.verification_documents enable row level security;
alter table public.audit_logs enable row level security;
alter table public.platform_settings enable row level security;
alter table public.feature_flags enable row level security;

create policy profiles_self on public.profiles for select to authenticated using (id = auth.uid() or public.is_platform_staff());
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy organisations_public_read on public.organisations for select to anon, authenticated using (status = 'active');
create policy organisations_admin_update on public.organisations for update to authenticated
  using (public.is_org_member(id, array['owner', 'admin']::public.member_role[])) with check (public.is_org_member(id, array['owner', 'admin']::public.member_role[]));

create policy caps_public_read on public.organisation_capabilities for select to anon, authenticated using (true);
create policy vendor_profiles_read on public.vendor_profiles for select to anon, authenticated using (true);
create policy vendor_profiles_update on public.vendor_profiles for update to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin']::public.member_role[]))
  with check (public.is_org_member(organisation_id, array['owner', 'admin']::public.member_role[]));
create policy organiser_profiles_read on public.organiser_profiles for select to anon, authenticated using (true);

create policy memberships_read on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.is_org_member(organisation_id) or public.is_platform_staff());

create policy staff_read on public.platform_staff for select to authenticated using (user_id = auth.uid() or public.is_platform_staff());

create policy vcases_read on public.verification_cases for select to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin']::public.member_role[]) or public.is_platform_staff());
create policy vcases_insert on public.verification_cases for insert to authenticated
  with check (public.is_org_member(organisation_id, array['owner', 'admin']::public.member_role[]) and status = 'submitted' and submitted_by = auth.uid());
create policy vdocs_read on public.verification_documents for select to authenticated
  using (exists (select 1 from public.verification_cases c where c.id = case_id and (public.is_org_member(c.organisation_id, array['owner', 'admin']::public.member_role[]) or public.is_platform_staff())));

create policy audit_staff_read on public.audit_logs for select to authenticated using (public.is_platform_staff());
create policy settings_read on public.platform_settings for select to anon, authenticated using (true);
create policy flags_read on public.feature_flags for select to anon, authenticated using (true);

grant select, update on public.profiles to authenticated;
grant select on public.organisations, public.organisation_capabilities, public.vendor_profiles, public.organiser_profiles, public.platform_settings, public.feature_flags to anon, authenticated;
grant update on public.organisations, public.vendor_profiles to authenticated;
grant select on public.memberships, public.platform_staff, public.verification_documents, public.audit_logs to authenticated;
grant select, insert on public.verification_cases to authenticated;
