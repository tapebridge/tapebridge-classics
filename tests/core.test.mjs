// Node tests for classics-core.js — run: node tests/core.test.mjs
import assert from "node:assert";
import { createRequire } from "node:module";
const core = createRequire(import.meta.url)("../classics-core.js");

let passed = 0;
function check(name, fn) { fn(); passed++; console.log("ok -", name); }

check("tab mapping Vehicles/RVs/Stages", () => {
  assert.equal(core.TAB_TO_CATEGORY["Vehicles"], "Classic Cars");
  assert.equal(core.TAB_TO_CATEGORY["RVs"], "RVs");
  assert.equal(core.TAB_TO_CATEGORY["Stages"], "Mobile Stages");
});

check("validateListing accepts a good vehicle, maps tab, parses price", () => {
  const v = core.validateListing({ category: "Vehicles", title: "1976 Ford F-100", price: "$8,500", location: "Houston, Texas", detail: "VIN F10YNC51230", photos: ["x"] });
  assert.equal(v.ok, true);
  assert.equal(v.value.category, "Classic Cars");
  assert.equal(v.value.price, 8500);
});

check("validateListing rejects missing title/price/photos and bad category", () => {
  assert.equal(core.validateListing({ category: "Boats", title: "", price: "", photos: [] }).ok, false);
  assert.equal(core.validateListing({ category: "RVs", title: "RV", price: -5, photos: ["x"] }).ok, false);
  assert.equal(core.validateListing({ category: "Stages", title: "SL100", price: 100, photos: [] }).ok, false);
});

check("cardHtml matches existing card structure", () => {
  const html = core.cardHtml({
    title: "1992 Ford Mustang GT", price: 8700, location: "", detail: "VIN 1FACP42EXNF111559",
    photos: ["https://example.supabase.co/a.jpg", "https://example.supabase.co/b.jpg",
             "https://example.supabase.co/c.jpg", "https://example.supabase.co/d.jpg"],
  });
  assert.ok(html.includes('<article class="slot" data-listing-id="" style="border-style:solid">'));
  assert.ok(html.includes('style="height:208px"'));
  assert.ok(html.includes('<span class="badge">4 photos · tap to view</span>'));
  assert.ok(html.includes("grid-template-columns:repeat(4,1fr);gap:6px;padding:8px 8px 0"));
  assert.ok(html.includes('<div class="cat">1992 Ford Mustang GT</div>'));
  assert.ok(html.includes('<div class="price">$8,700</div>'));
  assert.ok(html.includes("<p>VIN 1FACP42EXNF111559</p>"));
  assert.ok(html.includes("🚚 Delivery available — free within 50 miles"));
  assert.ok(html.includes('href="payment.html"'));
  assert.ok(html.includes("Payment options →"));
  assert.ok(html.includes("Make Offer"));
  assert.ok(html.includes(">Reserve</a>"));
  assert.ok(!html.includes("Reserve with $"));
  assert.ok(html.includes("buy.stripe.com"));
  assert.ok(html.includes("Full price must be paid before vehicle delivered and title transferred"));
  assert.ok(html.includes("holds the buyer's money in escrow until delivery"));
});

check("single-photo card uses Tap to view badge and no thumbnail strip", () => {
  const html = core.cardHtml({ title: "1976 Ford F-100", price: 8500, detail: "VIN F10YNC51230", photos: ["https://x.co/a.jpg"] });
  assert.ok(html.includes('<span class="badge">Tap to view</span>'));
  assert.ok(!html.includes("grid-template-columns"));
});

