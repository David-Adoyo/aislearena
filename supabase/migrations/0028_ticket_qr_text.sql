-- Branded ticket QR codes: optional short text in the centre of the code (when there is no
-- ticket logo). Up to 6 characters, upper-case letters, digits, "&", "-" and spaces.
alter table public.public_events
  add column if not exists ticket_qr_text text not null default '';
do $$ begin
  alter table public.public_events add constraint ticket_qr_text_chars check (ticket_qr_text ~ '^[A-Z0-9& -]{0,6}$');
exception when duplicate_object then null; end $$;
