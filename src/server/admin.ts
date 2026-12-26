import "server-only";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { REGIONS } from "@/lib/regions";
import type { TableName, Tables } from "@/lib/types";
import { HttpError, publicUser } from "./auth";
import { DATA_DIR, store } from "./store";

/** Tables the admin may write, with the checks each row must pass. */
const str = (v: unknown, name: string, max = 200) => { if (typeof v !== "string" || !v.trim() || v.length > max) throw new HttpError(422, `${name} is required.`); return v.trim(); };
const opt = (v: unknown, max = 8000) => (typeof v === "string" ? v.slice(0, max) : "");
const int = (v: unknown, name: string, min = 0) => { const n = Number(v); if (!Number.isInteger(n) || n < min) throw new HttpError(422, `${name} must be a whole number of at least ${min}.`); return n; };
const one = <T extends string>(v: unknown, list: readonly T[], name: string): T => { if (!list.includes(v as T)) throw new HttpError(422, `${name} is not valid.`); return v as T; };
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim().slice(0, 300)) : []);
/** Only site-relative asset paths, so stored content cannot point the page at another host. */
const asset = (v: unknown, name: string) => { const s = str(v, name, 300); if (!/^\/(images|media)\/[\w\-./]+$/.test(s) || s.includes("..")) throw new HttpError(422, `${name} must be an uploaded file.`); return s; };
const status = (v: unknown) => one(v, ["active", "draft"] as const, "Status");
type Row = Record<string, unknown>;
type Clean = { [K in TableName]?: (r: Row) => Omit<Tables[K], "id"> };

const CLEAN: Clean = {
  products: (r) => ({
    name: str(r.name, "Name"), department: one(r.department, ["clothing", "footwear", "accessories"] as const, "Department"), category: str(r.category, "Category"),
    gender: strings(r.gender).map((g) => one(g, ["men", "women", "unisex"] as const, "Gender")), price: int(r.price, "Price", 1), description: str(r.description, "Description", 2000),
    details: strings(r.details), material: opt(r.material, 300), care: strings(r.care), sizeSystem: one(r.sizeSystem, ["apparel", "waist", "eu", "one"] as const, "Size system"),
    sizes: strings(r.sizes).length ? strings(r.sizes) : (() => { throw new HttpError(422, "Add at least one size."); })(),
    colours: (() => { const list = Array.isArray(r.colours) ? (r.colours as Row[]) : []; if (!list.length) throw new HttpError(422, "Add at least one colour.");
      return list.map((c) => { const hex = String(c.hex); if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new HttpError(422, "Each colour needs a hex value."); return { id: slug(str(c.id || c.name, "Colour")), name: str(c.name, "Colour name"), hex, image: asset(c.image, "Colour image"), ...(c.preview ? { preview: true } : {}) }; }); })(),
    gallery: (Array.isArray(r.gallery) ? (r.gallery as Row[]) : []).map((g) => ({ src: asset(g.src, "Gallery image"), alt: opt(g.alt, 300), kind: one(g.kind, ["cutout", "worn", "detail"] as const, "Image type"), caption: opt(g.caption, 200) })),
    videos: (Array.isArray(r.videos) ? (r.videos as Row[]) : []).map((g) => ({ src: asset(g.src, "Video"), title: str(g.title, "Video title") })),
    pairsWith: strings(r.pairsWith), isNew: !!r.isNew, createdAt: opt(r.createdAt, 40) || new Date().toISOString(), status: status(r.status),
  }),
  categories: (r) => ({ name: str(r.name, "Name"), department: one(r.department, ["clothing", "footwear", "accessories"] as const, "Department") }),
  collections: (r) => ({ name: str(r.name, "Name"), description: opt(r.description, 500), lookIds: strings(r.lookIds), productIds: strings(r.productIds), status: status(r.status) }),
  models: (r) => ({ name: str(r.name, "Name"), gender: one(r.gender, ["men", "women", "unisex"] as const, "Gender"), image: asset(r.image, "Photograph"), near: asset(r.near, "Blurred layer"), far: asset(r.far, "Blurred layer"), alt: str(r.alt, "Image description", 300), cutout: !!r.cutout }),
  looks: (r) => ({ name: str(r.name, "Name"), modelId: str(r.modelId, "Model"), order: int(r.order, "Order"), status: status(r.status),
    hotspots: (Array.isArray(r.hotspots) ? (r.hotspots as Row[]) : []).map((h, i) => { const x = Number(h.x), y = Number(h.y); if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) throw new HttpError(422, "Hotspots must sit inside the photograph."); return { id: opt(h.id, 40) || `h${i + 1}`, productId: str(h.productId, "Hotspot product"), x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, match: one(h.match, ["exact", "closest"] as const, "Match") }; }) }),
  discounts: (r) => ({ kind: one(r.kind, ["percent", "fixed"] as const, "Type"), value: (() => { const v = int(r.value, "Value", 1); if (r.kind === "percent" && v > 100) throw new HttpError(422, "A percentage cannot be above 100."); return v; })(), minSubtotal: int(r.minSubtotal, "Minimum"), expires: opt(r.expires, 40), maxUses: r.maxUses ? int(r.maxUses, "Uses", 1) : null, status: status(r.status) }),
  shipping: (r) => ({ name: str(r.name, "Name"), description: opt(r.description, 200), fee: int(r.fee, "Fee"), freeOver: r.freeOver === null || r.freeOver === "" || r.freeOver === undefined ? null : int(r.freeOver, "Free over"), eta: opt(r.eta, 80), international: !!r.international, regions: strings(r.regions).map((x) => one(x, REGIONS, "Region")), status: status(r.status) }),
  payments: (r) => ({ name: str(r.name, "Name"), description: opt(r.description, 200), provider: one(r.provider, ["sandbox", "manual"] as const, "Provider"), status: status(r.status) }),
  banners: (r) => { const href = opt(r.href, 200); if (href && !/^\/(?!\/)/.test(href)) throw new HttpError(422, "Links must start with a single /."); return { text: str(r.text, "Text"), href, status: status(r.status) }; },
  content: (r) => ({ title: str(r.title, "Title"), body: opt(r.body), draft: !!r.draft, hidden: !!r.hidden, ...(r.image ? { image: asset(r.image, "Image") } : {}), ...(r.productId ? { productId: str(r.productId, "Product") } : {}) }),
};
export const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const READ: TableName[] = [...(Object.keys(CLEAN) as TableName[]), "inventory", "orders", "returns", "messages", "media", "users", "activity"];
const NO_DELETE = new Set(["content", "inventory", "orders", "returns", "activity"]);
const SORTABLE = new Set(["products", "categories", "collections", "looks", "shipping", "payments", "banners"]);

