// classics-owner — Tape Bridge Classics private-owner-link backend.
//
// Deploy (go-live only): supabase functions deploy classics-owner --no-verify-jwt
// Secrets: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by
// Supabase automatically. The owner token itself is never stored anywhere —
// only its SHA-256 hash lives in public.classics_owner_tokens, so a token
// can be revoked/rotated by updating that table.
//
// Actions (POST JSON, header X-Owner-Token):
//   create | list | mark_sold | delete | hide_existing | restore_existing | mark_sold_existing | unmark_sold_existing

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "classics-photos";
const ALLOWED_ORIGINS = new Set([
  "https://tapebridgeclassics.com",
  "https://www.tapebridgeclassics.com",
  "https://tbmobilestages.com",
  "https://www.tbmobilestages.com",
  "https://muscleclassicstx.com",
  "https://www.muscleclassicstx.com",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);
const CATEGORIES = new Set(["Classic Cars", "RVs", "Mobile Stages", "Auction"]);
const TAB_TO_CATEGORY: Record<string, string> = {
  Vehicles: "Classic Cars",
  Cars: "Classic Cars",
  RVs: "RVs",
  Stages: "Mobile Stages",
  Auction: "Auction",
};
// Allowlist of the 22 hardcoded listings the owner may remove/restore.
// Must match EXISTING_LISTINGS in classics-core.js (IDs are stable).
const EXISTING_LISTINGS: Record<string, string> = {
  "existing-1953-ford-custom-sedan": "Classic Cars",
  "existing-apex-3224": "Mobile Stages",
  "existing-stageline-sl225": "Mobile Stages",
  "existing-2024-forest-river-solera-22nc": "RVs",
  "existing-2018-rockwood-signature-ultra-lite-8311ws": "RVs",
  "existing-2018-flagstaff-v-lite-m-27vrl": "RVs",
  "existing-2025-forest-river-rockwood-signature-8338db": "RVs",
  "existing-2008-toyota-tundra-navasota": "Auction",
  "existing-2008-toyota-tundra-alpine": "Auction",
  "existing-2008-toyota-tundra": "Auction",
  "existing-1964-ford-galaxie-country-sedan": "Classic Cars",
  "existing-1967-chevrolet-chevelle-ss": "Classic Cars",
  "existing-1967-pontiac-firebird": "Classic Cars",
  "existing-1970-plymouth-road-runner": "Classic Cars",
  "existing-1965-chevrolet-malibu-ss": "Classic Cars",
  "existing-1983-ford-mustang-gt": "Classic Cars",
  "existing-1978-pontiac-firebird": "Classic Cars",
  "existing-1991-chevrolet-camaro": "Classic Cars",
  "existing-1966-chevrolet-impala-sport-coupe": "Classic Cars",
  "existing-1972-dodge-charger": "Classic Cars",
  "existing-1965-ford-mustang-convertible": "Classic Cars",
  "existing-1976-ford-f-100": "Classic Cars",
  "existing-1979-chevrolet-camaro": "Classic Cars",
  "existing-1974-pontiac-lemans-gt": "Classic Cars",
  "existing-1992-ford-mustang-gt": "Classic Cars",
  "existing-1971-oldsmobile-442": "Classic Cars",
  "existing-1971-chevrolet-chevelle-ss": "Classic Cars",
  "existing-1931-ford-model-a-pickup": "Classic Cars",
  "existing-1947-willys-cj-2a": "Classic Cars",
  "existing-2019-forest-river-grey-wolf-limited": "RVs",
  "existing-stageline-sl75": "Mobile Stages",
  "existing-stageline-sl100": "Mobile Stages",
  "existing-stageline-sl260": "Mobile Stages",
  "existing-stageline-sl320": "Mobile Stages",
};
const MAX_PHOTOS = 10;
const MAX_PHOTO_BYTES = 6 * 1024 * 1024; // after client-side resize
const RATE_LIMIT = 300; // writes per token per hour (list is exempt)
const RATE_WINDOW_MS = 60 * 60 * 1000;

function corsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://tapebridgeclassics.com",
    "Access-Control-Allow-Headers": "content-type, x-owner-token",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(req) },
  });
}

