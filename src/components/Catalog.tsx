"use client";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import type { StorefrontProduct } from "@/lib/types";
import { useShop } from "@/lib/store";

const Ctx = createContext<Map<string, StorefrontProduct>>(new Map());
export function CatalogProvider({ products, children }: { products: StorefrontProduct[]; children: ReactNode }) {
  const map = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  useEffect(() => {
    // when the browser blocks storage there is nothing to restore, and the shop still works for this visit
    if (!useShop.persist) { useShop.setState({ ready: true }); return; }
    void useShop.persist.rehydrate();
    // keep two open tabs in step
    const sync = (e: StorageEvent) => { if (e.key === "forma") void useShop.persist.rehydrate(); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  return <Ctx.Provider value={map}>{children}</Ctx.Provider>;
}
export const useCatalog = () => useContext(Ctx);
