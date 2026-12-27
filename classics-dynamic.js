// Loads owner-posted listings and merges them into the public page.
// Fail-open: if the backend is not configured or unreachable, the existing
// hardcoded listings render exactly as before.
(function () {
  "use strict";
  var core = window.ClassicsCore;
  window.__dynListings = [];

  function isMock() {
    return /[?&]mock=1\b/.test(location.search) || localStorage.getItem("classics_mock") === "1";
  }

  function applyCounts() {
    var counts = core.countsWith(window.__dynListings);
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
      .filter(function (l) { return (!l.status || l.status === "live") && (filter === "All" || l.category === filter); })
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
    refresh();
  }

  function loadRemote() {
    var cfg = window.CLASSICS_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) { applyCounts(); return; }
    var url = cfg.supabaseUrl.replace(/\/$/, "") +
      "/rest/v1/classics_listings?select=id,category,title,price,location,detail,photos,status,created_at" +
      "&status=eq.live&order=created_at.desc";
    fetch(url, { headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + cfg.supabaseAnonKey } })
      .then(function (r) { if (!r.ok) throw new Error("listings " + r.status); return r.json(); })
      .then(function (rows) { window.__dynListings = Array.isArray(rows) ? rows : []; refresh(); })
      .catch(function () { window.__dynListings = []; applyCounts(); });
  }

  if (isMock()) loadMock(); else loadRemote();
})();
