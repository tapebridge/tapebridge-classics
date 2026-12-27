-- Tape Bridge Classics: owner-removed existing (hardcoded) listings.
-- Run once in the separate Classics Supabase project (tape-bridge-classics,
-- qbfdyctdysnuhmhkxopy) SQL editor. Do NOT run in the TapeBridge
-- recruiting project.
-- Rules followed: RLS enabled on the new table in this same script;
-- explicit grants for the new public table (post-Oct 30, 2026 Data API
-- change); public can READ hidden IDs only — all writes go through the
-- classics-owner Edge Function (service role) after token validation and
-- allowlist checking against the 13 existing listing IDs.

create table if not exists public.classics_hidden_listings (
  listing_id text primary key
    check (listing_id ~ '^existing-[a-z0-9-]+$' and char_length(listing_id) <= 80),
  category   text not null
    check (category in ('Classic Cars', 'RVs', 'Mobile Stages')),
  hidden_at  timestamptz not null default now()
);

alter table public.classics_hidden_listings enable row level security;

grant select on public.classics_hidden_listings to anon;
grant select, insert, update, delete on public.classics_hidden_listings to service_role;
-- No grants for authenticated; no public write policies at all.

drop policy if exists "classics hidden listings public read" on public.classics_hidden_listings;
create policy "classics hidden listings public read"
  on public.classics_hidden_listings
  for select
  to anon
  using (true);