async function sha256Hex(s: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function rest(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

// Returns the token row id, or null. Constant-shape: unknown and revoked
// tokens get the same 401.
async function authenticate(req: Request): Promise<string | null> {
  const token = req.headers.get("x-owner-token") ?? "";
  if (token.length < 20 || token.length > 200) return null;
  const hash = await sha256Hex(token);
  const r = await rest(
    `classics_owner_tokens?select=id&token_hash=eq.${hash}&revoked_at=is.null&limit=1`,
  );
  if (!r.ok) return null;
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length !== 1) return null;
  // Best-effort last-used stamp; never block the request on it.
  rest(`classics_owner_tokens?id=eq.${rows[0].id}`, {
    method: "PATCH",
    body: JSON.stringify({ last_used_at: new Date().toISOString() }),
  }).catch(() => {});
  return rows[0].id as string;
}

async function rateLimited(key: string): Promise<boolean> {
  const now = Date.now();
  const r = await rest(`classics_rate_limits?select=window_start,count&key=eq.${encodeURIComponent(key)}&limit=1`);
  const rows = r.ok ? await r.json() : [];
  if (Array.isArray(rows) && rows.length === 1) {
    const start = new Date(rows[0].window_start).getTime();
    if (now - start < RATE_WINDOW_MS) {
      if (rows[0].count >= RATE_LIMIT) return true;
      await rest(`classics_rate_limits?key=eq.${encodeURIComponent(key)}`, {
        method: "PATCH",
        body: JSON.stringify({ count: rows[0].count + 1 }),
      });
      return false;
    }
  }
  await rest("classics_rate_limits", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ key, window_start: new Date(now).toISOString(), count: 1 }),
  });
  return false;
}

// Sniff magic bytes; the client always re-encodes to JPEG, but never trust it.
function sniffImage(bytes: Uint8Array): string | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length > 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "image/webp";
  return null;
}

function decodeDataUrl(dataUrl: string): Uint8Array | null {
  const m = dataUrl.match(/^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  try {
    const bin = atob(m[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function uploadPhoto(bytes: Uint8Array, contentType: string): Promise<string> {
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": contentType,
      "x-upsert": "false",
    },
    body: bytes.slice().buffer,
  });
  if (!r.ok) throw new Error(`photo upload failed (${r.status})`);
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}

async function deletePhotoByUrl(url: string): Promise<void> {
  const marker = `/object/public/${BUCKET}/`;
  const i = url.indexOf(marker);
  if (i === -1) return;
  const path = url.slice(i + marker.length);
  await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "DELETE",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  }).catch(() => {});
}

