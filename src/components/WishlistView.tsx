"use client";
import Image from "next/image";
import Link from "next/link";
import { money } from "@/lib/money";
import { outfitUrl } from "@/lib/outfits";
import { useShop } from "@/lib/store";
import { useCatalog } from "./Catalog";
import { ProductCard } from "./ProductCard";
import { RecentlyViewed } from "./Purchase";

export function WishlistView({ images }: { images: Record<string, string> }) {
  const catalog = useCatalog();
  const { ready, wishlist, outfits, toggleOutfit } = useShop();
  const items = wishlist.flatMap((id) => catalog.get(id) ?? []);
  return (
    <>
      <div className="wrap pt-[clamp(34px,7vh,84px)] min-h-[60vh]">
        <h1 className="display mb-12">Wishlist</h1>
        {!ready ? <p className="text-muted">Loading your saved pieces</p> : <>
          {!items.length && !outfits.length && <div className="grid gap-6 justify-items-start"><p className="text-lg text-muted">Tap the heart on any piece, or save a full outfit from the lookbook.</p><Link className="cta w-auto!" href="/shop-the-look">Shop the looks</Link></div>}
          {outfits.length > 0 && <section className="mb-16"><h2 className="title-3 mb-5">Saved outfits</h2><div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-8">{outfits.map((o) => {
            const total = o.pieces.reduce((n, p) => n + (catalog.get(p.productId)?.price ?? 0), 0);
            const href = outfitUrl(o.lookId, o.pieces);
            return <article key={o.id}><a href={href} className="tile aspect-[.8] pt-5">{images[o.lookId] && <Image src={images[o.lookId]} alt={o.name} width={620} height={1330} sizes="24vw" />}</a>
              <h3 className="mt-3">{o.name}</h3><p className="text-sm text-muted leading-normal">{o.pieces.map((p) => catalog.get(p.productId)?.name).filter(Boolean).join(", ")}</p><p className="text-[.95rem] mt-1">{money(total)}</p>
              <button className="underlined text-sm! min-h-11!" onClick={() => toggleOutfit(o)}>Remove</button></article>;
          })}</div></section>}
          {items.length > 0 && <section>{outfits.length > 0 && <h2 className="title-3 mb-5">Saved pieces</h2>}<div className="grid-products">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div></section>}
        </>}
      </div>
      <RecentlyViewed />
    </>
  );
}
