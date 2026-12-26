import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import { test } from "vitest";
import { keyframe, mod, nearestTarget, snapTarget, wrapDistance } from "../../src/lib/orbit.ts";
import { discountProblem, stockState, subtotalOf, totalsFor } from "../../src/lib/pricing.ts";
import { colourFamily, filterProducts, searchProducts } from "../../src/lib/search.ts";
import { suggest } from "../../src/lib/sizes.ts";
import { money } from "../../src/lib/money.ts";
import { niceMax, report, type Sale } from "../../src/lib/analytics.ts";
import { parseCsv, toCsv } from "../../src/lib/csv.ts";
import { REGIONS } from "../../src/lib/regions.ts";
import { zoneForRegion } from "../../src/lib/pricing.ts";
import { safeNext } from "../../src/lib/next.ts";
import type { Collection, Discount, FashionModel, InventoryRow, Look, Product, ShippingZone } from "../../src/lib/types.ts";

const seed = <T>(n: string): T[] => JSON.parse(readFileSync(new URL(`../../data/seed/${n}.json`, import.meta.url), "utf8"));
const products = seed<Product>("products"), stock = new Map(seed<InventoryRow>("inventory").map((r) => [r.id, r.stock]));
const shop = products.map((p) => ({ ...p, stock: stock.get(p.id)! }));
const zone = (z: Partial<ShippingZone> = {}): ShippingZone => ({ id: "z", name: "z", description: "", fee: 3000, freeOver: 150000, eta: "", international: false, status: "active", ...z });
const code = (d: Partial<Discount> = {}): Discount => ({ id: "X", kind: "percent", value: 10, minSubtotal: 0, expires: "", status: "active", ...d });