type Draft = { [K in TableName]: Tables[K][] };
/** Every admin write goes through here, so each one is locked, saved together and written to the change log. */
async function write<R>(tables: TableName[], log: { section: string; action: string; item: string }, change: (d: Draft) => R) {
  return store.transact([...new Set<TableName>([...tables, "activity"])], (d) => {
    const draft = d as unknown as Draft, result = change(draft);
    draft.activity = [{ id: randomUUID(), at: new Date().toISOString(), ...log }, ...draft.activity].slice(0, 300);
    return result;
  });
}
const label = (r: object) => { const x = r as Row; return String(x.name ?? x.title ?? x.text ?? x.topic ?? x.id); };

export async function adminList(table: string) {
  if (!READ.includes(table as TableName)) throw new HttpError(404, "Unknown section.");
  const rows = await store.list(table as TableName);
  return table === "users" ? (rows as Tables["users"][]).map(publicUser) : rows;
}

export async function adminSave(table: string, input: Row) {
  switch (table) {
    case "inventory": return saveStock(input);
    case "orders": return saveOrder(input);
    case "returns": return moveReturn(str(input.id, "Return"), one(input.status, ["requested", "approved", "refunded", "declined"] as const, "Status"), !!input.restock);
    case "messages": return patch("messages", input, (m) => { m.handled = !!input.handled; }, input.handled ? "Closed" : "Reopened");
    case "users": return publicUser(await patch("users", input, (u) => { u.disabled = !!input.disabled; }, input.disabled ? "Closed account" : "Reopened account"));
    case "media": return patch("media", input, (m) => { m.name = str(input.name, "Name", 120); }, "Renamed");
  }
  const clean = (CLEAN as Record<string, ((r: Row) => object) | undefined>)[table];
  if (!clean) throw new HttpError(405, "This section is read only.");
  const id = table === "discounts" ? str(input.id, "Code", 30).toUpperCase().replace(/[^A-Z0-9]/g, "") : input.id ? slug(String(input.id)) : slug(String(input.name ?? input.text ?? ""));
  if (!id) throw new HttpError(422, "A name is required.");
  const row = { id, ...clean(input) } as Tables[TableName], t = table as TableName;
  const extra: TableName[] = table === "products" ? ["inventory", "categories"] : table === "looks" ? ["collections", "models", "products"] : [];
  await write([t, ...extra], { section: table, action: input.isCreate ? "Added" : "Changed", item: label(row) }, (d) => {
    const rows = d[t] as { id: string }[], at = rows.findIndex((r) => r.id === id);
    if (input.isCreate && at >= 0) throw new HttpError(409, "Something with this name already exists.");
    if (!input.isCreate && at < 0) throw new HttpError(404, "This item no longer exists. Refresh the page.");
    if (at >= 0) rows[at] = row; else rows.push(row);
    if (table === "products") {
      const p = row as Tables["products"], old = d.inventory.find((x) => x.id === id);
      const cat = d.categories.find((c) => c.id === p.category);
      if (!cat || cat.department !== p.department) throw new HttpError(422, "Choose a category from the same department.");
      if (new Set(p.colours.map((c) => c.id)).size !== p.colours.length) throw new HttpError(422, "Each colour needs a different name.");
      // every colour and size needs a stock figure; new ones start at zero
      const stock = Object.fromEntries(p.colours.flatMap((c) => p.sizes.map((s) => [`${c.id}|${s}`, old?.stock[`${c.id}|${s}`] ?? 0])));
      if (old) old.stock = stock; else d.inventory.push({ id, stock });
    }
    if (table === "looks") {
      const l = row as Tables["looks"];
      if (!d.models.some((m) => m.id === l.modelId)) throw new HttpError(422, "Choose a model.");
      if (l.hotspots.some((h) => !d.products.some((p) => p.id === h.productId))) throw new HttpError(422, "A pin points at a product that no longer exists.");
      if (Array.isArray(input.collectionIds)) for (const c of d.collections) {
        const want = strings(input.collectionIds).includes(c.id), has = c.lookIds.includes(id);
        if (want && !has) c.lookIds.push(id);
        if (!want && has) c.lookIds = c.lookIds.filter((x) => x !== id);
      }
    }
    if (table === "shipping") checkZones(d.shipping);
    if (table === "payments") checkPayments(d.payments);
    if (table === "looks") checkLooks(d.looks);
  });
  return row;
}
function checkZones(zones: Tables["shipping"][]) {
  const seen = new Map<string, string>();
  for (const z of zones.filter((x) => x.status === "active")) {
    if (z.international) throw new HttpError(422, "International zones cannot go live yet, because checkout only takes Ghana addresses.");
    if (!z.regions?.length) throw new HttpError(422, `Choose at least one region for ${z.name}.`);
    for (const r of z.regions) { if (seen.has(r)) throw new HttpError(422, `${r} is already covered by ${seen.get(r)}.`); seen.set(r, z.name); }
  }
  if (!seen.size) throw new HttpError(422, "Keep at least one zone active, or nobody can check out.");
}
function checkLooks(rows: Tables["looks"][]) {
  if (!rows.some((l) => l.status === "active")) throw new HttpError(422, "Keep at least one look live. The home page opens with it.");
}
function checkPayments(rows: Tables["payments"][]) {
  if (!rows.some((p) => p.status === "active")) throw new HttpError(422, "Keep at least one payment method active, or nobody can check out.");
}

