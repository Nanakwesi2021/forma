import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getCollections, getProducts } from "@/server/catalog";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections] = await Promise.all([getProducts(), getCollections()]);
  return [...["", "/shop-the-look", "/new", "/men", "/women", "/unisex", "/clothing", "/footwear", "/accessories", "/collections", "/about", "/contact", "/size-guide", "/shipping-returns", "/faq", "/privacy", "/terms"], ...collections.map((c) => `/collections/${c.id}`), ...products.map((p) => `/product/${p.id}`)].map((p) => ({ url: SITE_URL + p }));
}
