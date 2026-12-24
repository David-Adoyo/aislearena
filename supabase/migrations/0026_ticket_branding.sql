-- Branded tickets (free for every organiser): per-event colours, a short message, an
-- optional cover image band and an optional logo. Colours are validated hex values; the
-- app picks readable text colours and always prints the QR code on white.

alter table public.public_events
  add column if not exists ticket_bg text,
  add column if not exists ticket_accent text,
  add column if not exists ticket_message text not null default '',
  add column if not exists ticket_show_cover boolean not null default true;

do $$ begin
  alter table public.public_events add constraint ticket_bg_hex check (ticket_bg is null or ticket_bg ~ '^#[0-9a-f]{6}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.public_events add constraint ticket_accent_hex check (ticket_accent is null or ticket_accent ~ '^#[0-9a-f]{6}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.public_events add constraint ticket_message_len check (length(ticket_message) <= 140);
exception when duplicate_object then null; end $$;

-- The ticket logo is an event image in its own gallery, so it never appears in the
-- public photo gallery. One per event (enforced in the app and by this index).
alter table public.media_assets drop constraint if exists media_gallery_check;
alter table public.media_assets add constraint media_gallery_check
  check (gallery in ('promo', 'recap', 'ticket_logo') and (gallery = 'promo' or event_id is not null));
create unique index if not exists media_one_ticket_logo on public.media_assets (event_id) where gallery = 'ticket_logo';