async function patch<K extends "messages" | "users" | "media">(table: K, input: Row, change: (r: Tables[K]) => void, action: string): Promise<Tables[K]> {
  const id = str(input.id, "Item");
  const found = await store.get(table, id);
  if (!found) throw new HttpError(404, "This item no longer exists. Refresh the page.");
  return write([table], { section: table, action, item: label(found) }, (d) => {
    const row = (d[table] as Tables[K][]).find((r) => r.id === id)!;
    change(row);
    return row;
  });
}

/** Moves items or changes the status of several at once. */
export async function adminAction(table: string, input: Row) {
  const ids = strings(input.ids), t = table as TableName;
  if (!ids.length) throw new HttpError(422, "Choose at least one item.");
  if (input.action === "reorder") {
    if (!SORTABLE.has(table)) throw new HttpError(405, "This section has no order.");
    await write([t], { section: table, action: "Reordered", item: `${ids.length} items` }, (d) => {
      const rows = d[t] as { id: string; order?: number }[];
      if (ids.length !== rows.length || new Set(ids).size !== ids.length || rows.some((r) => !ids.includes(r.id))) throw new HttpError(409, "The list has changed. Refresh the page and try again.");
      rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      if (table === "looks") rows.forEach((r, i) => { r.order = i + 1; });
    });
  } else if (input.action === "status") {
    const to = status(input.status);
    if (!["products", "collections", "looks", "discounts", "shipping", "payments", "banners"].includes(table)) throw new HttpError(405, "This section has no status.");
    await write([t], { section: table, action: to === "active" ? "Published" : "Unpublished", item: ids.length === 1 ? ids[0] : `${ids.length} items` }, (d) => {
      for (const r of d[t] as { id: string; status: string }[]) if (ids.includes(r.id)) r.status = to;
      if (table === "shipping") checkZones(d.shipping);
      if (table === "payments") checkPayments(d.payments);
      if (table === "looks") checkLooks(d.looks);
    });
  } else throw new HttpError(422, "Unknown action.");
}

