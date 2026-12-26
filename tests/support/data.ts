import { cp, mkdtemp, mkdir, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { InventoryRow, StorefrontLook, FashionModel, Look, Product, StorefrontProduct } from "@/lib/types";

export const seed = <T,>(name: string): T[] => JSON.parse(readFileSync(path.resolve("data/seed", `${name}.json`), "utf8"));
export function shopProducts(): StorefrontProduct[] {
  const stock = new Map(seed<InventoryRow>("inventory").map((r) => [r.id, r.stock]));
  return seed<Product>("products").map((p) => ({ ...p, stock: stock.get(p.id)! }));
}
export function shopLooks(): StorefrontLook[] {
  const models = seed<FashionModel>("models");
  return seed<Look>("looks").map((l) => ({ ...l, model: models.find((m) => m.id === l.modelId)! }));
}
/** A private data folder for one test file, so server code can write for real without touching the shop. */
export async function tempData() {
  const dir = await mkdtemp(path.join(os.tmpdir(), "forma-"));
  await mkdir(path.join(dir, "store"));
  return { dir, remove: () => rm(dir, { recursive: true, force: true }), copySeed: () => cp("data/seed", path.join(dir, "store"), { recursive: true }) };
}
