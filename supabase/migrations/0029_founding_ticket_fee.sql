-- Founding programme (confirmed by the owner, 31 Dec 2026): businesses that join during the launch
-- pay 8% commission on bookings (rule from 0009) and 4% per paid ticket instead of 6%, for their first
-- 6 months (config/site.ts commercial.foundingPeriodMonths, checked from organisations.created_at).
insert into public.fee_rules (kind, scope, scope_value, pct_bps)
select 'ticket_fee', 'promotion', 'founding', 400
where not exists (select 1 from public.fee_rules where kind = 'ticket_fee' and scope = 'promotion' and scope_value = 'founding');

-- Every business that signs up while the programme is open is a founding member. Close the programme
-- by setting this default back to false; existing members keep their rate until their 6 months end.
alter table public.organisations alter column founding_member set default true;
update public.organisations set founding_member = true where not is_demo and not founding_member;
