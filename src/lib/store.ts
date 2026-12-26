"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { lineKey, MAX_PER_LINE } from "./pricing";
import { cleanSaved, type SavedOutfit } from "./saved";
import type { BagLine, Order } from "./types";

interface ShopState {
  ready: boolean;
  bag: BagLine[];
  wishlist: string[];
  outfits: SavedOutfit[];
  recent: string[];
  code: string;
  add(lines: BagLine[]): void;
  setQty(key: string, qty: number): void;
  remove(key: string): void;
  clearBag(): void;
  toggleWish(id: string): void;
  toggleOutfit(outfit: SavedOutfit): void;
  viewed(id: string): void;
  setCode(code: string): void;
}

export const useShop = create<ShopState>()(
  persist(
    (set) => ({
      ready: false, bag: [], wishlist: [], outfits: [], recent: [], code: "",
      add: (lines) => set((s) => {
        const bag = s.bag.map((l) => ({ ...l }));
        for (const line of lines) {
          const hit = bag.find((l) => lineKey(l) === lineKey(line));
          if (hit) hit.qty = Math.min(MAX_PER_LINE, hit.qty + line.qty);
          else bag.push({ productId: line.productId, colourId: line.colourId, size: line.size, qty: line.qty });
        }
        return { bag };
      }),
      setQty: (key, qty) => set((s) => ({
        bag: qty < 1 ? s.bag.filter((l) => lineKey(l) !== key) : s.bag.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(MAX_PER_LINE, qty) } : l)),
      })),
      remove: (key) => set((s) => ({ bag: s.bag.filter((l) => lineKey(l) !== key) })),
      clearBag: () => set({ bag: [], code: "" }),
      toggleWish: (id) => set((s) => ({ wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [id, ...s.wishlist] })),
      toggleOutfit: (o) => set((s) => ({ outfits: s.outfits.some((x) => x.id === o.id) ? s.outfits.filter((x) => x.id !== o.id) : [o, ...s.outfits] })),
      viewed: (id) => set((s) => ({ recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 12) })),
      setCode: (code) => set({ code }),
    }),
    {
      name: "forma",
      version: 1,
      skipHydration: true, // hydrated after mount so server and client markup match
      merge: (saved, current) => ({ ...current, ...cleanSaved(saved) }),
      partialize: ({ bag, wishlist, outfits, recent, code }) => ({ bag, wishlist, outfits, recent, code }),
      onRehydrateStorage: () => () => useShop.setState({ ready: true }),
    },
  ),
);

type Overlay = "bag" | "search" | "menu" | null;
interface UiState {
  overlay: Overlay;
  toast: { id: number; text: string } | null;
  /** kept in memory too, for browsers that block storage */
  lastOrder: Order | null;
  open(o: Overlay): void;
  say(text: string): void;
}
export const useUi = create<UiState>()((set) => ({
  overlay: null, toast: null, lastOrder: null,
  open: (overlay) => set({ overlay }),
  say: (text) => {
    const id = Date.now();
    set({ toast: { id, text } });
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 3200);
  },
}));
