-- 0001 Foundation: extensions, Supabase-compatible auth shim, roles, settings,
-- demo-data guard, audit log. Forward-only. Runs on Supabase and on plain Postgres 16.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;
create extension if not exists citext;
create extension if not exists pg_trgm;

-- Roles that Supabase provides. Created here only when missing (plain Postgres).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

-- Auth shim: Supabase already has auth.users and auth.uid(); only create when absent.
create schema if not exists auth;
do $$ begin
  if not exists (select 1 from information_schema.tables where table_schema = 'auth' and table_name = 'users') then
    create table auth.users (
      id uuid primary key default gen_random_uuid(),
      email citext unique,
      phone text unique,
      created_at timestamptz not null default now()
    );
  end if;
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'auth' and p.proname = 'uid') then
    execute $f$
      create function auth.uid() returns uuid language sql stable as
      $b$ select nullif(coalesce(current_setting('request.jwt.claim.sub', true),
             (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')), '')::uuid $b$
    $f$;
  end if;
end $$;
grant usage on schema auth to anon, authenticated, service_role;

-- Internal (non-exposed) schema for helpers and secrets-adjacent tables.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role, authenticated;

-- Platform settings (key/value, configurable without code changes).
create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

insert into public.platform_settings (key, value, description) values
  ('environment', '"local"', 'local | preview | staging | production. Production rejects demo rows.'),
  ('checkout_hold_minutes', '10', '{{CHECKOUT_HOLD_MINUTES}}'),
  ('booking_hold_minutes', '15', '{{BOOKING_HOLD_MINUTES}}'),
  ('auto_complete_hours', '72', '{{AUTO_COMPLETE_HOURS}}'),
  ('service_payout_hold_days', '3', '{{SERVICE_PAYOUT_HOLD_DAYS}}'),
  ('ticket_settlement_days', '3', '{{TICKET_SETTLEMENT_DAYS}}'),
  ('payout_dual_approval_threshold', '{"KES": 50000000}', '{{PAYOUT_DUAL_APPROVAL_THRESHOLD}} in minor units per currency'),
  ('refund_dual_approval_threshold', '{"KES": 10000000}', '{{REFUND_DUAL_APPROVAL_THRESHOLD}} in minor units per currency'),
  ('payout_details_cooloff_hours', '48', '{{PAYOUT_DETAILS_COOLOFF_HOURS}}'),
  ('review_window_days', '30', '{{REVIEW_WINDOW_DAYS}}'),
  ('transfer_cutoff_hours', '24', '{{TRANSFER_CUTOFF_HOURS}}'),
  ('deposit_release_pct', '0', '{{DEPOSIT_RELEASE_PCT}} — share of deposit released on confirmation to verified vendors');

create or replace function public.setting(k text) returns jsonb language sql stable security definer set search_path = public as
$$ select value from public.platform_settings where key = k $$;

create or replace function public.setting_int(k text) returns integer language sql stable security definer set search_path = public as
$$ select (value #>> '{}')::integer from public.platform_settings where key = k $$;

create or replace function public.app_environment() returns text language sql stable security definer set search_path = public as
$$ select coalesce(nullif(current_setting('app.environment', true), ''), (select value #>> '{}' from public.platform_settings where key = 'environment'), 'local') $$;

-- Demo-data guard (masterplan A2.5, E2): rows flagged is_demo are rejected in production.
create or replace function private.reject_demo_in_production() returns trigger language plpgsql as $$
begin
  if new.is_demo and public.app_environment() = 'production' then
    raise exception 'demo data is not allowed in production (table %)', tg_table_name using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- Generic updated_at maintenance.
create or replace function private.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- Append-only guard used on ledger, scans, audit logs and status history.
create or replace function private.forbid_mutation() returns trigger language plpgsql as $$
begin raise exception '% is append-only', tg_table_name using errcode = 'insufficient_privilege'; end $$;

-- Audit log (append-only).
create table public.audit_logs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  organisation_id uuid,
  detail jsonb not null default '{}'::jsonb,
  ip inet
);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create trigger audit_logs_append_only before update or delete on public.audit_logs for each row execute function private.forbid_mutation();

create or replace function public.audit(p_action text, p_entity_type text, p_entity_id text, p_detail jsonb default '{}'::jsonb, p_org uuid default null)
returns void language sql security definer set search_path = public as
$$ insert into public.audit_logs (actor_id, action, entity_type, entity_id, organisation_id, detail)
   values (auth.uid(), p_action, p_entity_type, p_entity_id, p_org, coalesce(p_detail, '{}'::jsonb)) $$;

create table public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text
);
insert into public.feature_flags (key, enabled, description) values
  ('offline_checkin', false, '{{OFFLINE_IN_R1}} — offline scanning packs'),
  ('seating', false, '{{SEATING_IN_R1}} — reserved seating'),
  ('guest_checkout', true, '{{GUEST_CHECKOUT}}'),
  ('ai_planning_assistant', true, 'Stage 11 planning assistant (grounded, rule-based until {{AI_PROVIDER}} is set)');
