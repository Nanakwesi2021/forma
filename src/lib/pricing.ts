import type { BagLine, Discount, Product, ShippingZone, Totals } from "./types.ts";

export const stockKey = (colourId: string, size: string) => `${colourId}|${size}`;
export const lineKey = (l: Pick<BagLine, "productId" | "colourId" | "size">) => `${l.productId}|${l.colourId}|${l.size}`;
export const MAX_PER_LINE = 10;

export function subtotalOf(lines: { qty: number; price: number }[]) {
  return lines.reduce((sum, l) => sum + l.price * l.qty, 0);
}

export function discountProblem(d: Discount | undefined, subtotal: number, now = new Date(), used = 0): string | null {
  if (!d || d.status !== "active") return "That code is not valid.";
  if (d.expires && new Date(d.expires) < now) return "That code has expired.";
  if (d.maxUses && used >= d.maxUses) return "That code has been fully used.";
  if (subtotal < d.minSubtotal) return "Your bag is below the minimum for this code.";
  return null;
}

export function totalsFor(subtotal: number, discount: Discount | null, zone: ShippingZone | null): Totals {
  const off = !discount ? 0 : discount.kind === "percent" ? Math.round((subtotal * discount.value) / 100) : discount.value;
  const discountAmount = Math.min(subtotal, Math.max(0, off));
  const goods = subtotal - discountAmount;
  const free = zone?.freeOver != null && goods >= zone.freeOver;
  const shipping = !zone || subtotal === 0 || free ? 0 : zone.fee;
  return { subtotal, discount: discountAmount, shipping, total: goods + shipping };
}

/** The delivery region decides the zone, in the browser and on the server alike. */
export const zoneForRegion = (region: string, zones: ShippingZone[]) =>
  zones.find((z) => z.status === "active" && !z.international && z.regions?.includes(region)) ?? null;

export type StockState = "in" | "low" | "out";
export const stockState = (qty: number): StockState => (qty <= 0 ? "out" : qty <= 3 ? "low" : "in");

export function productStock(p: Pick<Product, "sizes"> & { stock: Record<string, number> }, colourId: string) {
  return p.sizes.reduce((n, s) => n + (p.stock[stockKey(colourId, s)] ?? 0), 0);
}
