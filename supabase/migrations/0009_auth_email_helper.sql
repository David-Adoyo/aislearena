-- RLS policies must not read auth.users directly (the authenticated role has no access to it,
-- on Supabase or here). A SECURITY DEFINER helper returns only the caller's own email.
create or replace function public.auth_email() returns text
language sql stable security definer set search_path = '' as $$
  select email::text from auth.users where id = auth.uid()
$$;
revoke all on function public.auth_email() from public;
grant execute on function public.auth_email() to authenticated;

drop policy if exists transfers_read on public.ticket_transfers;
create policy transfers_read on public.ticket_transfers for select to authenticated
  using (from_user = auth.uid() or lower(to_email) = lower(public.auth_email()) or public.is_platform_staff());

-- Founding professionals: reduced commission ({{FOUNDING_COMMISSION}}, config/site.ts) for their
-- first months on the platform. The app applies the "founding" promotion while it lasts.
insert into public.fee_rules (kind, scope, scope_value, pct_bps)
select 'service_commission', 'promotion', 'founding', 800
where not exists (select 1 from public.fee_rules where kind = 'service_commission' and scope = 'promotion' and scope_value = 'founding');
