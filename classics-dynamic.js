// Loads owner-posted listings + removed-existing IDs and merges them
// into the public page.
// Fail-open: if the backend is not configured or unreachable, the existing
// hardcoded listings render exactly as before.
(function () {
  "use strict";
  var core = window.ClassicsCore;
  window.__dynListings = [];
  window.__hiddenExistingIds = core.DEFAULT_HIDDEN_IDS.slice();
  window.__soldExistingIds = core.DEFAULT_SOLD_IDS.slice();

  function isMock() {
    return /[?&]mock=1\b/.test(location.search) || localStorage.getItem("classics_mock") === "1";
  }

  function applyCounts() {
    var counts = core.countsWith(window.__dynListings, window.__hiddenExistingIds);
    document.querySelectorAll("[data-count-chip]").forEach(function (el) {
      var c = el.getAttribute("data-count-chip");
      el.textContent = c + " · " + counts[c] + " listed";
    });
    document.querySelectorAll("[data-count-portal]").forEach(function (el) {
      var c = el.getAttribute("data-count-portal");
      el.textContent = counts[c] + " listed";
    });
    return counts;
  }

  // Called from index.html render().
  window.__dynCards = function (filter) {
    return window.__dynListings
      .filter(function (l) { return core.HIDDEN_DYNAMIC_IDS.indexOf(l.id) === -1 && l.category === "Mobile Stages"; })
      .filter(function (l) { return (filter === "All" || l.category === filter); })
      .map(core.cardHtml).join("");
  };
  window.__dynLotCount = function (filter) {
    var counts = applyCounts();
    var n = filter === "All" ? counts.All : counts[filter];
    return n + (n === 1 ? " listing" : " listings");
  };

  // Gallery delegation for dynamic cards (same openGallery as existing cards).
  document.addEventListener("click", function (e) {
    var ph = e.target.closest ? e.target.closest("[data-gallery]") : null;
    if (!ph) return;
    try {
      window.openGallery(JSON.parse(ph.getAttribute("data-gallery")), ph.getAttribute("data-gallery-title") || "");
    } catch (err) { /* ignore malformed */ }
  });

  function refresh() { if (typeof window.render === "function") window.render(); else applyCounts(); }

  function loadMock() {
    try { window.__dynListings = JSON.parse(localStorage.getItem("classics_mock_listings") || "[]"); }
    catch (e) { window.__dynListings = []; }
    try { window.__hiddenExistingIds = core.DEFAULT_HIDDEN_IDS.concat(JSON.parse(localStorage.getItem("classics_mock_hidden") || "[]")); }
    catch (e) { window.__hiddenExistingIds = core.DEFAULT_HIDDEN_IDS.slice();
  window.__soldExistingIds = core.DEFAULT_SOLD_IDS.slice(); }
    refresh();
  }

  function loadRemote() {
    var cfg = window.CLASSICS_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) { applyCounts(); return; }
    var base = cfg.supabaseUrl.replace(/\/$/, "");
    var headers = { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + cfg.supabaseAnonKey };
    function getJson(path) {
      return fetch(base + path, { headers: headers }).then(function (r) {
        if (!r.ok) throw new Error(path + " " + r.status);
        return r.json();
      });
    }
    // Fail-open per source: if either read fails (e.g. hidden table not
    // migrated yet), the other still applies and existing cards render.
    Promise.allSettled([
      getJson("/rest/v1/classics_listings?select=id,category,title,price,location,detail,photos,status,created_at&order=created_at.desc"),
      getJson("/rest/v1/classics_hidden_listings?select=listing_id"),
      getJson("/rest/v1/classics_sold_listings?select=listing_id")
    ]).then(function (results) {
      var listings = results[0], hidden = results[1], sold = results[2];
      window.__dynListings = listings.status === "fulfilled" && Array.isArray(listings.value) ? listings.value : [];
      window.__hiddenExistingIds = hidden.status === "fulfilled" && Array.isArray(hidden.value)
        ? core.DEFAULT_HIDDEN_IDS.concat(hidden.value.map(function (r) { return r.listing_id; }).filter(function (id) { return core.isExistingListingId(id); }))
        : core.DEFAULT_HIDDEN_IDS.slice();
      window.__soldExistingIds = core.DEFAULT_SOLD_IDS.concat(sold && sold.status === "fulfilled" && Array.isArray(sold.value)
        ? sold.value.map(function (r) { return r.listing_id; }).filter(function (id) { return core.isExistingListingId(id); })
        : []);
      refresh();
    }).catch(function () { window.__dynListings = []; window.__hiddenExistingIds = core.DEFAULT_HIDDEN_IDS.slice();
  window.__soldExistingIds = core.DEFAULT_SOLD_IDS.slice(); applyCounts(); });
  }

  if (isMock()) loadMock(); else loadRemote();
})();
