-- Stage 8b: offline check-in. A scanner downloads a signed pack, admits tickets locally,
-- then syncs. The database stays the source of truth: an offline admission only counts if
-- the ticket is still valid at sync time; otherwise the scan is stored as a conflict.

-- Register (or reuse) a scanner device for the calling gate staff member.
create or replace function public.register_offline_device(p_event uuid, p_label text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not is_gate_staff(p_event) then raise exception 'not authorised for this event' using errcode = 'insufficient_privilege'; end if;
  insert into scanner_devices (event_id, label, pairing_code, paired_by, paired_at)
  values (p_event, left(coalesce(nullif(trim(p_label), ''), 'Offline scanner'), 60), encode(gen_random_bytes(6), 'hex'), auth.uid(), now())
  returning id into v_id;
  return v_id;
end $$;

-- Record a pack download (audit of which device holds which data).
create or replace function public.record_offline_pack(p_event uuid, p_device uuid, p_count integer, p_signature text, p_key text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_gate_staff(p_event) then raise exception 'not authorised for this event' using errcode = 'insufficient_privilege'; end if;
  if not exists (select 1 from scanner_devices where id = p_device and event_id = p_event and revoked_at is null) then
    raise exception 'unknown or revoked device';
  end if;
  insert into offline_packs (event_id, device_id, ticket_count, signature, key_id, expires_at)
  values (p_event, p_device, p_count, p_signature, p_key, now() + interval '24 hours');
end $$;

-- Apply one offline scan. Idempotent per (device, sequence) so a retried sync is harmless.
create or replace function public.check_in_ticket_offline(
  p_ticket uuid, p_event uuid, p_version integer, p_gate uuid, p_device uuid, p_device_time timestamptz, p_seq bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t record; v_reason text; v_at timestamptz;
begin
  if not is_gate_staff(p_event) then raise exception 'not authorised for this event' using errcode = 'insufficient_privilege'; end if;
  if not exists (select 1 from scanner_devices where id = p_device and event_id = p_event and revoked_at is null) then
    raise exception 'unknown or revoked device';
  end if;
  if exists (select 1 from ticket_scans where device_id = p_device and device_seq = p_seq and mode = 'offline') then
    return jsonb_build_object('accepted', null, 'reason', 'already_synced');
  end if;
  -- Never trust a device clock that runs ahead of the server.
  v_at := least(coalesce(p_device_time, now()), now());
  update tickets set status = 'checked_in', checked_in_at = v_at, gate_id = p_gate, device_id = p_device, staff_id = auth.uid()
    where id = p_ticket and event_id = p_event and credential_version = p_version and status = 'valid'
    returning * into t;
  if found then
    insert into ticket_scans (ticket_id, event_id, gate_id, device_id, staff_id, accepted, reason, mode, device_time, device_seq)
    values (p_ticket, p_event, p_gate, p_device, auth.uid(), true, 'accepted', 'offline', p_device_time, p_seq);
    return jsonb_build_object('accepted', true, 'reason', 'accepted');
  end if;
  select * into t from tickets where id = p_ticket;
  if not found or t.event_id <> p_event then v_reason := 'not_found';
  elsif t.status = 'checked_in' then v_reason := 'already_checked_in';
  elsif t.status in ('revoked', 'refunded', 'superseded') or t.credential_version <> p_version then v_reason := 'superseded_or_cancelled';
  else v_reason := 'rejected'; end if;
  -- The guest was already let in offline: record it as a conflict for the organiser to review.
  insert into ticket_scans (ticket_id, event_id, gate_id, device_id, staff_id, accepted, reason, mode, device_time, device_seq, conflict)
  values (case when t.id is null then null else p_ticket end, p_event, p_gate, p_device, auth.uid(), false, v_reason, 'offline', p_device_time, p_seq, true);
  return jsonb_build_object('accepted', false, 'reason', v_reason, 'conflict', true);
end $$;

-- Record an in-batch duplicate (same ticket admitted twice offline) as a conflict.
create or replace function public.record_offline_conflict(
  p_ticket uuid, p_event uuid, p_gate uuid, p_device uuid, p_device_time timestamptz, p_seq bigint, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_gate_staff(p_event) then raise exception 'not authorised for this event' using errcode = 'insufficient_privilege'; end if;
  if exists (select 1 from ticket_scans where device_id = p_device and device_seq = p_seq and mode = 'offline') then return; end if;
  insert into ticket_scans (ticket_id, event_id, gate_id, device_id, staff_id, accepted, reason, mode, device_time, device_seq, conflict)
  values (p_ticket, p_event, p_gate, p_device, auth.uid(), false, left(p_reason, 40), 'offline', p_device_time, p_seq, true);
end $$;

create index if not exists ticket_scans_device_seq on public.ticket_scans (device_id, device_seq) where mode = 'offline';

revoke all on function public.register_offline_device(uuid, text) from public, anon;
revoke all on function public.record_offline_pack(uuid, uuid, integer, text, text) from public, anon;
revoke all on function public.check_in_ticket_offline(uuid, uuid, integer, uuid, uuid, timestamptz, bigint) from public, anon;
revoke all on function public.record_offline_conflict(uuid, uuid, uuid, uuid, timestamptz, bigint, text) from public, anon;
grant execute on function public.register_offline_device(uuid, text) to authenticated;
grant execute on function public.record_offline_pack(uuid, uuid, integer, text, text) to authenticated;
grant execute on function public.check_in_ticket_offline(uuid, uuid, integer, uuid, uuid, timestamptz, bigint) to authenticated;
grant execute on function public.record_offline_conflict(uuid, uuid, uuid, uuid, timestamptz, bigint, text) to authenticated;
