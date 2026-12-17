-- Stage 8c: reserved seating. Seats belong to a ticket type; a seated ticket type's
-- capacity equals its seat count. Buyers pick seats at checkout (held with the order) or
-- get the best available seats when the order is fulfilled. One active allocation per
-- seat is enforced by the unique index seat_allocations_one_active.

alter table public.tickets add column if not exists seat_id uuid references public.seats (id);
create unique index if not exists tickets_seat_active on public.tickets (seat_id) where seat_id is not null and status in ('valid', 'checked_in');
alter table public.seats add column if not exists position integer not null default 0;

create or replace function public.seat_label(p_seat uuid) returns text language sql stable security definer set search_path = public as $$
  select s.section || ' · Row ' || s.row_label || ' · Seat ' || s.seat_number from seats s where s.id = p_seat
$$;

-- Organiser: lay out a block of seats for a ticket type (rows A, B, C…).
create or replace function public.create_seat_block(p_type uuid, p_section text, p_rows integer, p_per_row integer, p_accessible_rows text[] default '{}')
returns integer language plpgsql security definer set search_path = public as $$
declare tt record; e record; r integer; n integer; v_row text; v_count integer; v_pos integer;
begin
  select * into tt from ticket_types where id = p_type for update;
  if not found then raise exception 'unknown ticket type'; end if;
  select * into e from public_events where id = tt.event_id;
  if not is_org_member(e.organisation_id, array['owner', 'admin']::member_role[]) then
    raise exception 'not authorised' using errcode = 'insufficient_privilege';
  end if;
  if p_rows < 1 or p_rows > 26 or p_per_row < 1 or p_per_row > 100 then raise exception 'use 1–26 rows and 1–100 seats per row'; end if;
  if length(trim(coalesce(p_section, ''))) = 0 then raise exception 'name the section'; end if;
  select coalesce(max(position), 0) into v_pos from seats where event_id = tt.event_id;
  for r in 1 .. p_rows loop
    v_row := chr(64 + r);
    for n in 1 .. p_per_row loop
      v_pos := v_pos + 1;
      insert into seats (event_id, ticket_type_id, section, row_label, seat_number, accessible, position)
      values (tt.event_id, p_type, trim(p_section), v_row, n, v_row = any (p_accessible_rows), v_pos)
      on conflict (event_id, section, row_label, seat_number) do nothing;
    end loop;
  end loop;
  select count(*) into v_count from seats where ticket_type_id = p_type;
  if v_count < tt.sold + tt.held then raise exception 'more tickets are sold than seats in this layout'; end if;
  update ticket_types set capacity = v_count where id = p_type;
  return v_count;
end $$;

