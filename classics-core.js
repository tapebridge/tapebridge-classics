// Shared pure logic for Tape Bridge Classics dynamic listings.
// Used by index.html (public cards), owner.html (validation), and node tests.
(function (root) {
  "use strict";

  // Owner-facing tab label -> public site category/filter name.
  var TAB_TO_CATEGORY = {
    "Vehicles": "Classic Cars",
    "RVs": "RVs",
    "Stages": "Mobile Stages",
    "Auction": "Auction"
  };
  var CATEGORIES = ["Classic Cars", "RVs", "Mobile Stages", "Auction"];
  var CATEGORY_TO_TAB = { "Classic Cars": "Vehicles", "RVs": "RVs", "Mobile Stages": "Stages", "Auction": "Auction" };

  // Example placeholders are labelled as examples so they cannot be read
  // as a listing already sitting under each tab (DW feedback, Dec 26 2026).
  var TAB_PLACEHOLDERS = {
    "Vehicles": { label: "Vehicle", title: "Example: 1976 Ford F-100", price: "Example: $8,500" },
    "RVs": { label: "RV", title: "Example: 2019 Forest River Grey Wolf", price: "Example: $6,500" },
    "Stages": { label: "Stage", title: "Example: Stageline SL100", price: "Example: $50,000" },
    "Auction": { label: "Auction vehicle", title: "Example: 2008 Toyota Tundra", price: "Example: $6,800" }
  };

  // The 16 hardcoded listings already on the public site (Dec 26, 2026).
  // Single source of truth for owner-page management, hide/restore
  // allowlisting, and public counts. IDs are stable — never rename them,
  // or a removed listing could not be restored.
  var EXISTING_LISTINGS = [
    { id: "existing-1953-ford-custom-sedan", title: "1953 Ford Custom Sedan", price: 7300, category: "Classic Cars", image: "img/ford53-1.jpg" },
    { id: "existing-apex-3224", title: "Apex 3224", price: 75000, category: "Mobile Stages", image: "img/apex3224-1.jpg" },
    { id: "existing-stageline-sl225", title: "Stageline SL225", price: 92800, category: "Mobile Stages", image: "img/sl225-1.jpg" },
    { id: "existing-2024-forest-river-solera-22nc", title: "2024 Forest River Solera 22NC", price: 14000, category: "RVs", image: "img/solera24-1.jpg" },
    { id: "existing-2018-rockwood-signature-ultra-lite-8311ws", title: "2018 Rockwood Signature Ultra Lite 8311WS", price: 4300, category: "RVs", image: "img/rockwood18-1.jpg" },
    { id: "existing-2018-flagstaff-v-lite-m-27vrl", title: "2018 Flagstaff by Forest River V-Lite M-27VRL", price: 6200, category: "RVs", image: "img/flagstaff18-1.jpg" },
    { id: "existing-2025-forest-river-rockwood-signature-8338db", title: "2025 Forest River Rockwood Signature 8338DB", price: 5500, category: "RVs", image: "img/rockwood25-1.jpg" },
    { id: "existing-2008-toyota-tundra-navasota", title: "2008 Toyota Tundra", price: 7500, category: "Auction", image: "img/tundra08navasota-1.jpg" },
    { id: "existing-2008-toyota-tundra-alpine", title: "2008 Toyota Tundra", price: 6800, category: "Auction", image: "img/tundra08alpine-1.jpg" },
    { id: "existing-2008-toyota-tundra", title: "2008 Toyota Tundra", price: 6400, category: "Auction", image: "img/tundra08-1.jpg" },
    { id: "existing-1964-ford-galaxie-country-sedan", title: "1964 Ford Galaxie Country Sedan", price: 11000, category: "Classic Cars", image: "img/galaxie64-1.jpg" },
    { id: "existing-1967-chevrolet-chevelle-ss", title: "1967 Chevrolet Chevelle SS", price: 31000, category: "Classic Cars", image: "img/chevelle67-1.jpg" },
    { id: "existing-1967-pontiac-firebird", title: "1967 Pontiac Firebird", price: 26500, category: "Classic Cars", image: "img/firebird67-1.jpg" },
    { id: "existing-1970-plymouth-road-runner", title: "1970 Plymouth Road Runner", price: 23500, category: "Classic Cars", image: "img/roadrunner70-1.jpg" },
    { id: "existing-1965-chevrolet-malibu-ss", title: "1965 Chevrolet Malibu SS", price: 6500, category: "Classic Cars", image: "img/malibu65-1.jpg" },
    { id: "existing-1983-ford-mustang-gt", title: "1983 Ford Mustang GT Foxbody", price: 8900, category: "Classic Cars", image: "img/mustang83-1.jpg" },
    { id: "existing-1978-pontiac-firebird", title: "1978 Pontiac Firebird", price: 16500, category: "Classic Cars", image: "img/firebird78-1.jpg" },
    { id: "existing-1991-chevrolet-camaro", title: "1991 Chevrolet Camaro RS", price: 8500, category: "Classic Cars", image: "img/camaro91-1.jpg" },
    { id: "existing-1966-chevrolet-impala-sport-coupe", title: "1966 Chevrolet Impala Sport Coupe", price: 9500, category: "Classic Cars", image: "img/impala66-1.jpg" },
    { id: "existing-1972-dodge-charger", title: "1972 Dodge Charger", price: 15000, category: "Classic Cars", image: "img/charger72-1.jpg" },
    { id: "existing-1965-ford-mustang-convertible", title: "1965 Ford Mustang Convertible", price: 27000, category: "Classic Cars", image: "img/mustang65-1.jpg" },
    { id: "existing-1976-ford-f-100", title: "1976 Ford F-100", price: 8500, category: "Classic Cars", image: "img/fordf100-76.jpg" },
    { id: "existing-1979-chevrolet-camaro", title: "1979 Chevrolet Camaro", price: 13000, category: "Classic Cars", image: "img/camaro79-3.jpg" },
    { id: "existing-1974-pontiac-lemans-gt", title: "1974 Pontiac LeMans GT", price: 9300, category: "Classic Cars", image: "img/lemans74-2.jpg" },
    { id: "existing-1992-ford-mustang-gt", title: "1992 Ford Mustang GT", price: 8700, category: "Classic Cars", image: "img/mustang92-1.jpg" },
    { id: "existing-1971-oldsmobile-442", title: "1971 Oldsmobile 442", price: 21800, category: "Classic Cars", image: "img/olds442-1.jpg" },
    { id: "existing-1971-chevrolet-chevelle-ss", title: "1971 Chevrolet Chevelle SS", price: 31000, category: "Classic Cars", image: "img/chevelle-1.jpg" },
    { id: "existing-1931-ford-model-a-pickup", title: "1931 Ford Model A Pickup", price: 7500, category: "Classic Cars", image: "img/modela-8.jpg" },
    { id: "existing-1947-willys-cj-2a", title: "1947 Willys CJ-2A", price: 9800, category: "Classic Cars", image: "img/willys-1.jpg" },
    { id: "existing-2019-forest-river-grey-wolf-limited", title: "2019 Forest River Grey Wolf Limited", price: 6500, category: "RVs", image: "img/greywolf-9.jpg" },
    { id: "existing-stageline-sl75", title: "Stageline SL75", price: 65000, category: "Mobile Stages", image: "img/sl75.jpg" },
    { id: "existing-stageline-sl100", title: "Stageline SL100", price: 50000, category: "Mobile Stages", image: "img/sl100-generic-005.jpg" },
    { id: "existing-stageline-sl260", title: "Stageline SL260", price: 160000, category: "Mobile Stages", image: "img/sl260.webp" },
    { id: "existing-stageline-sl320", title: "Stageline SL320", price: 290000, category: "Mobile Stages", image: "img/sl320.jpg" }
  ];
  var BASE_COUNTS = { "Classic Cars": 0, "RVs": 0, "Mobile Stages": 0, "Auction": 0 };
  EXISTING_LISTINGS.forEach(function (l) { BASE_COUNTS[l.category]++; });
  // DW Dec 27 2026: remove all classic cars except Model A (C10 is dynamic).
  // Restorable: listings/photos remain in source; remove IDs here to restore.
  var DEFAULT_HIDDEN_IDS = EXISTING_LISTINGS.filter(function (l) {
    return l.category === "Classic Cars" && l.id !== "existing-1931-ford-model-a-pickup" && l.id !== "existing-1970-plymouth-road-runner" && l.id !== "existing-1967-pontiac-firebird" && l.id !== "existing-1967-chevrolet-chevelle-ss" && l.id !== "existing-1964-ford-galaxie-country-sedan" && l.id !== "existing-1953-ford-custom-sedan";
  }).map(function (l) { return l.id; }).concat([
    // DW Dec 28 2026: remove both green Tundras (Mumford + Alpine) from
    // Auction; white Navasota Tundra stays. Restorable: remove IDs here.
    "existing-2008-toyota-tundra",
    "existing-2008-toyota-tundra-alpine"
  ]);
  // DW Dec 28 2026: white Navasota Tundra sold. Code-side default until
  // the classics-owner backend allowlist deploy catches up; backend sold
  // rows merge with this list in classics-dynamic.js.
  // DW Dec 29 2026: all stages sold except SL100, available at $50,000
  // (buyer decided not to purchase; SL100 made available again).
  var DEFAULT_SOLD_IDS = [
    "existing-2008-toyota-tundra-navasota",
    "existing-stageline-sl75",
    "existing-stageline-sl260",
    "existing-stageline-sl320",
    "existing-stageline-sl225",
    "existing-apex-3224"
  ];
  var HIDDEN_DYNAMIC_IDS = [
    "6dd6b9b1-9885-486e-9832-94b5b3c4894f",
    "ba45d3e6-3da7-405a-adb4-23e1c8e68fe1",
    "f05eee43-4e54-4ca8-a528-7eff42c38c06"
  ];

  var DEPOSIT_LINKS = {
    "existing-1965-chevrolet-malibu-ss": { url: "https://buy.stripe.com/3cIeVf7WK4defdcfBF3VC0q", amount: 500 },
    "existing-1983-ford-mustang-gt": { url: "https://buy.stripe.com/14AfZjcd01125CCcpt3VC0p", amount: 500 },
    "existing-1978-pontiac-firebird": { url: "https://buy.stripe.com/6oU7sN2Cq5hi0iiexB3VC0o", amount: 500 },
    "existing-1991-chevrolet-camaro": { url: "https://buy.stripe.com/4gM9AVel8256fdc7593VC0n", amount: 500 },
    "existing-1966-chevrolet-impala-sport-coupe": { url: "https://buy.stripe.com/6oU6oJ6SG7pq0ii6153VC0m", amount: 500 },
    "existing-1972-dodge-charger": { url: "https://buy.stripe.com/14A9AV1ymfVW9SS7593VC02", amount: 500 },
    "existing-1965-ford-mustang-convertible": { url: "https://buy.stripe.com/3cI5kF2Cq4de0iiahl3VC04", amount: 500 },
    "existing-1976-ford-f-100": { url: "https://buy.stripe.com/cNiaEZ1ymfVW5CCblp3VC06", amount: 500 },
    "existing-1979-chevrolet-camaro": { url: "https://buy.stripe.com/3cI9AV2Cq256d54ahl3VC05", amount: 500 },
    "existing-1974-pontiac-lemans-gt": { url: "https://buy.stripe.com/9B63cxel8cJK0ii1KP3VC03", amount: 500 },
    "existing-1992-ford-mustang-gt": { url: "https://buy.stripe.com/3cIfZj3GudNOc10dtx3VC09", amount: 500 },
    "existing-1971-oldsmobile-442": { url: "https://buy.stripe.com/14A4gB7WK7pq0ii7593VC07", amount: 500 },
    "existing-1971-chevrolet-chevelle-ss": { url: "https://buy.stripe.com/00wbJ3el85hi2qq9dh3VC08", amount: 500 },
    "existing-1931-ford-model-a-pickup": { url: "https://buy.stripe.com/9B67sN3Gu8tughg6153VC0a", amount: 500 },
    "existing-1947-willys-cj-2a": { url: "https://buy.stripe.com/8x26oJcd0dNOd54blp3VC0b", amount: 500 },
    "existing-2019-forest-river-grey-wolf-limited": { url: "https://buy.stripe.com/14AeVfb8W256d549dh3VC0c", amount: 500 },
    "existing-stageline-sl75": { url: "https://buy.stripe.com/bJecN76SG6lm1mm4X13VC0d", amount: 2500 },
    "existing-stageline-sl100": { url: "https://buy.stripe.com/3cIcN73Guh002qqblp3VC0e", amount: 2500 },
    "existing-stageline-sl260": { url: "https://buy.stripe.com/3cI14p6SGaBCc10ahl3VC0f", amount: 2500 },
    "existing-stageline-sl320": { url: "https://buy.stripe.com/00w8wRdh4bFGc10blp3VC0h", amount: 2500 },
    "ba45d3e6-3da7-405a-adb4-23e1c8e68fe1": { url: "https://buy.stripe.com/bJedRb0ui6lm4yycpt3VC0g", amount: 500 },
    "f05eee43-4e54-4ca8-a528-7eff42c38c06": { url: "https://buy.stripe.com/aFa8wR2Cq4dee98cpt3VC0i", amount: 500 },
    "a2a40c36-4ef4-48a1-ba77-5188d13da13e": { url: "https://buy.stripe.com/fZubJ33Guh00e980GL3VC0j", amount: 500 },
    "generic-vehicle-rv": { url: "https://buy.stripe.com/bJe7sNel87pqe98blp3VC0k", amount: 500 },
    "generic-stage": { url: "https://buy.stripe.com/eVq3cxel8h00e987593VC0l", amount: 2500 },
  };
  function depositFor(l) {
    if (!l || l.status === "sold") return null;
    return DEPOSIT_LINKS[l.id] || (l.category === "Mobile Stages" ? DEPOSIT_LINKS["generic-stage"] : DEPOSIT_LINKS["generic-vehicle-rv"]);
  }
  function depositButtonHtml(l) {
    var d = depositFor(l); if (!d) return '<p style="font-weight:700;color:var(--accent2)">SOLD — call (346) 939-3015 about similar units</p>';
    return '<p style="margin:14px 0 6px"><a href="' + d.url + '" target="_blank" rel="noopener" style="display:block;text-align:center;background:var(--accent);color:#fff;border-radius:999px;padding:13px 18px;font-weight:800;text-decoration:none">Reserve</a></p>' +
      '<p style="font-size:13px;line-height:1.45;color:var(--dim)">Deposit reserves this unit and is applied to the purchase price. Tape Bridge Classics holds the buyer\'s money in escrow until delivery; the seller/owner is paid the same day of delivery. Full price must be paid before vehicle delivered and title transferred. Balance by ACH, wire, or cash in person.</p>';
  }
  function offerButtonHtml(l) {
    if (!l || l.status === "sold") return "";
    return '<p style="margin:6px 0"><button type="button" data-offer-btn data-offer-title="' + escapeHtml(l.title||"") + '" data-offer-price="' + escapeHtml(formatPrice(l.price)) + '" style="display:block;width:100%;text-align:center;background:transparent;color:var(--accent2);border:2px solid var(--accent2);border-radius:999px;padding:11px 18px;font-weight:800;cursor:pointer;font-size:15px">Make Offer</button></p>';
  }
  function existingById(id) {
    for (var i = 0; i < EXISTING_LISTINGS.length; i++) {
      if (EXISTING_LISTINGS[i].id === id) return EXISTING_LISTINGS[i];
    }
    return null;
  }
  function isExistingListingId(id) { return !!existingById(id); }

  var MAX_PHOTOS = 10;
  var MAX_PHOTO_BYTES = 15 * 1024 * 1024; // before client-side resize
  var ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function formatPrice(n) {
    var v = Number(n);
    if (!isFinite(v) || v < 0) return "";
    return "$" + Math.round(v).toLocaleString("en-US");
  }

  // Only https URLs (Supabase Storage) or, in local mock mode, data:image URLs.
  function safePhotoUrl(u) {
    if (typeof u !== "string") return "";
    if (/^https:\/\//i.test(u)) return u;
    if (/^data:image\/(jpeg|png|webp);base64,/i.test(u)) return u;
    return "";
  }

  function validateListing(input) {
    var errors = [];
    var category = TAB_TO_CATEGORY[input.category] || input.category;
    if (CATEGORIES.indexOf(category) === -1) errors.push("Pick Vehicles, RVs, or Stages.");
    var title = String(input.title || "").trim();
    if (!title) errors.push("Vehicle/title is required.");
    if (title.length > 120) errors.push("Title is too long (120 characters max).");
    var price = Number(String(input.price == null ? "" : input.price).replace(/[$,]/g, ""));
    if (!isFinite(price) || price <= 0 || price > 10000000) errors.push("Enter a valid price.");
    var location = String(input.location || "").trim();
    if (location.length > 80) errors.push("Location is too long.");
    var detail = String(input.detail || "").trim();
    if (detail.length > 300) errors.push("Description/VIN is too long (300 characters max).");
    var photos = Array.isArray(input.photos) ? input.photos : [];
    if (photos.length < 1) errors.push("Add at least one real photo.");
    if (photos.length > MAX_PHOTOS) errors.push("Up to " + MAX_PHOTOS + " photos per listing.");
    return {
      ok: errors.length === 0,
      errors: errors,
      value: { category: category, title: title, price: Math.round(price), location: location, detail: detail, photos: photos }
    };
  }

  // Card markup intentionally mirrors the existing hardcoded cards exactly:
  // same classes/inline styles, 208px main photo, badge, thumbnail strip
  // (first 4 thumbs), title, red price, detail line, delivery line,
  // Payment options link. Gallery opens via data attributes (no inline
  // onclick with user text, so quotes/XSS cannot break out).
  var LISTING_DESCRIPTIONS = {
    "1972 chevrolet nova — 6.0 ls / tremec 5-speed restomod": "Complete restoration finished in deep glossy black, cowl hood, and chrome multi-spoke wheels. 6.0L LS with Tremec 5-speed, black leather interior, digital dash. Mechanically operational and verified with no problems.",
    "197o chevelle": "1970 Chevrolet Chevelle (not an SS) in Denton, Texas, powered by a 402 cubic-inch big block with a TH400 automatic and 3.73 gears. A distinct feature: it has a 1966 Chevelle rear end. Mechanically operational and verified with no problems.",
    "1926 t bucket": "Open-wheel 1926 T Bucket hot rod in Alpine, Texas. Light, loud, and built for cruising — tap the photo for a closer look, then use Payment options to make it yours. Mechanically operational and verified with no problems.",
    "1976 chevrolet c10": "Restored in 2019, this 1976 Chevrolet C10 pickup in Sealy, Texas shows just 87,000 original miles. The square-body Chevy everybody wants, with four photos in the gallery showing the truck from every side. Mechanically operational and verified with no problems."
  };
  var INSPECTED_WORDING = "Posted vehicles have been inspected by Tape Bridge Classics.";
  function cleanInspectionWording(s) {
    return String(s == null ? "" : s)
      .replace(/inspection\s+welcome\.?/gi, INSPECTED_WORDING)
      .replace(/\bSturtevan\s+WI\b/gi, "Sturtevant, Wisconsin")
      .replace(/\bSturtevan\b/gi, "Sturtevant");
  }
  // DW Dec 28 2026: price corrections for owner-posted listings (backend
  // has no edit action). Cutlass $26,000 -> $27,000; 'Cuda $11,000 -> $13,000.
  var PRICE_OVERRIDES = {
    "d974bf13-6d53-4884-8019-b3aa342b4152": 27000,
    "b691641c-f574-4a01-b6b3-9c0d0592a076": 13000
  };
  function displayPrice(l) { return (l && PRICE_OVERRIDES[l.id]) || (l && l.price); }
  function cardHtml(l) {
    if (l && PRICE_OVERRIDES[l.id]) l = Object.assign({}, l, { price: PRICE_OVERRIDES[l.id] });
    var photos = (l.photos || []).map(safePhotoUrl).filter(Boolean);
    if (!photos.length) return "";
    var displayTitle = String(l.title || "").trim().toLowerCase() === "197o chevelle" ? "1970 Chevrolet Chevelle" : l.title;
    var title = escapeHtml(displayTitle);
    var badge = photos.length > 1 ? photos.length + " photos · tap to view" : "Tap to view";
    var thumbs = "";
    if (photos.length > 1) {
      var shown = photos.slice(0, 4);
      thumbs = '<div style="display:grid;grid-template-columns:repeat(' + shown.length + ',1fr);gap:6px;padding:8px 8px 0">' +
        shown.map(function (p, i) {
          return '<img src="' + escapeHtml(p) + '" alt="' + title + ' photo ' + (i + 1) +
            '" style="width:100%;height:52px;object-fit:cover;border-radius:8px">';
        }).join("") + "</div>";
    }
    var detailLine = [l.location, cleanInspectionWording(l.detail)].filter(function (x) { return x && String(x).trim(); })
      .map(escapeHtml).join(" · ");
    return '<article class="slot" data-listing-id="' + escapeHtml(l.id || "") + '" style="border-style:solid">' +
      '<div class="ph" data-gallery="' + escapeHtml(JSON.stringify(photos)) + '" data-gallery-title="' + title +
      '" style="cursor:pointer"><img src="' + escapeHtml(photos[0]) + '" alt="' + title + '" style="height:208px">' +
      '<span class="badge">' + badge + "</span>" + (l.status === "sold" ? '<span class="soldbadge">SOLD</span>' : "") + "</div>" + thumbs +
      '<div class="bd"><div class="cat">' + title + '</div>' +
      '<div class="price">' + formatPrice(l.price) + "</div>" +
      (detailLine ? "<p>" + detailLine + "</p>" : "") +
      (LISTING_DESCRIPTIONS[String(l.title || "").trim().toLowerCase()] && !l.detail ? "<p>" + escapeHtml(LISTING_DESCRIPTIONS[String(l.title || "").trim().toLowerCase()]) + "</p>" : "") +
      (detailLine.indexOf(INSPECTED_WORDING) === -1 ? "<p>" + INSPECTED_WORDING + "</p>" : "") +
      '<div class="free">🚚 Delivery available — free within 50 miles</div>' +
      depositButtonHtml(l) + offerButtonHtml(l) +
      '<p><a href="payment.html" style="color:var(--accent2);font-weight:700">Payment options →</a></p>' +
      "</div></article>";
  }

  // Counts = existing hardcoded listings, minus any the owner removed
  // (hiddenIds), plus live owner-posted dynamic listings.
  // Owner token may arrive as ?t= or #t= (some in-app browsers strip the
  // fragment when a chat link is tapped), or pasted as a full private link.
  function extractOwnerToken(text) {
    var m = String(text || "").match(/[?#&]t=([A-Za-z0-9_-]{20,200})/);
    return m ? m[1] : "";
  }

  function countsWith(dynamicListings, hiddenIds) {
    var counts = { "Classic Cars": BASE_COUNTS["Classic Cars"], "RVs": BASE_COUNTS["RVs"], "Mobile Stages": BASE_COUNTS["Mobile Stages"], "Auction": BASE_COUNTS["Auction"] };
    var seen = {};
    DEFAULT_HIDDEN_IDS.concat(hiddenIds || []).forEach(function (id) {
      if (seen[id]) return;
      seen[id] = true;
      var existing = existingById(id);
      if (existing && counts[existing.category] > 0) counts[existing.category]--;
    });
    (dynamicListings || []).forEach(function (l) {
      if (HIDDEN_DYNAMIC_IDS.indexOf(l.id) !== -1) return;
      if (l.status && l.status !== "live") return;
      if (counts.hasOwnProperty(l.category)) counts[l.category]++;
    });
    counts.All = counts["Classic Cars"] + counts["RVs"] + counts["Mobile Stages"] + counts["Auction"];
    return counts;
  }

  var api = {
    TAB_TO_CATEGORY: TAB_TO_CATEGORY, CATEGORY_TO_TAB: CATEGORY_TO_TAB,
    TAB_PLACEHOLDERS: TAB_PLACEHOLDERS, CATEGORIES: CATEGORIES, BASE_COUNTS: BASE_COUNTS,
    EXISTING_LISTINGS: EXISTING_LISTINGS, DEFAULT_HIDDEN_IDS: DEFAULT_HIDDEN_IDS, DEFAULT_SOLD_IDS: DEFAULT_SOLD_IDS, HIDDEN_DYNAMIC_IDS: HIDDEN_DYNAMIC_IDS, existingById: existingById,
    isExistingListingId: isExistingListingId,
    MAX_PHOTOS: MAX_PHOTOS, MAX_PHOTO_BYTES: MAX_PHOTO_BYTES, ALLOWED_PHOTO_TYPES: ALLOWED_PHOTO_TYPES,
    escapeHtml: escapeHtml, formatPrice: formatPrice, safePhotoUrl: safePhotoUrl,
    validateListing: validateListing, cardHtml: cardHtml, depositFor: depositFor, depositButtonHtml: depositButtonHtml, offerButtonHtml: offerButtonHtml, DEPOSIT_LINKS: DEPOSIT_LINKS, countsWith: countsWith, extractOwnerToken: extractOwnerToken,
    INSPECTED_WORDING: INSPECTED_WORDING, cleanInspectionWording: cleanInspectionWording, PRICE_OVERRIDES: PRICE_OVERRIDES, displayPrice: displayPrice
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ClassicsCore = api;
})(typeof window !== "undefined" ? window : globalThis);
