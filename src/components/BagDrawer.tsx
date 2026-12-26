"use client";
import Image from "next/image";
import Link from "next/link";
import { money } from "@/lib/money";
import { lineKey, stockKey, subtotalOf } from "@/lib/pricing";
import type { BagLine, StorefrontProduct } from "@/lib/types";
import { useShop } from "@/lib/store";
import { useCatalog } from "./Catalog";
import { Dialog } from "./Dialog";
import { Icon } from "./Icon";

export type ResolvedLine = BagLine & { key: string; product: StorefrontProduct; price: number; image: string; colour: string; left: number };
/** Joins stored bag lines to live catalogue data. Lines whose product has gone are skipped. */
export function useBagLines(): ResolvedLine[] {
  const catalog = useCatalog();
  return useShop((s) => s.bag).flatMap((l) => {
    const product = catalog.get(l.productId), c = product?.colours.find((x) => x.id === l.colourId);
    return product && c ? [{ ...l, key: lineKey(l), product, price: product.price, image: c.image, colour: c.name, left: product.stock[stockKey(l.colourId, l.size)] ?? 0 }] : [];
  });
}

export function BagRow({ line }: { line: ResolvedLine }) {
  const { setQty, remove } = useShop.getState();
  const { product: p } = line;
  return (
    <div className="flex gap-4 py-5 border-b border-line">
      <Link href={`/product/${p.id}`} className={`tile w-[92px] h-[108px] flex-none ${p.category === "sunglasses" ? "fill" : "p-2"}`} aria-label={p.name}><Image src={line.image} alt="" width={184} height={216} sizes="92px" /></Link>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex justify-between"><Link href={`/product/${p.id}`} className="font-medium tracking-[-.02em]">{p.name}</Link>
          <button className="icon-btn -mt-3 -mr-3" aria-label={`Remove ${p.name}`} onClick={() => remove(line.key)}><Icon name="close" size={17} /></button></div>
        <p className="text-[.85rem] text-muted -mt-1">{line.colour}, {p.sizeSystem === "eu" ? "EU " : ""}{line.size}</p>
        {line.qty > line.left && <p className="text-[.85rem] text-alert mt-1">{line.left ? `Only ${line.left} left` : "Sold out. Remove it to check out."}</p>}
        <div className="flex justify-between items-center mt-auto">
          <div className="flex items-center -ml-3">
            <button className="icon-btn" aria-label={`Decrease quantity of ${p.name}`} onClick={() => setQty(line.key, line.qty - 1)}><Icon name="minus" size={15} /></button>
            <span className="min-w-5 text-center tabular-nums" aria-live="polite">{line.qty}</span>
            <button className="icon-btn disabled:opacity-30" aria-label={`Increase quantity of ${p.name}`} disabled={line.qty >= line.left} onClick={() => setQty(line.key, line.qty + 1)}><Icon name="plus" size={15} /></button>
          </div>
          <span className="font-medium">{money(p.price * line.qty)}</span>
        </div>
      </div>
    </div>
  );
}

export function BagDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lines = useBagLines();
  return (
    <Dialog open={open} onClose={onClose} title="Shopping bag" foot={lines.length > 0 && <>
      <div className="flex justify-between text-lg mb-1"><span>Subtotal</span><strong className="font-medium">{money(subtotalOf(lines))}</strong></div>
      <p className="text-sm text-muted mb-4">Delivery and discounts are worked out at checkout.</p>
      <Link href="/checkout" className="cta" onClick={onClose}>Checkout <Icon name="right" size={18} className="go" /></Link>
      <Link href="/bag" className="underlined mt-3" onClick={onClose}>View full bag</Link>
    </>}>
      {lines.length ? lines.map((l) => <BagRow key={l.key} line={l} />) : (
        <div className="grid gap-6 py-[14vh]"><p className="display-2">Your bag is empty.</p><Link href="/shop-the-look" className="cta" onClick={onClose}>Shop the looks</Link><Link href="/new" className="underlined justify-self-start" onClick={onClose}>See new arrivals</Link></div>
      )}
    </Dialog>
  );
}
