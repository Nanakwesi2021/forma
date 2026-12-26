/** Every admin table, against a real store in a temporary folder. */
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Collection, Look, Product, ShippingZone, TableName } from "@/lib/types";
import { seed, tempData } from "../support/data";

vi.mock("next/headers", () => ({ cookies: async () => new Map(), headers: async () => new Headers() }));
let data: Awaited<ReturnType<typeof tempData>>;
beforeAll(async () => { data = await tempData(); });
afterAll(() => data.remove());
beforeEach(() => { vi.stubEnv("FORMA_DATA_DIR", data.dir); });
const admin = () => import("@/server/admin");
const plain = <T extends object>(r: T) => ({ ...r }) as Record<string, unknown>;
const rows = async <T,>(t: TableName) => (await (await import("@/server/store")).store.list(t)) as T[];

test.each(["products", "categories", "collections", "models", "looks", "discounts", "shipping", "payments", "banners", "content"] as TableName[])("saving %s unchanged alters nothing", async (table) => {
  const { adminSave } = await admin(), before = await rows<Record<string, unknown>>(table);
  for (const r of before) await adminSave(table, r);
  // empty optional fields may be filled in, but nothing that was there may change
  (await rows<Record<string, unknown>>(table)).forEach((r, i) => expect(r).toMatchObject(Object.fromEntries(Object.entries(before[i]).filter(([k]) => k !== "draft"))));
});
test("every change is logged, newest first, and the log has a ceiling", async () => {
  const { store } = await import("@/server/store"), { adminSave } = await admin();
  await store.transact(["activity"], (d) => { d.activity = Array.from({ length: 300 }, (_, i) => ({ id: `x${i}`, at: "", section: "", action: "", item: "" })); });
  await adminSave("categories", { id: "jeans", name: "Jeans", department: "clothing" }); const log = await rows<{ item: string; action: string }>("activity"); expect(log).toHaveLength(300); expect(log[0]).toMatchObject({ item: "Jeans", action: "Changed" });
});

describe("references stay intact", () => {
  test("a product in a look is protected, and a free one takes its references with it", async () => {
    const { adminDelete, adminSave } = await admin(), p = seed<Product>("products"), c = (await rows<Collection>("collections"))[0];
    await expect(adminDelete("products", "box-tee")).rejects.toThrow("pinned to a look");
    await adminSave("products", { ...p[2], id: "", name: "Spare", isCreate: true }); await adminSave("collections", { ...c, productIds: [...c.productIds, "spare"] }); await adminSave("products", { ...p[0], pairsWith: ["spare"] });
    await adminDelete("products", "spare"); for (const t of ["products", "collections", "inventory"] as TableName[]) expect(JSON.stringify(await rows(t))).not.toContain("spare");
    await expect(adminSave("products", { ...p[2], id: "", isCreate: true })).rejects.toThrow("already exists"); await expect(adminSave("products", { ...p[2], category: "sneakers" })).rejects.toThrow("same department");
  });
  test("new sizes start at zero and existing stock is kept", async () => {
    const { adminSave } = await admin(), p = seed<Product>("products").find((x) => x.id === "box-tee")!, stock = async () => (await rows<{ id: string; stock: Record<string, number> }>("inventory")).find((r) => r.id === "box-tee")!.stock, m = (await stock())["black|M"];
    await adminSave("products", { ...p, sizes: [...p.sizes, "3XL"] }); expect(await stock()).toMatchObject({ "black|M": m, "black|3XL": 0 }); await adminSave("products", plain(p)); expect(await stock()).not.toHaveProperty("black|3XL");
  });
  test("looks: collections follow, order is kept, models and the last look are protected", async () => {
    const { adminAction, adminDelete, adminSave } = await admin(), l = (await rows<Look>("looks"))[0];
    await adminSave("looks", { ...l, id: "", name: "Extra", isCreate: true, collectionIds: ["after-dark"] }); expect((await rows<Collection>("collections")).find((c) => c.id === "after-dark")!.lookIds).toContain("extra");
    await adminSave("looks", { ...l, id: "extra", name: "Extra", collectionIds: [] }); expect(JSON.stringify(await rows("collections"))).not.toContain("extra");
    const ids = (await rows<Look>("looks")).map((x) => x.id).reverse(); await adminAction("looks", { action: "reorder", ids }); expect((await rows<Look>("looks")).map((x) => [x.id, x.order])).toEqual(ids.map((id, i) => [id, i + 1])); await expect(adminAction("looks", { action: "reorder", ids: ids.slice(1) })).rejects.toThrow("list has changed");
    await expect(adminDelete("models", l.modelId)).rejects.toThrow("used by a look"); for (const id of ids.slice(1)) await adminDelete("looks", id); await expect(adminDelete("looks", ids[0])).rejects.toThrow("at least one look live"); await expect(adminSave("looks", { ...(await rows<Look>("looks"))[0], status: "draft" })).rejects.toThrow("at least one look live");
  });
  test("categories in use are protected", async () => { const { adminDelete } = await admin(); await expect(adminDelete("categories", "jeans")).rejects.toThrow("still use"); await adminDelete("categories", "watches"); expect(JSON.stringify(await rows("categories"))).not.toContain("watches"); });
});

