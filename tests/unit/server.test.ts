/** Server rules against a real store in a temporary folder. Only Next.js itself and the payment provider are mocked. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Address, Product } from "@/lib/types";
import { seed, tempData } from "../support/data";

const jar = new Map<string, string>(); let proto = "http";
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string, o: { secure: boolean }) => { jar.set(k, v); jar.set("secure", String(o.secure)); }, delete: (k: string) => jar.delete(k) }), headers: async () => new Headers({ "x-forwarded-proto": proto }) }));
const charge = vi.hoisted(() => vi.fn());
vi.mock("@/server/payments", () => ({ charge }));

let data: Awaited<ReturnType<typeof tempData>>;
beforeAll(async () => { data = await tempData(); vi.stubEnv("FORMA_DATA_DIR", data.dir); });
afterAll(() => data.remove());
beforeEach(() => { jar.clear(); proto = "http"; charge.mockReset().mockResolvedValue("sandbox"); vi.stubEnv("FORMA_DATA_DIR", data.dir); vi.stubEnv("SESSION_SECRET", "s".repeat(40)); vi.stubEnv("ADMIN_EMAIL", "boss@forma.test"); vi.stubEnv("ADMIN_PASSWORD", "pw-for-tests"); });
const address: Address = { name: "Ama", phone: "0240000000", line1: "1 St", city: "Accra", region: "Greater Accra", country: "Ghana", notes: "" };
const line = (productId: string, colourId: string, size: string, qty = 1) => ({ productId, colourId, size, qty });
const input = (x = {}) => ({ lines: [line("box-tee", "black", "M")], paymentId: "card", email: "a@b.co", address, userId: null, ...x });
const stock = async (id: string, key: string) => (await (await import("@/server/store")).store.get("inventory", id))!.stock[key];

describe("store", () => {
  test("reads the seed until something is written, then the saved file", async () => {
    const { store } = await import("@/server/store");
    expect(await store.list("products")).toHaveLength(19); expect(await store.get("products", "nope")).toBeUndefined();
    await store.transact(["banners"], (d) => { d.banners[0].text = "Changed"; });
    expect((await store.list("banners"))[0].text).toBe("Changed"); expect(JSON.parse(await readFile(path.join(data.dir, "store/banners.json"), "utf8"))[0].text).toBe("Changed"); expect(seed<{ text: string }>("banners")[0].text).not.toBe("Changed");
  });
  test("a failed change saves nothing, and callers cannot alter the cache", async () => {
    const { store } = await import("@/server/store");
    await expect(store.transact(["categories"], (d) => { d.categories.length = 0; throw new Error("stop"); })).rejects.toThrow("stop");
    const rows = await store.list("categories"); expect(rows.length).toBeGreaterThan(5); rows.length = 0; expect((await store.list("categories")).length).toBeGreaterThan(5);
  });
  test("overlapping changes run one after another", async () => {
    const { store } = await import("@/server/store");
    await Promise.all(Array.from({ length: 20 }, () => store.transact(["messages"], async (d) => { const n = d.messages.length; await Promise.resolve(); d.messages.push({ id: String(n), name: "", email: "", topic: "", body: "", createdAt: "" }); })));
    expect((await store.list("messages")).map((m) => m.id)).toEqual(Array.from({ length: 20 }, (_, i) => String(i)));
  });
});

describe("orders", () => {
  test("a failed payment leaves stock and orders untouched", async () => {
    const { placeOrder } = await import("@/server/orders"), { store } = await import("@/server/store"), before = await stock("box-tee", "black|M");
    charge.mockRejectedValue(new Error("declined")); await expect(placeOrder(input())).rejects.toThrow("declined");
    expect(await stock("box-tee", "black|M")).toBe(before); expect(await store.list("orders")).toHaveLength(0);
  });
  test("the provider is charged the server's total, once", async () => {
    const { placeOrder } = await import("@/server/orders"), before = await stock("box-tee", "black|M"), o = await placeOrder(input({ code: "FORMA10" }));
    expect(charge).toHaveBeenCalledExactlyOnceWith({ provider: "sandbox", amount: 24000 - 2400 + 3000, orderId: o.id }); expect(await stock("box-tee", "black|M")).toBe(before - 1);
  });
  test("parseLines refuses anything odd", async () => {
    const { parseLines } = await import("@/server/orders");
    for (const bad of [null, [], "x", [{}], [line("a", "b", "c", 0)], [line("a", "b", "c", 11)], [{ ...line("a", "b", "c"), qty: "2x" }], Array(61).fill(line("a", "b", "c"))]) expect(() => parseLines(bad)).toThrow();
    expect(parseLines([{ ...line("a", "b", "c"), price: 1 }])).toEqual([line("a", "b", "c")]);
  });
  test("staff notes are removed for customers", async () => {
    const { findOrder } = await import("@/server/orders"), { adminSave } = await import("@/server/admin"), { store } = await import("@/server/store"), id = (await store.list("orders"))[0].id;
    await adminSave("orders", { id, notes: "secret", tracking: "T1" }); const seen = await findOrder(id.toLowerCase(), " A@B.CO "); expect([seen.notes, seen.tracking]).toEqual([undefined, "T1"]);
  });
});

describe("sessions", () => {
  test("cookies are only marked secure over https, and tampering is noticed", async () => {
    const { currentUser, login, endSession, requireAdmin } = await import("@/server/auth");
    await login("BOSS@forma.test ", "pw-for-tests"); expect(jar.get("secure")).toBe("false"); proto = "https"; await login("boss@forma.test", "pw-for-tests"); expect(jar.get("secure")).toBe("true"); expect((await requireAdmin()).role).toBe("admin");
    const good = jar.get("forma_session")!; for (const bad of ["", "a.b", good.replace("admin", "other"), good.slice(0, -2) + "xx", good.replace(/\.\d+\./, ".99999999999.")]) { jar.set("forma_session", bad); expect(await currentUser(), bad).toBeNull(); }
    await endSession(); await expect(requireAdmin()).rejects.toThrow("Admin access");
  });
  test("a session ends when its time is up", async () => {
    const { currentUser, login } = await import("@/server/auth"); await login("boss@forma.test", "pw-for-tests");
    vi.useFakeTimers({ now: Date.now() + 8 * 864e5 }); expect(await currentUser()).toBeNull(); vi.useRealTimers();
  });
  test("a missing secret stops sign-in instead of using a weak one", async () => { vi.stubEnv("SESSION_SECRET", "short"); const { login } = await import("@/server/auth"); await expect(login("boss@forma.test", "x")).rejects.toThrow("SESSION_SECRET"); });
});

describe("requests", () => {
  const req = (init: RequestInit = {}) => new Request("http://shop.test/", { method: "POST", headers: { host: "shop.test" }, ...init });
  test("unexpected errors are logged and never leaked", async () => {
    const { route } = await import("@/server/http"), log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await route(async () => { throw new Error("database password is hunter2"); })(req(), {}); expect(res.status).toBe(500); expect(await res.text()).not.toMatch(/hunter2/); expect(log).toHaveBeenCalled();
  });
  test("field checks", async () => {
    const { body, email, limit, password, text } = await import("@/server/http"), { phone, parseAddress } = await import("@/server/address");
    await expect(body(req({ body: "[1]" }))).rejects.toThrow("not readable"); await expect(body(req({ body: "{" }))).rejects.toThrow("not readable");
    expect(email(" A@B.co ")).toBe("a@b.co"); for (const bad of ["a", "a@b", "a b@c.co", 5]) expect(() => email(bad)).toThrow(); expect(() => text("", "Name")).toThrow("Name is required"); expect(() => text("abc", "Name", { max: 2 })).toThrow("too long"); expect(() => password("a".repeat(201))).toThrow("too long"); expect(() => password("abc", 8)).toThrow("at least 8");
    expect(phone("+233 (24) 000-0000")).toBe("+233240000000"); expect(() => phone("12")).toThrow(); expect(() => parseAddress({ ...address, region: "Atlantis" })).toThrow("region"); expect(() => parseAddress(null)).toThrow();
    for (let i = 0; i < 3; i++) limit(req(), "t", 3, 60); expect(() => limit(req(), "t", 3, 60)).toThrow("Too many");
  });
});

describe("images", () => {
  test("a transparent portrait becomes three layers on the shared canvas", async () => {
    const { modelLayers, webImage } = await import("@/server/images"), person = await sharp({ create: { width: 300, height: 900, channels: 4, background: "#a33" } }).extend({ left: 60, right: 60, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const m = await modelLayers(person), size = async (b: Buffer) => { const x = await sharp(b).metadata(); return [x.width, x.height]; };
    expect(m.cutout).toBe(true); expect(await size(m.sharp)).toEqual([620, 1330]); expect(await size(m.near)).toEqual([310, 665]); expect((await size(m.far))[0]).toBe(155);
    expect((await sharp(await webImage(person)).metadata()).format).toBe("webp");
  });
  test("landscape, tiny and broken files are refused", async () => {
    const { modelLayers } = await import("@/server/images"), make = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#fff" } }).png().toBuffer();
    await expect(modelLayers(await make(900, 700))).rejects.toThrow("full-length"); await expect(modelLayers(await make(100, 300))).rejects.toThrow("full-length"); await expect(modelLayers(Buffer.from("nope"))).rejects.toThrow();
  });
});

describe("admin and catalogue", () => {
  test("orders and returns only move forwards, and returns restock once", async () => {
    const { adminSave } = await import("@/server/admin"), { placeOrder } = await import("@/server/orders"), { store } = await import("@/server/store"), o = await placeOrder(input({ lines: [line("studio-crew", "moss", "M", 2)] })), after = await stock("studio-crew", "moss|M");
    await expect(adminSave("orders", { id: o.id, status: "delivered" })).rejects.toThrow("cannot move"); for (const status of ["packed", "dispatched", "delivered"]) await adminSave("orders", { id: o.id, status });
    await store.transact(["returns"], (d) => { d.returns.push({ id: "r1", orderId: o.id, email: o.email, reason: "x", status: "requested", createdAt: "" }); });
    await expect(adminSave("returns", { id: "r1", status: "refunded" })).rejects.toThrow("cannot move"); await adminSave("returns", { id: "r1", status: "approved" }); await adminSave("returns", { id: "r1", status: "refunded", restock: true });
    expect(await stock("studio-crew", "moss|M")).toBe(after + 2); await expect(adminSave("returns", { id: "r1", status: "refunded", restock: true })).rejects.toThrow("cannot move"); await expect(adminSave("orders", { id: "none", status: "packed" })).rejects.toThrow("not found");
  });
  test("cancelling gives stock back, and pay-on-delivery is marked by staff", async () => {
    const { adminSave } = await import("@/server/admin"), { placeOrder } = await import("@/server/orders"), before = await stock("box-tee", "black|L"); charge.mockResolvedValue("due");
    const o = await placeOrder(input({ lines: [line("box-tee", "black", "L")] })); expect(((await adminSave("orders", { id: o.id, paid: true })) as typeof o).paymentStatus).toBe("paid"); await expect(adminSave("orders", { id: o.id, paid: true })).rejects.toThrow("not waiting"); await adminSave("orders", { id: o.id, status: "cancelled" }); expect(await stock("box-tee", "black|L")).toBe(before);
  });
  test("drafts disappear from the shop, and exact stock stays private", async () => {
    const { adminAction, adminSave, todo } = await import("@/server/admin"), c = await import("@/server/catalog");
    await adminSave("inventory", { changes: [{ id: "zip-overshirt", key: "burgundy|S", from: await stock("zip-overshirt", "burgundy|S"), to: 500 }] }); expect((await c.getProducts()).find((p) => p.id === "zip-overshirt")!.stock["burgundy|S"]).toBe(10);
    await adminAction("products", { action: "status", ids: ["zip-overshirt"], status: "draft" }); expect((await c.getProducts()).some((p) => p.id === "zip-overshirt")).toBe(false); expect((await c.getLooks())[0].hotspots.some((h) => h.productId === "zip-overshirt")).toBe(false);
    expect((await c.getZones()).map((z) => z.id)).toEqual(["accra", "ghana"]); expect((await c.getPayments()).length).toBeGreaterThan(0); expect(await c.getContent("missing")).toEqual({ id: "missing", title: "", body: "" }); expect(await c.getBanner()).not.toBeNull(); expect(await c.getCollections()).toHaveLength(2); expect((await c.getCategories()).length).toBeGreaterThan(5); expect((await todo()).orders).toBeGreaterThan(0);
  });
  test("input checks across sections", async () => {
    const { adminAction, adminDelete, adminList, adminSave } = await import("@/server/admin"), p = seed<Product>("products")[2];
    const bad: [string, Record<string, unknown>, RegExp][] = [["products", { ...p, price: 1.5 }, /whole number/], ["products", { ...p, sizes: [] }, /at least one size/], ["products", { ...p, colours: [] }, /at least one colour/], ["products", { ...p, colours: [p.colours[0], p.colours[0]] }, /different name/], ["products", { ...p, colours: [{ ...p.colours[0], image: "/images/../secret.webp" }] }, /uploaded file/], ["products", { ...p, id: "ghost" }, /no longer exists/], ["looks", { id: "studio-day", name: "S", modelId: "none", order: 1, status: "active", hotspots: [] }, /Choose a model/], ["looks", { id: "studio-day", name: "S", modelId: "model-1", order: 1, status: "active", hotspots: [{ productId: "box-tee", x: 101, y: 1, match: "exact" }] }, /inside the photograph/], ["discounts", { id: "!!", kind: "percent", value: 5, minSubtotal: 0, status: "active", isCreate: true }, /name is required/], ["nothing", {}, /read only/]];
    for (const [t, row, message] of bad) await expect(adminSave(t, row), t + message).rejects.toThrow(message);
    await expect(adminAction("products", { action: "reorder", ids: [] })).rejects.toThrow("at least one"); await expect(adminAction("messages", { action: "reorder", ids: ["1"] })).rejects.toThrow("no order"); await expect(adminAction("products", { action: "x", ids: ["1"] })).rejects.toThrow("Unknown action"); await expect(adminDelete("products", "none")).rejects.toThrow("no longer exists"); await expect(adminList("secrets")).rejects.toThrow("Unknown section");
  });
});
