// Shared pure logic for Tape Bridge Classics dynamic listings.
// Used by index.html (public cards), owner.html (validation), and node tests.
(function (root) {
  "use strict";

  // Owner-facing tab label -> public site category/filter name.
  var TAB_TO_CATEGORY = {
    "Vehicles": "Classic Cars",
    "RVs": "RVs",
    "Stages": "Mobile Stages"
  };
  var CATEGORIES = ["Classic Cars", "RVs", "Mobile Stages"];
  // Hardcoded listings already on the public site (Dec 26, 2026).
  var BASE_COUNTS = { "Classic Cars": 8, "RVs": 1, "Mobile Stages": 4 };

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
  // (first 4 thumbs), title, red price, detail line, free-delivery line,
  // Payment options link. Gallery opens via data attributes (no inline
  // onclick with user text, so quotes/XSS cannot break out).
  function cardHtml(l) {
    var photos = (l.photos || []).map(safePhotoUrl).filter(Boolean);
    if (!photos.length) return "";
    var title = escapeHtml(l.title);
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
    var detailLine = [l.location, l.detail].filter(function (x) { return x && String(x).trim(); })
      .map(escapeHtml).join(" · ");
    return '<article class="slot" style="border-style:solid">' +
      '<div class="ph" data-gallery="' + escapeHtml(JSON.stringify(photos)) + '" data-gallery-title="' + title +
      '" style="cursor:pointer"><img src="' + escapeHtml(photos[0]) + '" alt="' + title + '" style="height:208px">' +
      '<span class="badge">' + badge + "</span></div>" + thumbs +
      '<div class="bd"><div class="cat">' + title + '</div>' +
      '<div class="price">' + formatPrice(l.price) + "</div>" +
      (detailLine ? "<p>" + detailLine + "</p>" : "") +
      '<div class="free">🚚 Free delivery within 500 miles</div>' +
      '<p><a href="payment.html" style="color:var(--accent2);font-weight:700">Payment options →</a></p>' +
      "</div></article>";
  }

  function countsWith(dynamicListings) {
    var counts = { "Classic Cars": BASE_COUNTS["Classic Cars"], "RVs": BASE_COUNTS["RVs"], "Mobile Stages": BASE_COUNTS["Mobile Stages"] };
    (dynamicListings || []).forEach(function (l) {
      if (l.status && l.status !== "live") return;
      if (counts.hasOwnProperty(l.category)) counts[l.category]++;
    });
    counts.All = counts["Classic Cars"] + counts["RVs"] + counts["Mobile Stages"];
    return counts;
  }

  var api = {
    TAB_TO_CATEGORY: TAB_TO_CATEGORY, CATEGORIES: CATEGORIES, BASE_COUNTS: BASE_COUNTS,
    MAX_PHOTOS: MAX_PHOTOS, MAX_PHOTO_BYTES: MAX_PHOTO_BYTES, ALLOWED_PHOTO_TYPES: ALLOWED_PHOTO_TYPES,
    escapeHtml: escapeHtml, formatPrice: formatPrice, safePhotoUrl: safePhotoUrl,
    validateListing: validateListing, cardHtml: cardHtml, countsWith: countsWith
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ClassicsCore = api;
})(typeof window !== "undefined" ? window : globalThis);
