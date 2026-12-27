# Tape Bridge Classics — private owner-link posting

Status: **live since Dec 26, 2026** in the separate Classics Supabase
project. Manage-all-listings update (example placeholders, top
Post/Manage navigation, remove/restore existing listings) is on branch
`owner-manage-delete` pending the hidden-listings migration + function
redeploy below.

## What DW experiences

1. He saves one private link on his phone home screen:
   `https://tapebridgeclassics.com/owner.html#t=<secret>`
2. Tapping it opens the owner page — no username, no password, ever.
   The secret is read from the URL fragment, stored on that device, and
   stripped from the address bar.
3. Tabs at the top: **Vehicles / RVs / Stages**. The tab decides which
   public section the listing lands in (Vehicles → Classic Cars,
   Stages → Mobile Stages) and which counts go up.
4. Type vehicle + price (+ location, description/VIN), add real photos
   (preview shown), hit **Save & post**. The card appears on the public
   site styled exactly like the existing listings, with the same gallery.
5. Top of the page has **Post a listing** / **Manage listings** buttons.
   Grey placeholder text is labelled "Example: …" so it cannot be read
   as a listing under each tab.
6. **Manage listings — delete or remove** lists every listing grouped
   Vehicles / RVs / Stages: owner-posted listings get **Mark sold** /
   **Delete** (confirm first); the 13 existing hardcoded listings get
   **Remove from site** (confirm first) and, once removed, **Restore**.
   Removal is reversible — nothing is hard-deleted.

## Architecture

The public site is static GitHub Pages and cannot validate a secret or
accept uploads by itself, so writes go through a serverless backend:

- `owner.html` — private form (noindex; not linked anywhere public).
- Supabase Edge Function `classics-owner` — validates the owner token
  server-side against a SHA-256 hash in `classics_owner_tokens`
  (raw token never stored or committed; revoke/rotate by updating the
  table), rate-limits writes (30/hour/token), validates fields and photo
  type/size/magic bytes, uploads photos to the `classics-photos` Storage
  bucket, inserts the listing with the service-role key.
- `classics_listings` table — RLS on; anon may SELECT live rows only;
  no public insert/update/delete policies or grants.
- `classics_hidden_listings` table — IDs of existing hardcoded listings
  the owner removed; RLS on, anon SELECT only, writes only via the
  Edge Function after token + allowlist validation. Public page fetches
  hidden IDs, excludes those cards, and subtracts them from all counts.
  The 13 existing listings' IDs/titles/prices/categories live once in
  `classics-core.js` (`EXISTING_LISTINGS`) and are mirrored as an
  allowlist in the Edge Function.
- `classics-dynamic.js` — public page fetches live owner-posted listings
  with the public anon key and merges them ahead of the 13 hardcoded
  listings; hero chips, portal counts, lot count, and filters all update
  from one counts function. If the backend is down/unconfigured, the
  existing site renders unchanged (fail-open).
- `classics-core.js` — shared validation/card/count logic (unit-tested).
  Card markup mirrors existing cards exactly; user text is escaped and
  photo URLs are allow-listed (https / data:image in mock only).

Backend choice: DW directed Classics be kept separate from TapeBridge
(Dec 26, 2026), so this runs in its own Supabase project
`tape-bridge-classics` (`qbfdyctdysnuhmhkxopy`, East US, Free plan).
The TapeBridge recruiting backend is untouched. Vercel connector is not connected and Cloudflare is not set up,
so neither was used.

## Manage-update deploy checklist (branch `owner-manage-delete`)

1. In the separate Classics project (`qbfdyctdysnuhmhkxopy`) SQL editor,
   run `supabase/migrations/20261227000000_classics_hidden_listings.sql`
   (exact raw file copy-all; save snippet Ctrl+S / confirm Saved;
   verify first/middle/last before running).
2. Redeploy `classics-owner` from the exact raw
   `supabase/functions/classics-owner/index.ts`; Verify JWT OFF.
3. Merge `owner-manage-delete` → `main`, push, wait for GitHub Pages.
4. Verify: owner.html shows Post/Manage nav + grouped manage list;
   public site still 13 listings (8/1/4), no dummy; backend listings
   still 0; hidden read returns []; wrong token gets 401. Do not
   remove/delete any real listing as a test.

## Original go-live checklist (done Dec 26, 2026)

1. Supabase dashboard → SQL editor: run
   `supabase/migrations/20261226000000_classics_owner_listings.sql`.
   (Or `supabase db push` with the CLI logged in.)
2. Deploy the function:
   `supabase functions deploy classics-owner --no-verify-jwt`
   (needs Supabase CLI + access token, or paste the function in the
   dashboard Edge Functions editor). `SUPABASE_URL` /
   `SUPABASE_SERVICE_ROLE_KEY` are auto-injected.
3. Fill `classics-config.js` with the project URL + anon key +
   owner endpoint. (Anon key is public/read-only by design.)
4. Generate DW's token — only now, never before:
   `node scripts/make-owner-token.mjs` → run the printed SQL, send DW
   the printed private link, have him save it to his home screen.
5. Merge `owner-private-link` → `main` and push (GitHub Pages deploys).
   Delete `tests/e2e-harness.html` before merging.
6. Smoke test with one real listing DW chooses; verify counts/gallery;
   test Mark sold + Delete; confirm a wrong token gets 401.

## Rotation / revocation

- Revoke: `update public.classics_owner_tokens set revoked_at = now() where label = 'owner';`
- Rotate: generate a new token (step 4), insert its hash, revoke the old
  row, send DW the new link. Old link stops working immediately.

## Local mock test (no backend, nothing leaves the machine)

```
python3 -m http.server 8000
# owner form:  http://127.0.0.1:8000/owner.html?mock=1#t=mock-owner-token
# public page: http://127.0.0.1:8000/index.html?mock=1
node tests/core.test.mjs
```

Mock mode stores listings in localStorage only and exists solely for
testing; it cannot post to the live site.
