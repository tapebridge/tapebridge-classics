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
  assert.ok(html.includes('<article class="slot" style="border-style:solid">'));
  assert.ok(html.includes('style="height:208px"'));
  assert.ok(html.includes('<span class="badge">4 photos · tap to view</span>'));
  assert.ok(html.includes("grid-template-columns:repeat(4,1fr);gap:6px;padding:8px 8px 0"));
  assert.ok(html.includes('<div class="cat">1992 Ford Mustang GT</div>'));
  assert.ok(html.includes('<div class="price">$8,700</div>'));
  assert.ok(html.includes("<p>VIN 1FACP42EXNF111559</p>"));
  assert.ok(html.includes("🚚 Free delivery within 500 miles"));
  assert.ok(html.includes('href="payment.html"'));
  assert.ok(html.includes("Payment options →"));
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
  assert.deepEqual(c, { "Classic Cars": 9, "RVs": 1, "Mobile Stages": 5, All: 15 });
});

check("formatPrice", () => {
  assert.equal(core.formatPrice(115000), "$115,000");
  assert.equal(core.formatPrice("nope"), "");
});

console.log(`\n${passed} tests passed`);
