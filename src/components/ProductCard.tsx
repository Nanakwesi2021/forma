import Image from "next/image";
import Link from "next/link";
import type { StorefrontProduct } from "@/lib/types";
import { money } from "@/lib/money";
import { WishButton } from "./Pickers";

export function ProductCard({ product: p, eager }: { product: StorefrontProduct; eager?: boolean }) {
  const worn = p.gallery.find((g) => g.kind === "worn" && p.department === "clothing") ?? p.gallery.find((g) => g.kind === "detail");
  const soldOut = !Object.values(p.stock).some((n) => n > 0);
  const sizes = "(max-width: 700px) 48vw, (max-width: 1200px) 32vw, 24vw";
  return (
    <article className="card">
      <Link href={`/product/${p.id}`} className="block">
        <div className={`tile ${p.category === "sunglasses" ? "fill" : ""}`}>
          <Image src={p.colours[0].image} alt={`${p.name} in ${p.colours[0].name}`} width={720} height={p.department === "footwear" ? 460 : 720} sizes={sizes} loading={eager ? "eager" : "lazy"} />
          {worn && <Image className="alt" src={worn.src} alt="" fill sizes={sizes} />}
          {(soldOut || p.isNew) && <span className="absolute left-3 top-3 text-[.78rem] font-medium bg-white px-2 py-1">{soldOut ? "Sold out" : "New"}</span>}
        </div>
        <div className="flex justify-between gap-3 mt-3 max-sm:block">
          <h3 className="text-[1rem] tracking-[-.02em]">{p.name}</h3><p className="text-[.95rem]">{money(p.price)}</p>
        </div>
        <p className="text-[.85rem] text-muted mt-0.5">{p.colours.length > 1 ? `${p.colours.length} colours` : p.colours[0].name}</p>
      </Link>
      <WishButton id={p.id} name={p.name} className="heart icon-btn" />
    </article>
  );
}
