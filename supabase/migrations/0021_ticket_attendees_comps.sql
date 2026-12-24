-- Phase 5 ticketing (masterplan §7): attendee names per ticket and complimentary tickets.

alter table public.ticket_orders add column if not exists attendee_names text[] not null default '{}';
alter table public.ticket_orders add column if not exists source text not null default 'sale';
alter table public.ticket_orders drop constraint if exists ticket_orders_source_check;
alter table public.ticket_orders add constraint ticket_orders_source_check check (source in ('sale', 'complimentary'));
alter table public.ticket_orders add column if not exists issued_by uuid references auth.users (id);
alter table public.ticket_orders drop constraint if exists ticket_orders_attendee_names_check;
alter table public.ticket_orders add constraint ticket_orders_attendee_names_check check (cardinality(attendee_names) <= 200);

-- Fulfilment now names each ticket after its attendee (falls back to the buyer).
create or replace function public.fulfil_ticket_order(p_order uuid) returns text language plpgsql security definer set search_path = public as $$
declare o record; h record; it record; tt record; i integer; v_ok integer; v_name text; v_n integer := 0;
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
      v_n := v_n + 1;
      v_name := coalesce(nullif(trim(o.attendee_names[v_n]), ''), o.buyer_name);
      insert into tickets (order_id, order_item_id, admission_index, event_id, ticket_type_id, holder_id, holder_name, holder_email, is_demo)
        values (p_order, it.id, i, o.event_id, it.ticket_type_id, o.buyer_id, v_name, o.buyer_email, o.is_demo);
    end loop;
  end loop;
  perform assign_order_seats(p_order);
  update ticket_orders set status = 'fulfilled', paid_at = coalesce(paid_at, now()) where id = p_order;
  return 'fulfilled';
end $$;

-- Complimentary tickets: issued by the event's owner, admin or staff, free of charge and fees,
-- from any tier (including hidden ones) and outside sales windows, but never beyond capacity.
create or replace function public.issue_complimentary_tickets(p_type uuid, p_name text, p_email text, p_quantity integer)
returns uuid language plpgsql security definer set search_path = public as $$
declare tt record; e record; v_order uuid; v_ok integer;
begin
  select * into tt from ticket_types where id = p_type;
  if not found then raise exception 'unknown ticket type'; end if;
  select * into e from public_events where id = tt.event_id;
  if not is_org_member(e.organisation_id, array['owner', 'admin', 'staff']::member_role[]) then
    raise exception 'not authorised for this event' using errcode = 'insufficient_privilege';
  end if;
  if e.status not in ('draft', 'in_review', 'published', 'postponed') then raise exception 'this event can no longer issue tickets' using errcode = 'check_violation'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 50 then raise exception 'issue between 1 and 50 complimentary tickets' using errcode = 'check_violation'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'enter the guest''s name' using errcode = 'check_violation'; end if;
  if coalesce(p_email, '') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'enter a valid email' using errcode = 'check_violation'; end if;
  insert into ticket_orders (event_id, buyer_id, buyer_email, buyer_name, currency, face_total, fee_total, total, fee_rule, status, hold_expires_at, is_demo, source, issued_by)
    values (e.id, (select id from auth.users where lower(email) = lower(trim(p_email)) limit 1), lower(trim(p_email)), trim(p_name), e.currency, 0, 0, 0,
            jsonb_build_object('model', 'complimentary', 'fee_bps', 0), 'pending', now() + interval '10 minutes', e.is_demo, 'complimentary', auth.uid())
    returning id into v_order;
  update ticket_types set held = held + p_quantity where id = tt.id and sold + held + p_quantity <= capacity;
  get diagnostics v_ok = row_count;
  if v_ok = 0 then raise exception 'not enough % tickets left', tt.name using errcode = 'P0001', hint = 'sold_out'; end if;
  if tt.pool_id is not null then
    update inventory_pools set held = held + p_quantity where id = tt.pool_id and sold + held + p_quantity <= capacity;
    get diagnostics v_ok = row_count;
    if v_ok = 0 then raise exception 'not enough % tickets left', tt.name using errcode = 'P0001', hint = 'sold_out'; end if;
  end if;
  update public_events set held = held + p_quantity * tt.admissions_per_ticket where id = e.id and sold + held + p_quantity * tt.admissions_per_ticket <= capacity;
  get diagnostics v_ok = row_count;
  if v_ok = 0 then raise exception 'this event is full' using errcode = 'P0001', hint = 'sold_out'; end if;
  insert into inventory_holds (order_id, ticket_type_id, pool_id, quantity, expires_at) values (v_order, tt.id, tt.pool_id, p_quantity, now() + interval '10 minutes');
  insert into ticket_order_items (order_id, ticket_type_id, quantity, unit_face, unit_fee) values (v_order, tt.id, p_quantity, 0, 0);
  perform fulfil_ticket_order(v_order);
  return v_order;
end $$;

revoke execute on function public.issue_complimentary_tickets(uuid, text, text, integer) from public, anon;
grant execute on function public.issue_complimentary_tickets(uuid, text, text, integer) to authenticated;
revoke execute on function public.fulfil_ticket_order(uuid) from public, anon, authenticated;
