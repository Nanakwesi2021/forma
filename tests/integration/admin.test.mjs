import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { address, admin, client, order } from "./helpers.mjs";
const RUN = Date.now().toString(36).toUpperCase(); // keeps names unique, so the suite can run again on the same data
const SECTIONS = ["products", "inventory", "categories", "collections", "media", "lookbook", "models", "analytics", "../admin", "orders", "returns", "customers", "messages", "discounts", "shipping", "payments", "banners", "content"];
const file = (path, name) => new File([readFileSync(new URL(`../../${path}`, import.meta.url))], name);

test("all admin sections open for an admin", async () => { const a = await admin(); for (const s of SECTIONS) { const r = await a(s === "../admin" ? "/admin" : `/admin/${s}`); assert.equal(r.status, 200, s); assert.match(r.data, /<h1/, s); } });
test("upload a model, pin a product, save the look, and see it in the shop", async () => {
  const a = await admin(), form = new FormData(); form.set("kind", "model"); form.set("file", file("public/images/models/look-3.webp", "m.webp"));
  const up = await a("/api/admin/upload", { form }); assert.equal(up.status, 200, JSON.stringify(up.data)); assert.equal(up.data.cutout, true);
  assert.equal((await a(up.data.src)).headers.get("content-type"), "image/webp");
  const m = await a("/api/admin/models", { method: "PUT", body: { isCreate: true, name: `Test Model ${RUN}`, gender: "men", image: up.data.src, near: up.data.near, far: up.data.far, alt: "Test", cutout: true } }); assert.equal(m.status, 200);
  const look = { isCreate: true, name: "API Test Look", modelId: m.data.id, order: 90, status: "active", hotspots: [{ id: "h1", productId: "box-tee", x: 53.04, y: 36, match: "exact" }] };
  const s = await a("/api/admin/looks", { method: "PUT", body: look }); assert.equal(s.status, 200, JSON.stringify(s.data)); assert.equal(s.data.hotspots[0].x, 53);
  assert.match((await client()("/shop-the-look")).data, /API Test Look/);
  assert.equal((await a("/api/admin/models", { method: "DELETE", body: { id: m.data.id } })).status, 409);
  assert.equal((await a("/api/admin/looks", { method: "DELETE", body: { id: s.data.id } })).status, 200); assert.equal((await a("/api/admin/models", { method: "DELETE", body: { id: m.data.id } })).status, 200);
  assert.doesNotMatch((await client()("/shop-the-look")).data, /API Test Look/);
});
test("a price change reaches the shop, and stock rows follow new colours", async () => {
  const a = await admin(), p = (await a("/api/admin/products")).data.find((x) => x.id === "lug-loafer"), before = p.price;
  assert.equal((await a("/api/admin/products", { method: "PUT", body: { ...p, price: 91234, colours: [...p.colours, { id: "", name: "Oxblood Test", hex: "#551122", image: p.colours[0].image }] } })).status, 200);
  assert.match((await client()("/product/lug-loafer")).data, /912\.34/);
  assert.equal((await a("/api/admin/inventory")).data.find((r) => r.id === "lug-loafer").stock["oxblood-test|42"], 0);
  assert.equal((await a("/api/admin/products", { method: "PUT", body: { ...p, price: before } })).status, 200);
});
test("bad admin input is refused", async () => {
  const a = await admin(), p = (await a("/api/admin/products")).data[0], put = (t, body) => a(`/api/admin/${t}`, { method: "PUT", body });
  assert.equal((await put("products", { ...p, price: -5 })).status, 422);
  assert.equal((await put("products", { ...p, colours: [{ name: "x", hex: "#000000", image: "https://evil.example/x.png" }] })).status, 422);
  assert.equal((await put("discounts", { id: "BIG", kind: "percent", value: 150, minSubtotal: 0, status: "active" })).status, 422);
  assert.equal((await put("payments", { id: "card", name: "Card", provider: "paystack-live", status: "active" })).status, 422);
  assert.equal((await put("banners", { text: "x", href: "javascript:alert(1)", status: "active" })).status, 422);
  assert.equal((await put("users", { id: "x" })).status, 404); assert.equal((await put("activity", { id: "x" })).status, 405); assert.equal((await a("/api/admin/secrets")).status, 404);
  assert.equal((await a("/api/admin/products", { method: "DELETE", body: { id: "box-tee" } })).status, 409);
  const form = new FormData(); form.set("kind", "image"); form.set("file", new File(["not an image"], "x.png")); assert.equal((await a("/api/admin/upload", { form })).status, 422);
  assert.ok((await a("/api/admin/users")).data.every((u) => !("passwordHash" in u)));
});
test("an opaque photograph is accepted and blended, and a wide one is refused", async () => {
  const a = await admin(), up = (path) => { const form = new FormData(); form.set("kind", "model"); form.set("file", file(path, "x.jpg")); return a("/api/admin/upload", { form }); };
  const r = await up("reference/prototype/images/m2.jpg"); assert.equal(r.status, 200); assert.equal(r.data.cutout, false);
  assert.equal((await up("reference/prototype/images/halo.jpg")).status, 422);
});
test("a product video can be uploaded, attached and streamed", async () => {
  const a = await admin(), bytes = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(500, 1)]), form = new FormData(); form.set("kind", "video"); form.set("file", new File([bytes], "clip.mp4"));
  const up = await a("/api/admin/upload", { form }); assert.equal(up.status, 200);
  const part = await a(up.data.src, { headers: { range: "bytes=0-9" } }); assert.equal(part.status, 206); assert.equal(part.data.length, 10);
  const p = (await a("/api/admin/products")).data.find((x) => x.id === "drape-trouser");
  assert.equal((await a("/api/admin/products", { method: "PUT", body: { ...p, videos: [{ src: up.data.src, title: "Clip" }] } })).status, 200);
  assert.ok((await client()("/product/drape-trouser")).data.includes(up.data.src));
  await a("/api/admin/products", { method: "PUT", body: p });
});

