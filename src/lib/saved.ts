import type { OutfitPiece } from "./outfits.ts";
import { MAX_PER_LINE } from "./pricing.ts";
import type { BagLine } from "./types.ts";
export interface SavedOutfit { id: string; lookId: string; name: string; pieces: OutfitPiece[] }
export interface Saved { bag: BagLine[]; wishlist: string[]; outfits: SavedOutfit[]; recent: string[]; code: string }

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const list = (v: unknown) => (Array.isArray(v) ? v : []);
const words = (v: unknown) => list(v).filter((x): x is string => typeof x === "string");
const has = (o: Record<string, unknown>, ...keys: string[]) => keys.every((k) => typeof o[k] === "string");

/** Browser storage can hold anything: old versions, half-written data, hand edits. Keep what is valid and drop the rest. */
export function cleanSaved(input: unknown): Saved {
  const s = obj(input);
  return {
    bag: list(s.bag).map(obj).filter((l) => has(l, "productId", "colourId", "size") && Number.isInteger(l.qty) && Number(l.qty) > 0)
      .map((l) => ({ productId: String(l.productId), colourId: String(l.colourId), size: String(l.size), qty: Math.min(MAX_PER_LINE, Number(l.qty)) })),
    wishlist: words(s.wishlist), recent: words(s.recent), code: typeof s.code === "string" ? s.code : "",
    outfits: list(s.outfits).map(obj).filter((o) => has(o, "id", "lookId", "name") && Array.isArray(o.pieces))
      .map((o) => ({ id: String(o.id), lookId: String(o.lookId), name: String(o.name), pieces: list(o.pieces).map(obj).filter((p) => has(p, "productId", "colourId")).map((p) => ({ slot: String(p.slot ?? ""), productId: String(p.productId), colourId: String(p.colourId) })) })),
  };
}
