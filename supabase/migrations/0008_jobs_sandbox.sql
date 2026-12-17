-- 0008 Sandbox payment store (local/preview only) and scheduled jobs.

create table private.sandbox_charges (
  reference text primary key,
  amount bigint not null,
  currency char(3) not null,
  outcome text check (outcome in ('succeeded', 'failed', 'cancelled', 'timed_out')),
  created_at timestamptz not null default now()
);

-- Sandbox rows must never exist in production.
create or replace function private.reject_sandbox_in_production() returns trigger language plpgsql as $$
begin
  if public.app_environment() = 'production' then raise exception 'sandbox payments are disabled in production'; end if;
  return new;
end $$;
create trigger sandbox_charges_guard before insert on private.sandbox_charges for each row execute function private.reject_sandbox_in_production();

-- Sweepers. On Supabase (pg_cron available) these run every minute; locally the app
-- calls them lazily (release_expired_holds runs before every new hold).
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('release-expired-holds', '* * * * *', 'select public.release_expired_holds()');
    perform cron.schedule('expire-resource-holds', '* * * * *', $c$update public.resource_blocks set status = 'released' where status = 'held' and expires_at < now()$c$);
    perform cron.schedule('expire-stock-holds', '* * * * *', $c$update public.stock_reservations set status = 'released' where status = 'held' and expires_at < now()$c$);
  end if;
end $$;
