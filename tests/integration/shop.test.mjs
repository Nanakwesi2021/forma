import assert from "node:assert/strict";
import test from "node:test";
import { address, admin, client, order } from "./helpers.mjs";
const line = (productId, colourId, size, qty = 1) => ({ productId, colourId, size, qty });
const stockOf = async (a, id, key) => (await a("/api/admin/inventory")).data.find((r) => r.id === id).stock[key];
const setStock = async (a, id, key, n) => { const from = await stockOf(a, id, key); if (from !== n) assert.equal((await a("/api/admin/inventory", { method: "PUT", body: { changes: [{ id, key, from, to: n }] } })).status, 200); };

test("quotes are priced by the server", async () => {
  const c = client(), lines = [{ ...line("box-tee", "black", "M", 2), price: 1 }];
  const q = (await c("/api/quote", { body: { lines, zoneId: "accra", code: "forma10" } })).data;
  assert.deepEqual(q.totals, { subtotal: 48000, discount: 4800, shipping: 3000, total: 46200 });
  assert.match((await c("/api/quote", { body: { lines, code: "SUMMER25" } })).data.problem, /expired/);
  assert.match((await c("/api/quote", { body: { lines, code: "ACCRA50" } })).data.problem, /minimum/);
  assert.match((await c("/api/quote", { body: { lines, code: "NOPE" } })).data.problem, /not valid/);
});
test("guest order: stock falls, tracking needs the right email, status and return flow work", async () => {
  const a = await admin(), c = client();
  await setStock(a, "arc-runner", "silver|42", 5);
  const r = await c("/api/orders", { body: order([line("arc-runner", "silver", "42", 2)], { code: "FORMA10" }) });
  assert.equal(r.status, 200, JSON.stringify(r.data)); assert.match(r.data.id, /^FM-\d{6}$/); assert.equal(r.data.total, 164000 - 16400 + 3000 - (147600 >= 150000 ? 3000 : 0)); assert.equal(r.data.paymentStatus, "sandbox");
  assert.equal(await stockOf(a, "arc-runner", "silver|42"), 3);
  const id = r.data.id, mail = "ama@example.test";
  assert.equal((await c("/api/track", { body: { id, email: mail } })).data.status, "placed");
  assert.equal((await c("/api/track", { body: { id, email: "other@example.test" } })).status, 404);
  assert.equal((await c("/api/returns", { body: { orderId: id, email: mail, reason: "Too small" } })).status, 409);
  assert.equal((await a("/api/admin/orders", { method: "PUT", body: { id, status: "delivered" } })).status, 409);
  for (const status of ["packed", "dispatched", "delivered"]) assert.equal((await a("/api/admin/orders", { method: "PUT", body: { id, status } })).status, 200);
  assert.equal((await c("/api/returns", { body: { orderId: id, email: mail, reason: "Too small" } })).status, 200);
  assert.equal((await c("/api/returns", { body: { orderId: id, email: mail, reason: "Again" } })).status, 409);
  const ret = (await a("/api/admin/returns")).data.find((x) => x.orderId === id);
  for (const status of ["approved", "refunded"]) assert.equal((await a("/api/admin/returns", { method: "PUT", body: { id: ret.id, status, restock: true } })).status, 200);
  assert.equal(await stockOf(a, "arc-runner", "silver|42"), 5, "a refunded return can go back into stock");
  const done = (await c("/api/track", { body: { id, email: mail } })).data; assert.equal(done.paymentStatus, "refunded"); assert.equal(done.returnStatus, "refunded");
});
test("ten simultaneous orders cannot oversell the last three pairs", async () => {
  const a = await admin(); await setStock(a, "terra-trail", "black|45", 3);
  const res = await Promise.all(Array.from({ length: 10 }, () => client()("/api/orders", { body: order([line("terra-trail", "black", "45")]) })));
  assert.equal(res.filter((r) => r.status === 200).length, 3); assert.equal(res.filter((r) => r.status === 409).length, 7);
  assert.equal(await stockOf(a, "terra-trail", "black|45"), 0);
  const id = res.find((r) => r.status === 200).data.id; await a("/api/admin/orders", { method: "PUT", body: { id, status: "cancelled" } });
  assert.equal(await stockOf(a, "terra-trail", "black|45"), 1, "cancelling returns stock");
});
test("bad orders are refused", async () => {
  const c = client(), ok = [line("box-tee", "black", "M")];
  const cases = [[[], {}], [[line("nope", "x", "M")], {}], [[line("box-tee", "black", "M", 11)], {}], [[line("box-tee", "black", "M", 0.5)], {}], [ok, { email: "nope" }], [ok, { address: { ...address, region: "Atlantis" } }], [ok, { paymentId: "live" }], [ok, { code: "SUMMER25" }], [ok, { address: { ...address, phone: "abc" } }], [ok, { address: null }]];
  for (const [lines, extra] of cases) { const r = await c("/api/orders", { body: order(lines, extra) }); assert.ok([409, 422].includes(r.status), JSON.stringify([lines, extra, r.status])); assert.ok(r.data.error); }
});
test("accounts: register, sign out, sign in, order history", async () => {
  const c = client(), email = `kofi${Date.now()}@example.test`, password = "test-password-1";
  assert.equal((await c("/api/auth/register", { body: { name: "Kofi Test", email, password: "short" } })).status, 422);
  const r = await c("/api/auth/register", { body: { name: "Kofi Test", email, password } });
  assert.equal(r.status, 200); assert.equal(r.data.passwordHash, undefined); assert.match(r.headers.getSetCookie()[0], /HttpOnly/i);
  assert.equal((await client()("/api/auth/register", { body: { name: "X", email: email.toUpperCase(), password } })).status, 409);
  assert.equal((await c("/api/account", { method: "PUT", body: { name: "Kofi Mensah", phone: "0240000000" } })).data.name, "Kofi Mensah");
  await setStock(await admin(), "studio-crew", "moss|L", 9);
  const o = (await c("/api/orders", { body: order([line("studio-crew", "moss", "L")], { email }) })); assert.equal(o.status, 200, JSON.stringify(o.data));
  assert.match((await c("/account/orders")).data, new RegExp(o.data.id));
  assert.equal((await c("/api/admin/orders")).status, 403);
  await c("/api/auth/logout", { method: "POST" }); assert.equal((await c("/api/account", { method: "PUT", body: { name: "X" } })).status, 401);
  assert.equal((await c("/api/auth/login", { body: { email, password: "wrong-password" } })).status, 401);
  assert.equal((await c("/api/auth/login", { body: { email, password } })).status, 200);
});
test("forged sessions, cross-site posts and floods are refused", async () => {
  const exp = Math.floor(Date.now() / 1000) + 999;
  assert.equal((await client()("/api/admin/orders", { headers: { cookie: `forma_session=admin.${exp}.AAAA` } })).status, 403);
  assert.equal((await client()("/api/contact", { body: { name: "a" }, headers: { origin: "https://evil.example" } })).status, 403);
  assert.equal((await client()("/api/contact", { body: { name: "a" }, headers: { origin: "null" } })).status, 403);
  const mail = `victim${Date.now()}@example.test`, codes = []; for (let i = 0; i < 12; i++) codes.push((await client()("/api/auth/login", { body: { email: mail, password: "guess-guess" } })).status); assert.ok(codes.includes(429), "a new address each time does not get round the limit");
  const c = client(); let last; for (let i = 0; i < 11; i++) last = await c("/api/auth/login", { body: { email: "x@example.test", password: "nope-nope" } }); assert.equal(last.status, 429);
});
test("contact form stores a message", async () => {
  assert.equal((await client()("/api/contact", { body: { name: "Efua", email: "efua@example.test", topic: "Sizing", body: "Which size should I take?" } })).status, 200);
  assert.ok((await (await admin())("/api/admin/messages")).data.some((m) => m.name === "Efua"));
});
