import type { Order, Product } from "./types.ts";
export type Sale = Pick<Order, "id" | "createdAt" | "status" | "paymentStatus" | "total" | "discount" | "discountCode" | "zone" | "paymentMethod" | "email"> & { lines: { productId: string; name: string; qty: number; price: number }[] };
export const counts = (o: Pick<Order, "status" | "paymentStatus">) => o.status !== "cancelled" && o.paymentStatus !== "refunded";
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
/** Totals for the last `days` days, and the same length of time before that. */
export function report(all: Sale[], days: number, now = Date.now(), products: Pick<Product, "id" | "department">[] = []) {
  const end = Date.parse(dayOf(now)) + 864e5, start = end - days * 864e5, prior = start - days * 864e5;
  const within = (a: number, b: number) => all.filter((o) => { const t = Date.parse(o.createdAt); return t >= a && t < b; });
  const now_ = within(start, end), sold = now_.filter(counts), before = within(prior, start).filter(counts), sum = (l: Sale[]) => l.reduce((n, o) => n + o.total, 0);
  const tally = (key: (o: Sale) => [string, number][]) => { const m = new Map<string, number>(); for (const o of sold) for (const [k, v] of key(o)) m.set(k, (m.get(k) ?? 0) + v); return [...m].sort((a, b) => b[1] - a[1]); };
  const dep = new Map(products.map((p) => [p.id, p.department]));
  const daily = Array.from({ length: days }, (_, i) => { const d = dayOf(start + i * 864e5), l = sold.filter((o) => o.createdAt.startsWith(d)); return { d, total: sum(l), orders: l.length }; });
  return {
    sales: sum(sold), orders: sold.length, average: sold.length ? Math.round(sum(sold) / sold.length) : 0, units: sold.reduce((n, o) => n + o.lines.reduce((x, l) => x + l.qty, 0), 0),
    before: { sales: sum(before), orders: before.length }, lost: now_.length - sold.length, customers: new Set(sold.map((o) => o.email)).size, daily,
    products: tally((o) => o.lines.map((l) => [l.name, l.qty])), departments: tally((o) => o.lines.map((l) => [dep.get(l.productId) ?? "other", l.price * l.qty])), zones: tally((o) => [[o.zone, o.total]]), payments: tally((o) => [[o.paymentMethod, o.total]]), codes: tally((o) => (o.discountCode ? [[o.discountCode, o.discount]] : [])),
  };
}
/** A round number at or above the highest value, for the top of the axis. */
export function niceMax(v: number) { if (v <= 0) return 1; const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v)!; }
