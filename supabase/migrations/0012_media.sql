-- Media for listings and events. Bytes live in Supabase Storage when it is configured
-- (storage_path = bucket key) or, until then, inline in private.media_blobs
-- (storage_path = 'db:<id>'). Only images that passed server-side checks are stored.

alter table public.media_assets add column if not exists event_id uuid references public.public_events (id) on delete cascade;
alter table public.media_assets add column if not exists content_type text not null default 'image/jpeg'
  check (content_type in ('image/jpeg', 'image/png', 'image/webp'));
alter table public.media_assets add column if not exists byte_size integer not null default 0 check (byte_size between 0 and 5242880);
alter table public.media_assets add column if not exists width integer;
alter table public.media_assets add column if not exists height integer;
alter table public.media_assets add column if not exists uploaded_by uuid references auth.users (id);
create index if not exists media_listing_idx on public.media_assets (listing_id, position);
create index if not exists media_event_idx on public.media_assets (event_id, position);

create table if not exists private.media_blobs (
  media_id uuid primary key references public.media_assets (id) on delete cascade,
  data bytea not null
);

-- Public can see media of live listings and on-sale events; members see their own drafts.
drop policy if exists media_public on public.media_assets;
create policy media_public on public.media_assets for select to anon, authenticated using (
  (listing_id is not null and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'live'))
  or (event_id is not null and exists (select 1 from public.public_events e where e.id = event_id and e.status in ('published', 'postponed', 'ended', 'settled')))
  or public.is_org_member(organisation_id)
);