-- Buyer: hold chosen seats for a pending order (same expiry as the order's inventory hold).
create or replace function public.hold_order_seats(p_order uuid, p_seats uuid[]) returns void language plpgsql security definer set search_path = public as $$
declare o record; it record; v_n integer;
begin
  select * into o from ticket_orders where id = p_order for update;
  if not found or o.status not in ('pending', 'awaiting_payment') or o.hold_expires_at <= now() then raise exception 'this order can no longer change'; end if;
  if (select count(*) from unnest(p_seats)) <> (select count(distinct x) from unnest(p_seats) x) then raise exception 'each seat can be chosen once'; end if;
  for it in select oi.ticket_type_id, oi.quantity * t.admissions_per_ticket as need, t.name from ticket_order_items oi join ticket_types t on t.id = oi.ticket_type_id
            where oi.order_id = p_order and exists (select 1 from seats s where s.ticket_type_id = oi.ticket_type_id) loop
    select count(*) into v_n from seats where id = any (p_seats) and ticket_type_id = it.ticket_type_id;
    if v_n not in (0, it.need) then raise exception 'choose % seats for %', it.need, it.name using errcode = 'check_violation'; end if;
  end loop;
  if exists (select 1 from unnest(p_seats) x where not exists (
      select 1 from seats s join ticket_order_items oi on oi.ticket_type_id = s.ticket_type_id and oi.order_id = p_order where s.id = x)) then
    raise exception 'a chosen seat is not part of this order';
  end if;
  begin
    insert into seat_allocations (seat_id, order_id, status, expires_at) select x, p_order, 'held', o.hold_expires_at from unnest(p_seats) x;
  exception when unique_violation then
    raise exception 'one of those seats was just taken — choose again' using errcode = 'P0001', hint = 'seat_taken';
  end;
end $$;

-- Fulfilment: give each seated ticket its held seat, or the best available seat.
create or replace function public.assign_order_seats(p_order uuid) returns void language plpgsql security definer set search_path = public as $$
declare t record; v_seat uuid; v_alloc uuid;
begin
  for t in select tk.id, tk.ticket_type_id from tickets tk where tk.order_id = p_order and tk.seat_id is null
           and exists (select 1 from seats s where s.ticket_type_id = tk.ticket_type_id) order by tk.order_item_id, tk.admission_index loop
    select a.id, a.seat_id into v_alloc, v_seat from seat_allocations a join seats s on s.id = a.seat_id
      where a.order_id = p_order and a.ticket_id is null and a.status = 'held' and s.ticket_type_id = t.ticket_type_id
      order by s.position limit 1 for update of a;
    if v_alloc is null then
      -- No held seat (none chosen, or the hold lapsed): take the best available seat.
      loop
        select s.id into v_seat from seats s where s.ticket_type_id = t.ticket_type_id
          and not exists (select 1 from seat_allocations a where a.seat_id = s.id and a.status in ('held', 'sold'))
          order by s.accessible, s.position limit 1;
        if v_seat is null then raise exception 'refund_required' using errcode = 'P0001', hint = 'refund_required'; end if;
        begin
          insert into seat_allocations (seat_id, order_id, ticket_id, status) values (v_seat, p_order, t.id, 'sold') returning id into v_alloc;
          exit;
        exception when unique_violation then v_seat := null; -- someone else got it; try the next one
        end;
      end loop;
    else
      update seat_allocations set status = 'sold', ticket_id = t.id, expires_at = null where id = v_alloc;
    end if;
    update tickets set seat_id = v_seat where id = t.id;
    v_alloc := null; v_seat := null;
  end loop;
end $$;

-- A superseded ticket (transfer) passes its seat to the new ticket.
create or replace function private.carry_seat_on_transfer() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.superseded_by is not null and old.superseded_by is null and old.seat_id is not null then
    update tickets set seat_id = null where id = new.id;
    update tickets set seat_id = old.seat_id where id = new.superseded_by;
    update seat_allocations set ticket_id = new.superseded_by where ticket_id = new.id and status = 'sold';
  end if;
  return null;
end $$;
drop trigger if exists carry_seat_on_transfer on public.tickets;
create trigger carry_seat_on_transfer after update of superseded_by on public.tickets for each row execute function private.carry_seat_on_transfer();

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
  -- Seats held by expired orders go back on sale.
  update seat_allocations set status = 'released' where status = 'held' and expires_at <= now();
  update ticket_orders set status = 'expired' where status in ('pending', 'awaiting_payment') and hold_expires_at <= now()
    and not exists (select 1 from inventory_holds ih where ih.order_id = ticket_orders.id and ih.released_at is null and ih.converted_at is null);
  return n;
end $$;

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
  perform assign_order_seats(p_order);
  update ticket_orders set status = 'fulfilled', paid_at = coalesce(paid_at, now()) where id = p_order;
  return 'fulfilled';
end $$;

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
    return jsonb_build_object('accepted', true, 'reason', 'accepted', 'holder', t.holder_name, 'ticket_type', tt.name, 'seat', seat_label(t.seat_id));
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
    'first_scan_at', t.checked_in_at, 'first_scan_gate', v_gate_name, 'seat', seat_label(t.seat_id));
end $$;

revoke all on function public.create_seat_block(uuid, text, integer, integer, text[]) from public, anon;
grant execute on function public.create_seat_block(uuid, text, integer, integer, text[]) to authenticated;