describe("checkout can always work", () => {
  test("zones cannot overlap, be empty, go abroad or all be switched off", async () => {
    const { adminAction, adminDelete, adminSave } = await admin(), z = seed<ShippingZone>("shipping"), base = { ...z[0], id: "", name: "Tema", isCreate: true };
    await expect(adminSave("shipping", base)).rejects.toThrow("already covered by Accra"); await expect(adminSave("shipping", { ...base, regions: [] })).rejects.toThrow("at least one region"); await expect(adminAction("shipping", { action: "status", ids: ["worldwide"], status: "active" })).rejects.toThrow("International");
    await adminDelete("shipping", "ghana"); await expect(adminDelete("shipping", "accra")).rejects.toThrow("at least one zone"); await expect(adminSave("shipping", { ...z[0], regions: ["Mars"] })).rejects.toThrow("Region is not valid");
  });
  test("one payment method stays live, and only known providers are accepted", async () => { const { adminAction, adminSave, adminDelete } = await admin(); await expect(adminAction("payments", { action: "status", ids: ["momo", "card", "cod"], status: "draft" })).rejects.toThrow("at least one payment"); await adminDelete("payments", "momo"); await expect(adminSave("payments", { id: "card", name: "Card", provider: "stripe", status: "active" })).rejects.toThrow("Provider is not valid"); });
});

test("library: rename, protect and remove from disk with its layers", async () => {
  const { adminDelete, adminSave, mediaUsage } = await admin(), { store } = await import("@/server/store"), dir = path.join(data.dir, "uploads"), exists = (f: string) => access(path.join(dir, f)).then(() => true, () => false);
  await mkdir(dir, { recursive: true }); for (const f of ["a.webp", "a-near.webp", "a-far.webp"]) await writeFile(path.join(dir, f), "x");
  await store.transact(["media"], (d) => { d.media.push({ id: "a", src: "/media/a.webp", kind: "image", name: "A", createdAt: "" }); }); await adminSave("media", { id: "a", name: "Better name" }); expect((await rows<{ name: string }>("media"))[0].name).toBe("Better name");
  const c = (await rows<Record<string, unknown>>("content")).find((x) => x.id === "home-eyewear")!; await adminSave("content", { ...c, image: "/media/a.webp" }); expect((await mediaUsage()).get("/media/a.webp")).toEqual(["Halo Wrap"]); await expect(adminDelete("media", "a")).rejects.toThrow("used by Halo Wrap"); await adminSave("content", c); await adminDelete("media", "a");
  expect(await Promise.all(["a.webp", "a-near.webp", "a-far.webp"].map(exists))).toEqual([false, false, false]);
});
test("people and messages", async () => {
  const { adminDelete, adminList, adminSave } = await admin(), { store } = await import("@/server/store");
  await store.transact(["users", "messages"], (d) => { d.users.push({ id: "u", email: "u@b.co", name: "U", phone: "", role: "customer", passwordHash: "secret", createdAt: "" }); d.messages.push({ id: "m", name: "M", email: "m@b.co", topic: "T", body: "B", createdAt: "" }); });
  expect(await adminSave("users", { id: "u", disabled: true })).toMatchObject({ disabled: true }); expect(JSON.stringify(await adminList("users"))).not.toContain("secret"); await adminSave("users", { id: "u", disabled: false }); await adminDelete("users", "u"); expect(await rows("users")).toHaveLength(0);
  await adminSave("messages", { id: "m", handled: true }); expect((await rows<{ handled: boolean }>("messages"))[0].handled).toBe(true); await adminSave("messages", { id: "m", handled: false }); await adminDelete("messages", "m"); await expect(adminSave("messages", { id: "m" })).rejects.toThrow("no longer exists");
});
test("stock edits are all or nothing", async () => {
  const { adminSave } = await admin(), at = async (k: string) => (await rows<{ id: string; stock: Record<string, number> }>("inventory")).find((r) => r.id === "rib-tank")!.stock[k], s = await at("white|S"), m = await at("white|M");
  await expect(adminSave("inventory", { changes: [{ id: "rib-tank", key: "white|S", from: s, to: 50 }, { id: "rib-tank", key: "white|M", from: m + 1, to: 50 }] })).rejects.toThrow(/is now/); expect(await at("white|S")).toBe(s); await expect(adminSave("inventory", { changes: [] })).rejects.toThrow("Nothing has changed"); await expect(adminSave("inventory", { changes: [{ id: "rib-tank", key: "white|S", from: s, to: -1 }] })).rejects.toThrow("whole number");
});
test("the payment boundary only knows safe providers", async () => { const { charge } = await vi.importActual<typeof import("@/server/payments")>("@/server/payments"), c = { amount: 1, orderId: "x" }; expect(await charge({ ...c, provider: "sandbox" })).toBe("sandbox"); expect(await charge({ ...c, provider: "manual" })).toBe("due"); await expect(charge({ ...c, provider: "paystack" })).rejects.toThrow("not available"); });