/** Where each stored file is used, so nothing on show can be deleted by accident. */
export async function mediaUsage(): Promise<Map<string, string[]>> {
  const [products, models, content, orders] = await Promise.all([store.list("products"), store.list("models"), store.list("content"), store.list("orders")]);
  const map = new Map<string, string[]>(), add = (src: string | undefined, who: string) => { if (src) map.set(src, [...new Set([...(map.get(src) ?? []), who])]); };
  for (const p of products) { p.colours.forEach((c) => add(c.image, p.name)); p.gallery.forEach((g) => add(g.src, p.name)); p.videos.forEach((v) => add(v.src, p.name)); }
  for (const m of models) add(m.image, m.name);
  for (const c of content) add(c.image, c.title);
  // past orders keep showing the photograph of what was bought
  for (const o of orders) for (const l of o.lines) if (l.image.startsWith("/media/")) add(l.image, `order ${o.id}`);
  return map;
}

export async function adminDelete(table: string, id: string) {
  if (!READ.includes(table as TableName)) throw new HttpError(404, "Unknown section.");
  if (NO_DELETE.has(table)) throw new HttpError(405, "Items here cannot be deleted.");
  const t = table as TableName, found = await store.get(t, id);
  if (!found) throw new HttpError(404, "This item no longer exists. Refresh the page.");
  if (table === "media") {
    const m = found as Tables["media"], used = (await mediaUsage()).get(m.src);
    if (used) throw new HttpError(409, `This file is used by ${used.join(", ")}. Replace it there first.`);
  }
  const extra: TableName[] = { products: ["inventory", "looks", "collections"], models: ["looks"], categories: ["products"], looks: ["collections"] }[table] as TableName[] ?? [];
  await write([t, ...extra], { section: table, action: "Deleted", item: label(found) }, (d) => {
    if (table === "products" && d.looks.some((l) => l.hotspots.some((h) => h.productId === id))) throw new HttpError(409, "This product is pinned to a look. Remove its pin first, or set it to draft.");
    if (table === "models" && d.looks.some((l) => l.modelId === id)) throw new HttpError(409, "This model is used by a look. Delete the look or give it another model first.");
    if (table === "categories" && d.products.some((p) => p.category === id)) throw new HttpError(409, "Products still use this category. Move them first.");
    (d as unknown as Record<string, { id: string }[]>)[table] = (d[t] as { id: string }[]).filter((r) => r.id !== id);
    if (table === "products") {
      d.inventory = d.inventory.filter((r) => r.id !== id);
      d.products.forEach((p) => { p.pairsWith = p.pairsWith.filter((x) => x !== id); });
      d.collections.forEach((c) => { c.productIds = c.productIds.filter((x) => x !== id); });
    }
    if (table === "looks") checkLooks(d.looks);
    if (table === "looks") d.collections.forEach((c) => { c.lookIds = c.lookIds.filter((x) => x !== id); });
    if (table === "shipping") checkZones(d.shipping);
    if (table === "payments") checkPayments(d.payments);
  });
  if (table === "media") {
    const base = path.basename((found as Tables["media"]).src), stem = base.replace(/\.\w+$/, "");
    await Promise.all([base, `${stem}-near.webp`, `${stem}-far.webp`].map((f) => unlink(path.join(DATA_DIR, "uploads", f)).catch(() => undefined)));
  }
}

