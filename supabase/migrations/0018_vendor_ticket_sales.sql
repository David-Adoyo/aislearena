-- Ticket sales for service providers. A vendor organisation can switch on ticketing
-- for itself (adds the organiser capability to the same organisation), so its ticket
-- revenue, platform commission and payouts live in the same business account.
-- Owners and admins only; verification already earned as a vendor carries over.

create or replace function public.enable_ticket_sales(p_org uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_level public.verification_level;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = 'insufficient_privilege'; end if;
  if not is_org_member(p_org, array['owner', 'admin']::member_role[]) then
    raise exception 'only owners and admins can turn on ticket sales' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from organisation_capabilities where organisation_id = p_org and capability = 'organiser') then return; end if;
  insert into organisation_capabilities values (p_org, 'organiser');
  select verification_level into v_level from vendor_profiles where organisation_id = p_org;
  insert into organiser_profiles (organisation_id, verification_level, settlement_enabled)
    values (p_org, coalesce(v_level, 'registered'), coalesce(v_level in ('identity', 'business'), false))
    on conflict (organisation_id) do nothing;
  perform audit('organisation.ticket_sales_enabled', 'organisation', p_org::text, '{}'::jsonb, p_org);
end $$;

revoke execute on function public.enable_ticket_sales(uuid) from public, anon;
grant execute on function public.enable_ticket_sales(uuid) to authenticated;
