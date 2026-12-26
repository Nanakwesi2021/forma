import assert from "node:assert/strict";
import test from "node:test";
import { BASE, client } from "./helpers.mjs";
const get = client();
const PAGES = ["/", "/shop-the-look", "/new", "/men", "/women", "/unisex", "/clothing", "/footwear", "/accessories", "/collections", "/collections/daylight", "/product/pace-low", "/search?q=denim", "/wishlist", "/bag", "/checkout", "/order-confirmed", "/login", "/register", "/track-order", "/about", "/contact", "/size-guide", "/shipping-returns", "/faq", "/privacy", "/terms"];
test("every page renders with one h1 and a title", async () => {
  const bad = [];
  await Promise.all(PAGES.map(async (p) => { const r = await get(p); const h1 = (r.data.match(/<h1/g) ?? []).length; const clientOnly = ["/search?q=denim", "/order-confirmed", "/checkout", "/wishlist", "/bag"].includes(p); if (r.status !== 200 || !/<title>.+<\/title>/.test(r.data) || (!clientOnly && h1 !== 1)) bad.push([p, r.status, h1]); }));
  assert.deepEqual(bad, []);
});
test("every internal link and image on every page resolves", async () => {
  const found = new Set();
  for (const html of await Promise.all(PAGES.map(async (p) => (await get(p)).data))) for (const m of html.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) found.add(m[1].replaceAll("&amp;", "&"));
  const list = [...found].filter((u) => !u.startsWith("/_next/image")), bad = [];
  for (let i = 0; i < list.length; i += 12) await Promise.all(list.slice(i, i + 12).map(async (u) => { const r = await get(u); if (r.status >= 400) bad.push([u, r.status]); }));
  assert.ok(list.length > 60); assert.deepEqual(bad, []);
});
test("private pages redirect, unknown pages are 404", async () => {
  for (const p of ["/account", "/account/orders", "/admin", "/admin/orders"]) { const r = await get(p); assert.ok(r.status === 307 || (r.status === 200 && /\/login/.test(r.data)), `${p} ${r.status}`); assert.doesNotMatch(String(r.data), /Mark as packed/); }
  for (const p of ["/nope", "/product/nope", "/collections/nope", "/media/nope.webp", "/media/..%2F..%2Fpackage.json"]) assert.equal((await get(p)).status, 404, p);
});
test("product structured data, metadata, sitemap and robots", async () => {
  const { data } = await get("/product/pace-low"), ld = JSON.parse(data.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]), p = ld["@graph"][0];
  assert.equal(p["@type"], "Product"); assert.equal(p.offers.priceCurrency, "GHS"); assert.equal(p.offers.price, "710.00");
  assert.match(data, /rel="canonical" href="[^"]+\/product\/pace-low"/); assert.match(data, /property="og:image"/);
  assert.match(String((await get("/sitemap.xml")).data), /product\/pace-low/); assert.match((await get("/robots.txt")).data, /Disallow: \/admin/);
});
test("images are served as AVIF or WebP when the browser accepts them", async () => {
  const url = "/_next/image?url=%2Fimages%2Fmodels%2Flook-1.webp&w=640&q=82";
  assert.equal((await get(url, { headers: { accept: "image/avif,image/webp" } })).headers.get("content-type"), "image/avif");
  assert.equal((await get(url, { headers: { accept: "image/webp" } })).headers.get("content-type"), "image/webp");
  assert.equal((await get("/")).headers.get("x-content-type-options"), "nosniff"); assert.ok(BASE);
});
