-- Function privileges, explicitly. Postgres grants EXECUTE to PUBLIC on every new
-- function, and Supabase additionally grants anon/authenticated by default, which
-- exposes them through the REST API (/rest/v1/rpc/...). Server-only functions (order
-- creation with fees, fulfilment, holds, audit writes) must only run as the app's
-- service connection. Functions that check permissions themselves stay callable.

revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'alter default privileges in schema public revoke execute on functions from anon, authenticated';
  end if;
end $$;

-- Read-only helpers used inside RLS policies (evaluated for anon and signed-in users).
do $$
declare f text;
begin
  foreach f in array array['is_org_member', 'is_platform_staff', 'has_capability', 'has_project_permission', 'is_conversation_participant',
                           'is_gate_staff', 'entitlement', 'setting', 'setting_int', 'app_environment', 'seat_label'] loop
    execute (select string_agg(format('grant execute on function public.%I(%s) to anon, authenticated', p.proname, pg_get_function_identity_arguments(p.oid)), '; ')
               from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f);
  end loop;
  -- Actions a signed-in user may take; each function checks who is calling.
  foreach f in array array['accept_project_invite', 'accept_quotation', 'accept_ticket_transfer', 'apply_checklist_template', 'check_in_ticket',
                           'check_in_ticket_offline', 'pass_out_ticket', 'create_organisation', 'create_seat_block', 'decide_verification', 'review_event',
                           'open_dispute', 'record_offline_conflict', 'record_offline_pack', 'register_offline_device', 'send_quotation',
                           'set_payout_account', 'submit_review'] loop
    execute (select string_agg(format('grant execute on function public.%I(%s) to authenticated', p.proname, pg_get_function_identity_arguments(p.oid)), '; ')
               from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f);
  end loop;
end $$;
-- Everything else (create_ticket_order, fulfil_ticket_order, hold_order_seats, assign_order_seats,
-- release_expired_holds, reserve_stock, audit, sweep_billing) is service-only. (auth_email: see 0025.)
