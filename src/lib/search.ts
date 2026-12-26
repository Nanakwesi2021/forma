import type { Product } from "./types.ts";

const ALIASES: Record<string, string> = {
  sneakers: "shoes trainers kicks footwear", loafers: "shoes footwear", sunglasses: "eyewear shades glasses", tshirts: "t-shirt tee top", shirts: "shirt top",
  sweatshirts: "jumper sweater hoodie top", jackets: "coat outerwear", trousers: "pants bottoms", jeans: "denim pants trousers bottoms",
};
const clean = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ");

export function searchProducts<P extends Product>(products: P[], query: string): P[] {
  const words = clean(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  return products
    .map((p) => {
      const name = clean(p.name), colours = clean(p.colours.map((c) => c.name).join(" "));
      const rest = clean([p.category, ALIASES[p.category] ?? "", p.department, p.material, p.gender.join(" "), p.description].join(" "));
      let score = 0;
      for (const w of words) {
        // match from the start of words, so "tan" does not find "stand"
        const hit = (s: string) => s.split(" ").some((t) => t.startsWith(w));
        const v = hit(name) ? 5 : hit(colours) ? 3 : hit(rest) ? 1 : 0;
        if (!v) return { p, score: 0 };
        score += v;
      }
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name))
    .map((x) => x.p);
}

export interface Filters { category: string[]; colour: string[]; size: string[]; min: number | null; max: number | null; sort: string; inStock: boolean }
export const SORTS: Record<string, string> = { featured: "Featured", newest: "Newest", "price-asc": "Price, low to high", "price-desc": "Price, high to low", name: "Name" };

/** Groups the many colour names into a short list of filterable families. */
export function colourFamily(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (max < 0.17 || (max < 0.24 && d < 0.05)) return "Black";
  if (d < 0.075) return min > 0.88 ? "White" : "Grey";
  let h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 14 || h > 320) return max < 0.3 ? "Brown" : "Red";
  if (h < 55) return min > 0.55 ? "Beige" : "Brown";
  if (h < 170) return "Green";
  return "Blue";
}

export function filterProducts<P extends Product & { stock: Record<string, number> }>(products: P[], f: Filters): P[] {
  const out = products.filter((p) =>
    (!f.category.length || f.category.includes(p.category)) &&
    (!f.colour.length || p.colours.some((c) => f.colour.includes(colourFamily(c.hex)))) &&
    (!f.size.length || p.sizes.some((s) => f.size.includes(s) && p.colours.some((c) => p.stock[`${c.id}|${s}`] > 0))) &&
    (f.min === null || p.price >= f.min) && (f.max === null || p.price <= f.max) &&
    (!f.inStock || Object.values(p.stock).some((q) => q > 0)));
  const by: Record<string, (a: P, b: P) => number> = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt), "price-asc": (a, b) => a.price - b.price, "price-desc": (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name),
  };
  return by[f.sort] ? [...out].sort(by[f.sort]) : out;
}
