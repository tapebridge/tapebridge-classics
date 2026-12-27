-- Tape Bridge Classics: owner-posted listings (private owner link).
-- Run once in the Supabase SQL editor (or via supabase db push).
-- Rules followed: RLS enabled on every new table in this same script;
-- explicit grants for new public tables (post-Oct 30, 2026 Data API change);
-- public can READ live listings only — all writes go through the
-- classics-owner Edge Function (service role) after token validation.

create extension if not exists pgcrypto;

-- 1) Listings -------------------------------------------------------------
create table if not exists public.classics_listings (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('Classic Cars', 'RVs', 'Mobile Stages')),
  title       text not null check (char_length(title) between 1 and 120),
  price       integer not null check (price > 0 and price <= 10000000),
  location    text not null default '' check (char_length(location) <= 80),
  detail      text not null default '' check (char_length(detail) <= 300),
  photos      jsonb not null default '[]'::jsonb
              check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) between 1 and 10),
  status      text not null default 'live' check (status in ('live', 'sold')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.classics_listings enable row level security;

grant select on public.classics_listings to anon;
grant select, insert, update, delete on public.classics_listings to service_role;
-- No grants for authenticated; no public write policies at all.

drop policy if exists "classics listings public read live" on public.classics_listings;
create policy "classics listings public read live"
  on public.classics_listings
  for select
  to anon
  using (status = 'live');

-- 2) Owner tokens (hashed only; rotatable / revocable) --------------------
create table if not exists public.classics_owner_tokens (
  id          uuid primary key default gen_random_uuid(),
  label       text not null default 'owner',
  token_hash  text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz,
  last_used_at timestamptz
);

alter table public.classics_owner_tokens enable row level security;
grant select, insert, update, delete on public.classics_owner_tokens to service_role;
-- Zero policies for anon/authenticated: token hashes are never readable
-- through the Data API.

-- 3) Rate limiting ---------------------------------------------------------
create table if not exists public.classics_rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  count        integer not null default 0
);

alter table public.classics_rate_limits enable row level security;
grant select, insert, update, delete on public.classics_rate_limits to service_role;
-- Zero policies for anon/authenticated.

-- 4) Photo storage ---------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('classics-photos', 'classics-photos', true)
on conflict (id) do nothing;

-- Public may view listing photos; uploads/deletes happen only via the
-- Edge Function's service-role key (which bypasses RLS).
drop policy if exists "classics photos public read" on storage.objects;
create policy "classics photos public read"
  on storage.objects
  for select
  to anon
  using (bucket_id = 'classics-photos');
