import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Lookbook } from "@/components/Lookbook";
import { money } from "@/lib/money";
import { getCollections, getContent, getLooks, getProducts } from "@/server/catalog";

export const metadata: Metadata = { title: "Shop the Look", description: "Browse FORMA outfits head to toe. Swap, remove or size each piece, then add the whole look to your bag.", alternates: { canonical: "/shop-the-look" } };

export default async function ShopTheLook() {
  const [looks, collections, hero, products] = await Promise.all([getLooks(), getCollections(), getContent("home-lookbook"), getProducts()]);
  const price = new Map(products.map((p) => [p.id, p.price]));
  return (
    <>
      <Lookbook looks={looks} collections={collections} title={hero.title} intro={hero.body} readUrl />
      <section className="wrap pt-24">
        <h2 className="display-2 mb-10">Every look</h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-10">
          {looks.map((l) => (
            <a key={l.id} href={`/shop-the-look?look=${l.id}`} className="group">
              <div className="tile aspect-[.8] pt-6"><Image src={l.model.image} alt={l.model.alt} width={620} height={1330} sizes="(max-width: 1024px) 48vw, 32vw" className={`transition-transform duration-700 group-hover:scale-[1.03] ${l.model.cutout ? "" : "mix-blend-multiply"}`} /></div>
              <h3 className="mt-3 text-lg">{l.name}</h3>
              <p className="text-sm text-muted">{l.hotspots.length} pieces, {money(l.hotspots.reduce((n, h) => n + (price.get(h.productId) ?? 0), 0))}</p>
            </a>
          ))}
        </div>
        <p className="mt-14">Looking for one piece? <Link className="underline underline-offset-4" href="/clothing">Browse all clothing</Link>.</p>
      </section>
    </>
  );
}
