import type { Metadata } from "next";
import { Footwear } from "@/components/Footwear";
import { Listing } from "@/components/Listing";
import { getCategories, getProducts } from "@/server/catalog";

export const metadata: Metadata = { title: "Footwear", description: "Spin through FORMA sneakers and loafers, pick a colour and size, and add to your bag.", alternates: { canonical: "/footwear" } };
export default async function Page() {
  const [all, categories] = await Promise.all([getProducts(), getCategories()]);
  const shoes = all.filter((p) => p.department === "footwear");
  return (
    <>
      <h1 className="sr-only">Footwear</h1>
      {shoes.length > 0 && <Footwear products={shoes} />}
      <div className="wrap pt-20"><h2 className="display-2 mb-8">All footwear</h2><Listing products={shoes} categoryNames={Object.fromEntries(categories.map((c) => [c.id, c.name]))} /></div>
    </>
  );
}
