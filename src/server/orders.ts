import "server-only";
import { randomInt } from "node:crypto";
import type { Address, BagLine, Order, OrderLine } from "@/lib/types";
import { discountProblem, MAX_PER_LINE, stockKey, subtotalOf, totalsFor, zoneForRegion } from "@/lib/pricing";
import { HttpError } from "./auth";
import { store } from "./store";
import { charge } from "./payments";

export function parseLines(input: unknown): BagLine[] {
  if (!Array.isArray(input) || !input.length || input.length > 60) throw new HttpError(422, "Your bag is empty.");
  return input.map((l) => {
    const qty = Number(l?.qty);
    if (typeof l?.productId !== "string" || typeof l?.colourId !== "string" || typeof l?.size !== "string" || !Number.isInteger(qty) || qty < 1 || qty > MAX_PER_LINE)
      throw new HttpError(422, "Something in your bag is not valid.");
    return { productId: l.productId, colourId: l.colourId, size: l.size, qty };
  });
}

/** Prices always come from the store, never from the browser. */
async function priceLines(lines: BagLine[]): Promise<OrderLine[]> {
  const products = new Map((await store.list("products")).filter((p) => p.status === "active").map((p) => [p.id, p]));
  return lines.map((l) => {
    const p = products.get(l.productId), c = p?.colours.find((x) => x.id === l.colourId);
    if (!p || !c || !p.sizes.includes(l.size)) throw new HttpError(409, "A piece in your bag is no longer available.");
    return { ...l, name: p.name, colour: c.name, price: p.price, image: c.image };
  });
}

export async function quote(input: { lines: BagLine[]; code?: string; zoneId?: string; region?: string }) {
  const lines = await priceLines(input.lines);
  const subtotal = subtotalOf(lines);
  const code = input.code?.trim().toUpperCase();
  const discount = code ? await store.get("discounts", code) : undefined;
  const used = code ? usesOf(code, await store.list("orders")) : 0;
  const problem = code ? discountProblem(discount, subtotal, new Date(), used) : null;
  const zones = await store.list("shipping");
  const zone = input.region ? zoneForRegion(input.region, zones) : zones.find((z) => z.id === input.zoneId && z.status === "active") ?? null;
  return { lines, zone, discount: discount && !problem ? discount : null, problem, totals: totalsFor(subtotal, discount && !problem ? discount : null, zone) };
}
/** Cancelled orders give their discount use back. */
export const usesOf = (code: string, orders: Order[]) => orders.filter((o) => o.discountCode === code && o.status !== "cancelled").length;

export async function placeOrder(input: { lines: BagLine[]; code?: string; paymentId: string; email: string; address: Address; userId: string | null }) {
  const q = await quote({ lines: input.lines, code: input.code, region: input.address.region });
  if (input.code && q.problem) throw new HttpError(422, q.problem);
  if (!q.zone) throw new HttpError(422, `We do not deliver to ${input.address.region} yet.`);
  const method = (await store.list("payments")).find((p) => p.id === input.paymentId && p.status === "active");
  if (!method) throw new HttpError(422, "Choose a payment method.");

  return store.transact(["inventory", "orders"], async ({ inventory, orders }) => {
    // checked again inside the lock, so a limited code cannot be used twice at once
    if (q.discount?.maxUses && usesOf(q.discount.id, orders) >= q.discount.maxUses) throw new HttpError(422, "That code has been fully used.");
    for (const l of q.lines) {
      const row = inventory.find((r) => r.id === l.productId), key = stockKey(l.colourId, l.size), left = row?.stock[key] ?? 0;
      if (left < l.qty) throw new HttpError(409, left ? `Only ${left} left of ${l.name} in ${l.size}.` : `${l.name} in ${l.size} has sold out.`);
      row!.stock[key] = left - l.qty;
    }
    let id: string;
    do id = `FM-${randomInt(100000, 1000000)}`; while (orders.some((o) => o.id === id));
    const at = new Date().toISOString();
    const paymentStatus = await charge({ provider: method.provider, amount: q.totals.total, orderId: id });
    const order: Order = {
      id, createdAt: at, userId: input.userId, email: input.email, address: input.address, lines: q.lines, currency: "GHS",
      discountCode: q.discount?.id ?? null, zone: q.zone!.name, eta: q.zone!.eta, paymentMethod: method.name, paymentStatus,
      status: "placed", history: [{ status: "placed", at }], ...q.totals,
    };
    orders.push(order);
    return forCustomer(order);
  });
}

export async function findOrder(id: string, mail: string) {
  const order = await store.get("orders", id.trim().toUpperCase());
  if (!order || order.email !== mail.trim().toLowerCase()) throw new HttpError(404, "We could not find an order with that number and email.");
  return withReturn(order);
}
/** Staff notes never leave the admin. */
export const forCustomer = ({ notes: _, ...order }: Order): Order => order;
export async function withReturn(order: Order): Promise<Order> {
  const request = (await store.list("returns")).filter((r) => r.orderId === order.id).at(-1);
  return { ...forCustomer(order), returnStatus: request?.status };
}
