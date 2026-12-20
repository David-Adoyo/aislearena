-- Post-event photos. An event's photos are either promotional ("promo": cover and
-- gallery shown before and during sales) or a recap gallery added after the event has
-- started ("recap"), shown on the public event page once it has happened.

alter table public.media_assets add column if not exists gallery text not null default 'promo';
do $$ begin
  alter table public.media_assets add constraint media_gallery_check check (gallery in ('promo', 'recap') and (gallery = 'promo' or event_id is not null));
exception when duplicate_object then null; end $$;
create index if not exists media_event_gallery_idx on public.media_assets (event_id, gallery, position);
