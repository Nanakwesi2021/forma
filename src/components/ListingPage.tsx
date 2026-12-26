import type { StorefrontProduct } from "@/lib/types";
import { getCategories, getProducts } from "@/server/catalog";
import { Listing } from "./Listing";

export async function ListingPage({ title, intro, pick, empty }: { title: string; intro?: string; pick: (p: StorefrontProduct) => boolean; empty?: string }) {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <div className="wrap pt-[clamp(34px,7vh,84px)]">
      <h1 className="display">{title}</h1>
      {intro && <p className="mt-5 max-w-[52ch] text-lg text-muted leading-normal">{intro}</p>}
      <div className="mt-[clamp(26px,5vh,56px)]"><Listing products={products.filter(pick)} categoryNames={Object.fromEntries(categories.map((c) => [c.id, c.name]))} empty={empty} /></div>
    </div>
  );
}
