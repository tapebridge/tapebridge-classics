create table if not exists public.classics_sold_listings (
  listing_id text primary key,
  category text not null check (category in ('Classic Cars','RVs','Mobile Stages')),
  sold_at timestamptz not null default now()
);
alter table public.classics_sold_listings enable row level security;
grant select on public.classics_sold_listings to anon, authenticated;
grant all on public.classics_sold_listings to service_role;
drop policy if exists "public read sold listings" on public.classics_sold_listings;
create policy "public read sold listings" on public.classics_sold_listings for select to anon, authenticated using (true);