const put = (a, t, body) => a(`/api/admin/${t}`, { method: "PUT", body }), post = (a, t, body) => a(`/api/admin/${t}`, { body }), del = (a, t, id) => a(`/api/admin/${t}`, { method: "DELETE", body: { id } });
const rowsOf = async (a, t) => (await a(`/api/admin/${t}`)).data;
/** Refills one size, so earlier runs cannot leave it sold out. */
const top = async (a, id, key, to = 20) => { const from = (await rowsOf(a, "inventory")).find((r) => r.id === id).stock[key]; if (from !== to) assert.equal((await put(a, "inventory", { changes: [{ id, key, from, to }] })).status, 200); };
const line = (productId, colourId, size, qty = 1) => ({ productId, colourId, size, qty });

test("a stock edit never overwrites a sale made meanwhile", async () => {
  const a = await admin(), key = "white|M", now = (await rowsOf(a, "inventory")).find((r) => r.id === "rib-tank").stock[key], set = (from, to) => put(a, "inventory", { changes: [{ id: "rib-tank", key, from, to }] });
  assert.equal((await set(now, 9)).status, 200);
  assert.equal((await client()("/api/orders", { body: order([line("rib-tank", "white", "M")]) })).status, 200);
  const r = await set(9, 20); assert.equal(r.status, 409); assert.match(r.data.error, /is now 8/);
  assert.equal((await put(a, "inventory", { changes: [{ id: "rib-tank", key: "white|XXXL", from: 0, to: 5 }] })).status, 404);
  assert.equal((await put(a, "inventory", { changes: [] })).status, 422);
});
test("shipping: the region sets the fee, new zones work, and overlaps are refused", async () => {
  const a = await admin(), zones = await rowsOf(a, "shipping"), ghana = zones.find((z) => z.id === "ghana"), c = client(), far = { ...address, region: "Ashanti" };
  await top(a, "fade-jeans", "washed-black|30");
  const cheat = await c("/api/orders", { body: order([line("fade-jeans", "washed-black", "30")], { zoneId: "accra", address: far }) });
  assert.equal(cheat.status, 200, JSON.stringify(cheat.data)); assert.equal(cheat.data.shipping, 6000, "a cheaper zone sent by the browser is ignored");
  assert.equal((await put(a, "shipping", { name: "Kumasi", fee: 4500, freeOver: null, eta: "2 days", regions: ["Ashanti"], status: "active", isCreate: true })).status, 422);
  assert.equal((await put(a, "shipping", { ...ghana, regions: ghana.regions.filter((r) => r !== "Ashanti") })).status, 200);
  assert.equal((await c("/api/orders", { body: order([line("fade-jeans", "washed-black", "30")], { address: far }) })).status, 422);
  assert.equal((await put(a, "shipping", { name: "Kumasi", fee: 4500, freeOver: null, eta: "2 days", regions: ["Ashanti"], status: "active", isCreate: true })).status, 200);
  assert.equal((await c("/api/quote", { body: { lines: [line("fade-jeans", "washed-black", "30")], region: "Ashanti" } })).data.totals.shipping, 4500);
  assert.equal((await post(a, "shipping", { action: "status", ids: ["worldwide"], status: "active" })).status, 422);
  assert.equal((await del(a, "shipping", "kumasi")).status, 200); assert.equal((await put(a, "shipping", ghana)).status, 200);
});
test("payments: pay on delivery is collected by staff, and one method must stay live", async () => {
  const a = await admin(), c = client();
  assert.equal((await post(a, "payments", { action: "status", ids: ["cod"], status: "active" })).status, 200);
  await top(a, "studio-crew", "moss|S");
  const o = await c("/api/orders", { body: order([line("studio-crew", "moss", "S")], { paymentId: "cod" }) }); assert.equal(o.data.paymentStatus, "due", JSON.stringify(o.data));
  assert.equal((await put(a, "orders", { id: o.data.id, paid: true, notes: "Paid in cash", tracking: "ACC-1" })).data.paymentStatus, "paid");
  const seen = (await c("/api/track", { body: { id: o.data.id, email: "ama@example.test" } })).data; assert.equal(seen.tracking, "ACC-1"); assert.equal(seen.notes, undefined, "staff notes stay private");
  assert.equal((await put(a, "orders", { id: o.data.id, paid: true })).status, 409);
  assert.equal((await post(a, "payments", { action: "status", ids: ["momo", "card", "cod"], status: "draft" })).status, 422);
  assert.equal((await post(a, "payments", { action: "status", ids: ["cod"], status: "draft" })).status, 200);
  assert.equal((await a(`/admin/slip/${o.data.id}`)).status, 200);
});
test("a discount limit holds under simultaneous orders, and cancelling frees a use", async () => {
  const a = await admin(), CODE = `ONCE${RUN}`; assert.equal((await put(a, "discounts", { id: `once ${RUN}`, kind: "fixed", value: 1000, minSubtotal: 0, maxUses: 2, expires: "", status: "active", isCreate: true })).data.id, CODE); await top(a, "drape-trouser", "coffee|32"); // enough stock for every attempt
  const r = await Promise.all(Array.from({ length: 6 }, () => client()("/api/orders", { body: order([line("drape-trouser", "coffee", "32")], { code: CODE }) })));
  assert.equal(r.filter((x) => x.status === 200).length, 2, JSON.stringify(r.map((x) => x.data.error)));
  const q = () => client()("/api/quote", { body: { lines: [line("drape-trouser", "coffee", "32")], code: CODE } });
  assert.match((await q()).data.problem, /fully used/);
  await put(a, "orders", { id: r.find((x) => x.status === 200).data.id, status: "cancelled" }); assert.equal((await q()).data.problem, null);
  assert.equal((await del(a, "discounts", CODE)).status, 200);
});
test("reordering and bulk status reach the shop, and a stale list is refused", async () => {
  const a = await admin(), before = (await rowsOf(a, "products")).map((p) => p.id), turned = [...before].reverse();
  assert.equal((await post(a, "products", { action: "reorder", ids: turned })).status, 200); assert.deepEqual((await rowsOf(a, "products")).map((p) => p.id), turned);
  assert.equal((await post(a, "products", { action: "reorder", ids: before.slice(1) })).status, 409); assert.equal((await post(a, "products", { action: "reorder", ids: before })).status, 200);
  await post(a, "products", { action: "status", ids: ["pleat-trouser"], status: "draft" }); assert.equal((await client()("/product/pleat-trouser")).status, 404);
  await post(a, "products", { action: "status", ids: ["pleat-trouser"], status: "active" }); assert.equal((await client()("/product/pleat-trouser")).status, 200);
  assert.equal((await client()("/api/admin/products", { body: { action: "reorder", ids: before } })).status, 403);
});
test("deleting a product clears every reference to it", async () => {
  const a = await admin(), all = await rowsOf(a, "products"), base = all.find((p) => p.id === "box-tee");
  const made = await put(a, "products", { ...base, id: undefined, name: "Temp Piece", isCreate: true }); assert.equal(made.data.id, "temp-piece");
  const c = (await rowsOf(a, "collections"))[0]; await put(a, "collections", { ...c, productIds: [...c.productIds, "temp-piece"] }); const host = all.find((p) => p.id === "rib-tank"); await put(a, "products", { ...host, pairsWith: [...host.pairsWith, "temp-piece"] });
  assert.equal((await put(a, "products", { ...base, category: "sneakers" })).status, 422);
  assert.equal((await del(a, "products", "temp-piece")).status, 200);
  for (const t of ["collections", "products", "inventory"]) assert.doesNotMatch(JSON.stringify(await rowsOf(a, t)), /temp-piece/, t);
});
test("library: files in use are protected, unused ones are removed from disk", async () => {
  const a = await admin(), form = new FormData(); form.set("kind", "image"); form.set("file", file("reference/prototype/images/p2.jpg", "tee.jpg"));
  const { src } = (await a("/api/admin/upload", { form })).data, item = (await rowsOf(a, "media")).find((m) => m.src === src), p = (await rowsOf(a, "products")).find((x) => x.id === "halo-wrap");
  assert.equal((await put(a, "media", { id: item.id, name: "Black tee" })).data.name, "Black tee");
  await put(a, "products", { ...p, gallery: [...p.gallery, { src, alt: "x", kind: "detail", caption: "" }] });
  const no = await del(a, "media", item.id); assert.equal(no.status, 409); assert.match(no.data.error, /Halo Wrap/);
  await put(a, "products", p); assert.equal((await del(a, "media", item.id)).status, 200); assert.equal((await a(src)).status, 404);
});
test("customers and messages can be closed and deleted", async () => {
  const a = await admin(), c = client(), email = `esi${Date.now()}@example.test`, password = "test-password-2";
  const u = (await c("/api/auth/register", { body: { name: "Esi Test", email, password } })).data;
  await put(a, "users", { id: u.id, disabled: true }); assert.equal((await c("/api/account", { method: "PUT", body: { name: "X" } })).status, 401); assert.equal((await c("/api/auth/login", { body: { email, password } })).status, 403);
  await put(a, "users", { id: u.id, disabled: false }); assert.equal((await c("/api/auth/login", { body: { email, password } })).status, 200);
  assert.equal((await del(a, "users", u.id)).status, 200); assert.equal((await c("/api/auth/login", { body: { email, password } })).status, 401);
  await client()("/api/contact", { body: { name: "Yaw", email, topic: "Sizing", body: "A message to close and delete." } });
  const m = (await rowsOf(a, "messages")).find((x) => x.name === "Yaw"); assert.equal((await put(a, "messages", { id: m.id, handled: true })).data.handled, true); assert.equal((await del(a, "messages", m.id)).status, 200);
});
test("homepage sections can be hidden and reworded, and changes are logged", async () => {
  const a = await admin(), rows = await rowsOf(a, "content"), m = rows.find((r) => r.id === "home-manifesto"), home = async () => (await client()("/")).data;
  await put(a, "content", { ...m, title: "Reworded line" }); assert.match(await home(), /Reworded line/);
  await put(a, "content", { ...m, title: "Reworded line", hidden: true }); assert.doesNotMatch(await home(), /Reworded line/);
  await put(a, "content", m); assert.ok((await rowsOf(a, "activity")).some((x) => x.item === "Reworded line" && x.section === "content"));
  for (const t of ["content", "orders", "inventory", "activity"]) assert.equal((await del(a, t, "x")).status === 405, true, t);
});