test("carousel loop takes the short way round and never exceeds half a loop", () => {
  assert.equal(mod(-1, 6), 5);
  assert.equal(wrapDistance(5, 0, 6), -1);
  assert.equal(nearestTarget(0, 5, 6), 6);
  assert.equal(nearestTarget(5, 12, 6), 11);
  for (const n of [3, 5, 6, 7]) for (let pos = -9; pos < 9; pos += 0.37) for (let i = 0; i < n; i++) { const d = wrapDistance(i, pos, n); assert.ok(d >= -n / 2 && d < n / 2); }
});
test("drag snapping follows velocity but is capped", () => {
  assert.equal(snapTarget(1.2, 0), 1); assert.equal(snapTarget(1.4, 2), 2); assert.equal(snapTarget(0, 500), 1); assert.equal(snapTarget(0, -500), -1);
});
test("keyframes hit their points, stay in range and are continuous", () => {
  const v = [1, 0.84, 0.71, 0.62];
  v.forEach((x, i) => assert.ok(Math.abs(keyframe(v, i) - x) < 1e-9));
  let last = keyframe(v, 0);
  for (let t = 0; t <= 3; t += 0.01) { const y = keyframe(v, t); assert.ok(y <= 1 + 1e-9 && y >= 0.62 - 1e-9); assert.ok(Math.abs(y - last) < 0.01); last = y; }
});
test("totals: percent, fixed, free delivery and caps", () => {
  assert.equal(subtotalOf([{ qty: 2, price: 45000 }, { qty: 1, price: 19000 }]), 109000);
  assert.deepEqual(totalsFor(100000, null, zone()), { subtotal: 100000, discount: 0, shipping: 3000, total: 103000 });
  assert.deepEqual(totalsFor(100000, code(), zone()), { subtotal: 100000, discount: 10000, shipping: 3000, total: 93000 });
  assert.equal(totalsFor(160000, null, zone()).shipping, 0);
  assert.equal(totalsFor(160000, code(), zone()).shipping, 3000, "free delivery is judged after the discount");
  assert.deepEqual(totalsFor(4000, code({ kind: "fixed", value: 5000 }), null), { subtotal: 4000, discount: 4000, shipping: 0, total: 0 });
});
test("discount rules", () => {
  assert.equal(discountProblem(code(), 1), null);
  for (const [d, sub] of [[undefined, 1], [code({ status: "draft" }), 1], [code({ expires: "2020-01-01" }), 1], [code({ minSubtotal: 5000 }), 4999]] as const) assert.ok(discountProblem(d, sub));
  assert.deepEqual([0, 1, 3, 4].map(stockState), ["out", "low", "low", "in"]);
});
test("search finds by name, colour and alias, and not mid-word", () => {
  const ids = (q: string) => searchProducts(shop, q).map((p) => p.id);
  assert.equal(ids("bomber")[0], "cropped-bomber");
  assert.ok(ids("kicks").includes("court-low"));
  assert.ok(ids("burgundy suede").includes("pace-low"));
  assert.ok(ids("T-shirt").includes("box-tee"));
  assert.deepEqual(ids("ank"), []); assert.deepEqual(ids("  "), []);
});
test("filters combine and sort", () => {
  const base = { category: [], colour: [], size: [], min: null, max: null, sort: "featured", inStock: false };
  assert.equal(filterProducts(shop, base).length, 19);
  assert.ok(filterProducts(shop, { ...base, category: ["jeans"] }).every((p) => p.category === "jeans"));
  const cheap = filterProducts(shop, { ...base, max: 30000, sort: "price-asc" });
  assert.deepEqual(cheap.map((p) => p.price), [...cheap.map((p) => p.price)].sort((a, b) => a - b)); assert.ok(cheap.every((p) => p.price <= 30000));
  assert.ok(filterProducts(shop, { ...base, colour: ["Black"] }).some((p) => p.id === "box-tee"));
  assert.equal(filterProducts(shop, { ...base, size: ["44"] }).every((p) => p.department === "footwear"), true);
  assert.deepEqual(["#141414", "#38383a", "#3a241e", "#f4f4f2", "#5c1a2c", "#46552f", "#2c4a86", "#c8b89d"].map(colourFamily), ["Black", "Black", "Brown", "White", "Red", "Green", "Blue", "Beige"]);
});
test("size suggestions", () => {
  assert.equal(suggest("apparel", 97), "M"); assert.equal(suggest("waist", 76), "30"); assert.equal(suggest("eu", 26), "41"); assert.equal(suggest("eu", 26.1), "42"); assert.equal(suggest("apparel", 200), null); assert.equal(suggest("waist", 0), null);
});
test("money and sign-in destinations", () => {
  assert.equal(money(125000), "GH₵1,250"); assert.equal(money(125050), "GH₵1,250.50"); assert.equal(money(100, "USD"), "GH₵1", "disabled currencies fall back to cedis");
  assert.equal(safeNext("/checkout"), "/checkout");
  for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", undefined, "javascript:alert(1)"]) assert.equal(safeNext(bad), "/account");
});
test("seed data is complete and every referenced image exists", () => {
  const ids = new Set(products.map((p) => p.id)), models = seed<FashionModel>("models"), looks = seed<Look>("looks");
  const file = (s: string) => assert.ok(existsSync(new URL(`../../public${s}`, import.meta.url)), s);
  for (const p of products) {
    p.colours.forEach((c) => { file(c.image); p.sizes.forEach((s) => assert.ok(Number.isInteger(stock.get(p.id)?.[`${c.id}|${s}`]), `${p.id} ${c.id} ${s}`)); });
    p.gallery.forEach((g) => file(g.src)); p.pairsWith.forEach((x) => assert.ok(ids.has(x) && x !== p.id));
  }
  models.forEach((m) => [m.image, m.near, m.far].forEach(file));
  assert.ok(looks.length >= 6);
  looks.forEach((l) => { assert.ok(models.some((m) => m.id === l.modelId)); assert.ok(l.hotspots.length >= 3); l.hotspots.forEach((h) => assert.ok(ids.has(h.productId) && h.x > 0 && h.x < 100 && h.y > 0 && h.y < 100)); });
  seed<Collection>("collections").forEach((c) => c.lookIds.forEach((x) => assert.ok(looks.some((l) => l.id === x))));
});
test("every region has exactly one live delivery zone", () => {
  const zones = seed<ShippingZone>("shipping");
  for (const r of REGIONS) { assert.ok(zoneForRegion(r, zones), r); assert.equal(zones.filter((z) => z.status === "active" && z.regions?.includes(r)).length, 1, r); }
  assert.equal(zoneForRegion("Greater Accra", zones)?.id, "accra"); assert.equal(zoneForRegion("Atlantis", zones), null);
});
test("spreadsheets survive a round trip and cannot carry formulas", () => {
  const rows = [["a", 'say "hi"', "x, y", "two\nlines"], ["1", "", "é", "z"]];
  assert.deepEqual(parseCsv("\uFEFF" + toCsv(rows)), rows);
  assert.equal(toCsv([["=1+1", "@x", "-5", "+233 24"]]), "'=1+1,'@x,-5,'+233 24");
});
test("analytics: periods, exclusions and shares", () => {
  const now = Date.parse("2026-12-26T15:00:00Z"), sale = (d: string, total: number, x: Partial<Sale> = {}): Sale => ({ id: d + total, createdAt: `${d}T10:00:00Z`, status: "placed", paymentStatus: "sandbox", total, discount: 0, discountCode: null, zone: "Accra", paymentMethod: "Card", email: "a@b.co", lines: [{ productId: "p", name: "P", qty: 2, price: total / 2 }], ...x });
  const r = report([sale("2026-12-26", 1000), sale("2026-12-20", 500), sale("2026-12-19", 300), sale("2026-12-25", 900, { status: "cancelled" }), sale("2026-12-24", 900, { paymentStatus: "refunded" })], 7, now, [{ id: "p", department: "clothing" }]);
  assert.equal(r.sales, 1500); assert.equal(r.orders, 2); assert.equal(r.average, 750); assert.equal(r.lost, 2); assert.equal(r.before.sales, 300); assert.equal(r.daily.length, 7); assert.equal(r.daily.at(-1)!.total, 1000); assert.deepEqual(r.departments, [["clothing", 1500]]); assert.deepEqual(r.products, [["P", 4]]);
  assert.deepEqual([0, 7, 70000, 210000, 1000].map(niceMax), [1, 10, 100000, 250000, 1000]);
});
