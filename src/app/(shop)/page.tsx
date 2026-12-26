import Image from "next/image";
import Link from "next/link";
import { Footwear } from "@/components/Footwear";
import { Icon } from "@/components/Icon";
import { Lookbook } from "@/components/Lookbook";
import { ProductCard } from "@/components/ProductCard";
import { getCollections, getContent, getLooks, getProducts } from "@/server/catalog";

export default async function Home() {
  const [looks, collections, products, hero, footwear, manifesto, eyewear, fresh] = await Promise.all([
    getLooks(), getCollections(), getProducts(), getContent("home-lookbook"), getContent("home-footwear"), getContent("home-manifesto"), getContent("home-eyewear"), getContent("home-new"),
  ]);
  const newest = products.filter((p) => p.isNew && p.department !== "footwear").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const featured = products.find((p) => p.id === eyewear.productId) ?? products.find((p) => p.category === "sunglasses");
  const shoes = products.filter((p) => p.department === "footwear");
  return (
    <>
      <Lookbook looks={looks} collections={collections} title={hero.title} intro={hero.body} />
      {!footwear.hidden && shoes.length > 0 && <Footwear products={shoes} />}
      {!manifesto.hidden && <section className="wrap py-[clamp(90px,16vh,190px)] text-center">
        <h2 className="display font-bold!">{manifesto.title}</h2>
        <p className="mx-auto mt-6 max-w-[46ch] text-lg leading-relaxed text-[#4a4a46]">{manifesto.body}</p>
      </section>}
      {featured && !eyewear.hidden && (
        <section className="eyewear" id="eyewear">
          <Image src={eyewear.image || "/images/campaign/halo.webp"} alt="" fill sizes="100vw" quality={82} />
          <div className="relative">
            <h2>{eyewear.title}</h2><p className="mt-5 mb-4 text-lg">{eyewear.body}</p>
            <Link className="underlined" href={`/product/${featured.id}`}>Shop {featured.name} <Icon name="right" size={16} /></Link>
          </div>
        </section>
      )}
      {!fresh.hidden && newest.length > 0 && <section className="pt-[clamp(70px,11vh,130px)]">
        <div className="wrap flex flex-wrap justify-between items-end gap-x-4 mb-8"><h2 className="display-2">{fresh.title}</h2><Link className="underlined" href="/new">All new arrivals <Icon name="right" size={16} /></Link></div>
        <div className="rail">{newest.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>}
    </>
  );
}