check("cardHtml escapes XSS in title/detail and drops unsafe photo URLs", () => {
  const html = core.cardHtml({
    title: '<script>alert(1)</script>', price: 100, detail: '"><img src=x onerror=alert(1)>',
    photos: ["javascript:alert(1)", "https://x.co/ok.jpg"],
  });
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(!html.includes("onerror=alert(1)>"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(html.includes("https://x.co/ok.jpg"));
});

check("countsWith adds dynamic live listings per category, ignores sold", () => {
  const c = core.countsWith([
    { category: "Classic Cars", status: "live" },
    { category: "Mobile Stages", status: "live" },
    { category: "RVs", status: "sold" },
  ]);
  assert.deepEqual(c, { "Classic Cars": 7, "RVs": 5, "Mobile Stages": 7, "Auction": 1, All: 20 });
});

check("formatPrice", () => {
  assert.equal(core.formatPrice(115000), "$115,000");
  assert.equal(core.formatPrice("nope"), "");
});

check("placeholders are labelled examples with per-tab prices", () => {
  assert.equal(core.TAB_PLACEHOLDERS["Vehicles"].title, "Example: 1976 Ford F-100");
  assert.equal(core.TAB_PLACEHOLDERS["Vehicles"].price, "Example: $8,500");
  assert.equal(core.TAB_PLACEHOLDERS["RVs"].price, "Example: $6,500");
  assert.equal(core.TAB_PLACEHOLDERS["Stages"].title, "Example: Stageline SL100");
  assert.equal(core.TAB_PLACEHOLDERS["Stages"].price, "Example: $50,000");
  for (const tab of ["Vehicles", "RVs", "Stages"]) {
    assert.ok(core.TAB_PLACEHOLDERS[tab].title.startsWith("Example: "));
    assert.ok(core.TAB_PLACEHOLDERS[tab].price.startsWith("Example: "));
  }
});

check("existing listings metadata is the 34 hardcoded listings", () => {
  assert.equal(core.EXISTING_LISTINGS.length, 34);
  assert.deepEqual(core.BASE_COUNTS, { "Classic Cars": 20, "RVs": 5, "Mobile Stages": 6, "Auction": 3 });
  const ids = core.EXISTING_LISTINGS.map((l) => l.id);
  assert.equal(new Set(ids).size, 34);
  for (const l of core.EXISTING_LISTINGS) {
    assert.ok(l.id.startsWith("existing-"), l.id);
    assert.ok(core.CATEGORIES.includes(l.category), l.id);
    assert.ok(l.title.length > 0 && l.price > 0 && l.image.startsWith("img/"), l.id);
  }
  assert.equal(core.existingById("existing-stageline-sl100").price, 50000);
  for (const id of ["existing-stageline-sl75","existing-stageline-sl260","existing-stageline-sl320","existing-stageline-sl225","existing-apex-3224"]) assert.ok(core.DEFAULT_SOLD_IDS.includes(id), id);
  assert.ok(!core.DEFAULT_SOLD_IDS.includes("existing-stageline-sl100"), "SL100 available again at $50,000");
  assert.equal(core.existingById("existing-2019-forest-river-grey-wolf-limited").category, "RVs");
});

check("hide allowlist accepts only existing listing IDs", () => {
  assert.equal(core.isExistingListingId("existing-1976-ford-f-100"), true);
  assert.equal(core.isExistingListingId("existing-stageline-sl320"), true);
  assert.equal(core.isExistingListingId("existing-not-a-listing"), false);
  assert.equal(core.isExistingListingId("1976-ford-f-100"), false);
  assert.equal(core.isExistingListingId(""), false);
  assert.equal(core.isExistingListingId(null), false);
});

check("countsWith subtracts hidden existing listings per category", () => {
  assert.deepEqual(core.countsWith([], []),
    { "Classic Cars": 6, "RVs": 5, "Mobile Stages": 6, "Auction": 1, All: 18 });
  assert.deepEqual(core.countsWith([], ["existing-1976-ford-f-100"]),
    { "Classic Cars": 6, "RVs": 5, "Mobile Stages": 6, "Auction": 1, All: 18 });
  assert.deepEqual(
    core.countsWith(
      [{ category: "RVs", status: "live" }],
      ["existing-2019-forest-river-grey-wolf-limited", "existing-stageline-sl75", "existing-stageline-sl75", "bogus-id"]),
    { "Classic Cars": 6, "RVs": 5, "Mobile Stages": 5, "Auction": 1, All: 17 });
  // Hiding everything floors at zero, never negative.
  const all = core.EXISTING_LISTINGS.map((l) => l.id);
  assert.deepEqual(core.countsWith([], all),
    { "Classic Cars": 0, "RVs": 0, "Mobile Stages": 0, "Auction": 0, All: 0 });
});


check("extractOwnerToken accepts query, fragment, and pasted full link", () => {
  const t = "fake-token_1234567890-abcdefghijklmnopqrstuv";
  assert.equal(core.extractOwnerToken("?t=" + t), t);
  assert.equal(core.extractOwnerToken("#t=" + t), t);
  assert.equal(core.extractOwnerToken("https://tapebridgeclassics.com/owner.html?t=" + t), t);
  assert.equal(core.extractOwnerToken("https://tapebridgeclassics.com/owner.html"), "");
});

console.log(`\n${passed} tests passed`);
