-- Saved favourites (masterplan §5): customers save professionals, venues and events.
-- Items are referenced by public slug so samples and live listings work the same way.
create table if not exists public.saved_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('vendor', 'event')),
  slug text not null check (length(slug) between 1 and 120),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, slug)
);
create index if not exists saved_items_user_created on public.saved_items (user_id, created_at desc);

alter table public.saved_items enable row level security;
drop policy if exists saved_items_own on public.saved_items;
create policy saved_items_own on public.saved_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.saved_items to authenticated;
