-- 0023 Availability calendar (masterplan §6: venue availability).
-- A business marks days as unavailable ("blocked") or provisionally held ("tentative").
-- Confirmed bookings count as busy automatically. The public sees only which days are busy,
-- never who booked them or why.

create table public.availability_blocks (
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  day date not null,
  kind text not null default 'blocked' check (kind in ('blocked', 'tentative')),
  note text not null default '' check (length(note) <= 200),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  primary key (organisation_id, day)
);

alter table public.availability_blocks enable row level security;
create policy availability_blocks_team on public.availability_blocks
  for all to authenticated
  using (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]))
  with check (public.is_org_member(organisation_id, array['owner', 'admin', 'staff']::public.member_role[]));
grant select, insert, update, delete on public.availability_blocks to authenticated;

-- Busy days for a public profile: booked (confirmed or in progress), blocked or tentative.
-- Returns only dates and a state; at most 400 days per call.
create or replace function public.public_busy_days(p_org_slug text, p_from date, p_to date)
returns table (day date, state text)
language sql stable security definer set search_path = public as $$
  with o as (
    select id from public.organisations where slug = p_org_slug
  ), r as (
    select greatest(p_from, current_date) as f, least(p_to, p_from + 400) as t
  )
  select d.day, case when bool_or(d.booked) then 'booked' when bool_or(d.kind = 'blocked') then 'blocked' else 'tentative' end
    from (
      select b.service_date as day, true as booked, null::text as kind
        from public.bookings b, o, r
       where b.organisation_id = o.id and b.service_date between r.f and r.t
         and b.status in ('confirmed', 'in_service')
      union all
      select a.day, false, a.kind
        from public.availability_blocks a, o, r
       where a.organisation_id = o.id and a.day between r.f and r.t
    ) d
   group by d.day
   order by d.day
$$;
revoke all on function public.public_busy_days(text, date, date) from public;
grant execute on function public.public_busy_days(text, date, date) to anon, authenticated;