/** Only changed cells are sent, each with the figure the editor saw, so a sale made meanwhile is never overwritten. */
function saveStock(input: Row) {
  const changes = (Array.isArray(input.changes) ? (input.changes as Row[]) : []).map((c) => ({ id: str(c.id, "Product"), key: str(c.key, "Size"), from: int(c.from, "Stock"), to: int(c.to, "Stock") }));
  if (!changes.length) throw new HttpError(422, "Nothing has changed.");
  return write(["inventory"], { section: "inventory", action: "Changed stock", item: changes.length === 1 ? `${changes[0].id}, ${changes[0].key.replace("|", ", ")}: ${changes[0].from} to ${changes[0].to}` : `${changes.length} sizes` }, ({ inventory }) => {
    for (const c of changes) {
      const row = inventory.find((r) => r.id === c.id);
      if (!row || !(c.key in row.stock)) throw new HttpError(404, `${c.id} does not have the size ${c.key.replace("|", ", ")}.`);
      if (row.stock[c.key] !== c.from) throw new HttpError(409, `Stock for ${c.id}, ${c.key.replace("|", ", ")} is now ${row.stock[c.key]}, because of an order or another edit. Reload and try again.`);
      row.stock[c.key] = c.to;
    }
    return { ok: true };
  });
}

const NEXT: Record<string, string[]> = { placed: ["packed", "cancelled"], packed: ["dispatched", "cancelled"], dispatched: ["delivered"], delivered: [], cancelled: [] };
function giveBack(inventory: Tables["inventory"][], lines: Tables["orders"]["lines"]) {
  for (const l of lines) { const row = inventory.find((r) => r.id === l.productId), k = `${l.colourId}|${l.size}`; if (row && k in row.stock) row.stock[k] += l.qty; }
}
function saveOrder(input: Row) {
  const id = str(input.id, "Order"), to = input.status === undefined ? null : one(input.status, ["placed", "packed", "dispatched", "delivered", "cancelled"] as const, "Status");
  const action = to ? `Moved to ${to}` : input.paid ? "Marked as paid" : "Updated";
  return write(["orders", "inventory"], { section: "orders", action, item: id }, ({ orders, inventory }) => {
    const o = orders.find((x) => x.id === id);
    if (!o) throw new HttpError(404, "Order not found.");
    if (typeof input.notes === "string") o.notes = opt(input.notes, 2000);
    if (typeof input.tracking === "string") o.tracking = opt(input.tracking, 200).trim();
    if (input.paid) { if (o.paymentStatus !== "due" || o.status === "cancelled") throw new HttpError(409, "This order is not waiting for payment."); o.paymentStatus = "paid"; }
    if (to) {
      if (!NEXT[o.status].includes(to)) throw new HttpError(409, `An order that is ${o.status} cannot move to ${to}.`);
      if (to === "cancelled") { giveBack(inventory, o.lines); if (o.paymentStatus !== "due") o.paymentStatus = "refunded"; }
      o.status = to; o.history.push({ status: to, at: new Date().toISOString() });
    }
    return o;
  });
}
async function moveReturn(id: string, to: Tables["returns"]["status"], restock: boolean) {
  const found = await store.get("returns", id);
  if (!found) throw new HttpError(404, "Return not found.");
  return write(["returns", "orders", "inventory"], { section: "returns", action: to[0].toUpperCase() + to.slice(1), item: found.orderId }, ({ returns, orders, inventory }) => {
    const r = returns.find((x) => x.id === id)!;
    const ok = { requested: ["approved", "declined"], approved: ["refunded"], refunded: [], declined: [] }[r.status] as string[];
    if (!ok.includes(to)) throw new HttpError(409, `A return that is ${r.status} cannot move to ${to}.`);
    const order = orders.find((o) => o.id === r.orderId);
    r.status = to;
    if (to === "refunded" && order) {
      order.paymentStatus = "refunded"; // recorded only: no money moves
      if (restock) { giveBack(inventory, order.lines); r.restocked = true; }
    }
    return r;
  });
}

/** Counts for the navigation and overview: what needs a person's attention now. */
export async function todo() {
  const [orders, returns, messages, inventory, products] = await Promise.all([store.list("orders"), store.list("returns"), store.list("messages"), store.list("inventory"), store.list("products")]);
  const live = new Set(products.filter((p) => p.status === "active").map((p) => p.id)), stock = inventory.filter((r) => live.has(r.id)).flatMap((r) => Object.values(r.stock));
  return { orders: orders.filter((o) => o.status === "placed" || o.status === "packed").length, returns: returns.filter((r) => r.status === "requested" || r.status === "approved").length, messages: messages.filter((m) => !m.handled).length, inventory: stock.filter((n) => n <= 0).length };
}
