export interface OutfitPiece { slot: string; productId: string; colourId: string }
/** A link that reopens a look with exactly these pieces. Shared outfits and saved ones use the same form. */
export function outfitUrl(lookId: string, pieces: OutfitPiece[]) {
  const base = `/shop-the-look?look=${encodeURIComponent(lookId)}`;
  if (!pieces.length || pieces.some((p) => !p.slot)) return base;
  return `${base}&pieces=${encodeURIComponent(pieces.map((p) => `${p.slot}.${p.productId}.${p.colourId}`).join(","))}`;
}