function validateCreate(body: Record<string, unknown>) {
  const errors: string[] = [];
  const category = TAB_TO_CATEGORY[String(body.category ?? "")] ?? String(body.category ?? "");
  if (!CATEGORIES.has(category)) errors.push("Pick Vehicles, RVs, or Stages.");
  const title = String(body.title ?? "").trim();
  if (!title || title.length > 120) errors.push("Vehicle/title is required (120 characters max).");
  const price = Math.round(Number(String(body.price ?? "").replace(/[$,]/g, "")));
  if (!Number.isFinite(price) || price <= 0 || price > 10_000_000) errors.push("Enter a valid price.");
  const location = String(body.location ?? "").trim();
  if (location.length > 80) errors.push("Location is too long.");
  const detail = String(body.detail ?? "").trim();
  if (detail.length > 300) errors.push("Description/VIN is too long (300 characters max).");
  const photos = Array.isArray(body.photos) ? body.photos : [];
  if (photos.length < 1 || photos.length > MAX_PHOTOS) errors.push(`Add 1–${MAX_PHOTOS} real photos.`);
  return { errors, value: { category, title, price, location, detail, photos } };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, 405, { error: "Method not allowed" });

  const tokenId = await authenticate(req);
  if (!tokenId) return json(req, 401, { error: "This private link isn't valid anymore." });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(req, 400, { error: "Invalid JSON" });
  }
  const action = String(body.action ?? "");

  if (action === "list") {
    const [r, h, so] = await Promise.all([
      rest("classics_listings?select=id,category,title,price,location,detail,photos,status,created_at&order=created_at.desc&limit=200"),
      rest("classics_hidden_listings?select=listing_id&order=hidden_at.desc"),
      rest("classics_sold_listings?select=listing_id&order=sold_at.desc"),
    ]);
    if (!r.ok || !h.ok) return json(req, 502, { error: "Could not load listings" });
    const hiddenRows = await h.json();
    const hidden = Array.isArray(hiddenRows)
      ? hiddenRows.map((x: { listing_id: string }) => x.listing_id).filter((id: string) => id in EXISTING_LISTINGS)
      : [];
    const soldRows = so.ok ? await so.json() : [];
    const sold = Array.isArray(soldRows)
      ? soldRows.map((x: { listing_id: string }) => x.listing_id).filter((id: string) => id in EXISTING_LISTINGS)
      : [];
    return json(req, 200, { listings: await r.json(), hidden, sold });
  }

  if (await rateLimited(`token:${tokenId}`)) {
    return json(req, 429, { error: "Too many posts in the last hour. Try again later." });
  }

  if (action === "create") {
    const { errors, value } = validateCreate(body);
    if (errors.length) return json(req, 400, { error: errors.join("\n") });

    const urls: string[] = [];
    for (const p of value.photos) {
      const bytes = typeof p === "string" ? decodeDataUrl(p) : null;
      if (!bytes || bytes.length === 0 || bytes.length > MAX_PHOTO_BYTES) {
        return json(req, 400, { error: "A photo was invalid or too large." });
      }
      const type = sniffImage(bytes);
      if (!type) return json(req, 400, { error: "Photos must be JPG, PNG, or WebP." });
      urls.push(await uploadPhoto(bytes, type));
    }

    const r = await rest("classics_listings", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        category: value.category,
        title: value.title,
        price: value.price,
        location: value.location,
        detail: value.detail,
        photos: urls,
        status: "live",
      }),
    });
    if (!r.ok) {
      for (const u of urls) await deletePhotoByUrl(u);
      return json(req, 502, { error: "Could not save the listing. Try again." });
    }
    const rows = await r.json();
    return json(req, 201, { listing: rows[0] });
  }

  if (action === "mark_sold" || action === "delete") {
    const id = String(body.id ?? body.listing_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json(req, 400, { error: "Invalid listing id" });
    if (action === "mark_sold") {
      const r = await rest(`classics_listings?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "sold", updated_at: new Date().toISOString() }),
      });
      if (!r.ok) return json(req, 502, { error: "Could not mark sold" });
      return json(req, 200, { ok: true });
    }
    const get = await rest(`classics_listings?select=photos&id=eq.${id}&limit=1`);
    const rows = get.ok ? await get.json() : [];
    const r = await rest(`classics_listings?id=eq.${id}`, { method: "DELETE" });
    if (!r.ok) return json(req, 502, { error: "Could not delete" });
    if (Array.isArray(rows) && rows[0]?.photos) {
      for (const u of rows[0].photos) await deletePhotoByUrl(String(u));
    }
    return json(req, 200, { ok: true });
  }

  if (action === "mark_sold_existing" || action === "unmark_sold_existing") {
    const listingId = String(body.listing_id ?? body.id ?? "");
    const category = EXISTING_LISTINGS[listingId];
    if (!category) return json(req, 400, { error: "Unknown existing listing" });
    if (action === "mark_sold_existing") {
      const r = await rest("classics_sold_listings", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ listing_id: listingId, category, sold_at: new Date().toISOString() }),
      });
      if (!r.ok) return json(req, 502, { error: "Could not mark sold" });
      return json(req, 200, { ok: true });
    }
    const r = await rest(`classics_sold_listings?listing_id=eq.${encodeURIComponent(listingId)}`, { method: "DELETE" });
    if (!r.ok) return json(req, 502, { error: "Could not unmark sold" });
    return json(req, 200, { ok: true });
  }

  if (action === "hide_existing" || action === "restore_existing") {
    const listingId = String(body.listing_id ?? body.id ?? "");
    const category = EXISTING_LISTINGS[listingId];
    if (!category) return json(req, 400, { error: "Unknown existing listing" });
    if (action === "hide_existing") {
      const r = await rest("classics_hidden_listings", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ listing_id: listingId, category, hidden_at: new Date().toISOString() }),
      });
      if (!r.ok) return json(req, 502, { error: "Could not remove listing" });
      return json(req, 200, { ok: true });
    }
    const r = await rest(`classics_hidden_listings?listing_id=eq.${encodeURIComponent(listingId)}`, {
      method: "DELETE",
    });
    if (!r.ok) return json(req, 502, { error: "Could not restore listing" });
    return json(req, 200, { ok: true });
  }

  return json(req, 400, { error: "Unknown action" });
});
