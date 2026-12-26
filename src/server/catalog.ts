import "server-only";
import type { StorefrontLook, StorefrontProduct } from "@/lib/types";
import { MAX_PER_LINE } from "@/lib/pricing";
import { store } from "./store";

export async function getProducts(): Promise<StorefrontProduct[]> {
  const [products, inventory] = await Promise.all([store.list("products"), store.list("inventory")]);
  const stock = new Map(inventory.map((r) => [r.id, r.stock]));
  return products.filter((p) => p.status === "active").map((p) => ({
    ...p,
    // exact counts stay on the server; shoppers only need "enough for a line"
    stock: Object.fromEntries(Object.entries(stock.get(p.id) ?? {}).map(([k, n]) => [k, Math.min(n, MAX_PER_LINE)])),
  }));
}

export async function getLooks(): Promise<StorefrontLook[]> {
  const [looks, models, products] = await Promise.all([store.list("looks"), store.list("models"), store.list("products")]);
  const live = new Set(products.filter((p) => p.status === "active").map((p) => p.id));
  return looks
    .filter((l) => l.status === "active")
    .sort((a, b) => a.order - b.order)
    .flatMap((l) => {
      const model = models.find((m) => m.id === l.modelId);
      return model ? [{ ...l, model, hotspots: l.hotspots.filter((h) => live.has(h.productId)) }] : [];
    });
}

export const getCollections = async () => (await store.list("collections")).filter((c) => c.status === "active");
export const getCategories = () => store.list("categories");
export const getContent = async (id: string) => (await store.get("content", id)) ?? { id, title: "", body: "" };
export const getBanner = async () => (await store.list("banners")).find((b) => b.status === "active") ?? null;
export const getZones = async () => (await store.list("shipping")).filter((z) => z.status === "active");
export const getPayments = async () => (await store.list("payments")).filter((p) => p.status === "active");
