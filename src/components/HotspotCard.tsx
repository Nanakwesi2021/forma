"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Hotspot, StorefrontProduct } from "@/lib/types";
import { money } from "@/lib/money";
import { ColourPicker, SizePicker, StockNote, useAddToBag, WishButton } from "./Pickers";
import { Icon } from "./Icon";

export function HotspotCard({ hotspot, product, style, onClose }: { hotspot: Hotspot; product: StorefrontProduct; style: React.CSSProperties; onClose: () => void }) {
  const [colour, setColour] = useState(product.colours[0].id);
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : "");
  const ref = useRef<HTMLDivElement>(null);
  const add = useAddToBag();
  const shown = product.colours.find((c) => c.id === colour) ?? product.colours[0];
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={ref} className="hot-card outline-none" style={style} role="dialog" aria-label={product.name} tabIndex={-1}
      onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <div className="flex gap-4">
        <div className={`tile w-[92px] h-[108px] flex-none ${product.category === "sunglasses" ? "fill" : "p-2"}`}><Image src={shown.image} alt="" width={184} height={216} /></div>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start">
            <h3 className="text-[1.05rem] tracking-[-.03em] pt-1">{product.name}</h3>
            <button className="icon-btn -mt-2.5 -mr-2.5" aria-label="Close preview" onClick={onClose}><Icon name="close" size={18} /></button>
          </div>
          <p className="text-[.95rem]">{money(product.price)}</p>
          {hotspot.match === "closest" && <p className="text-[.8rem] text-muted mt-1.5 leading-snug">Closest match to the piece worn</p>}
        </div>
      </div>
      <div className="mt-3"><ColourPicker product={product} value={colour} onChange={(c) => { setColour(c); if (product.sizes.length > 1) setSize(""); }} /></div>
      <div className="mt-2"><SizePicker product={product} colourId={colour} value={size} onChange={setSize} /></div>
      <div className="mt-2"><StockNote product={product} colourId={colour} size={size} /></div>
      <div className="flex gap-2 mt-3">
        <button className="cta min-h-[48px]!" disabled={!size} onClick={() => { if (add([{ product, colourId: colour, size }])) onClose(); }}>{size ? "Add to bag" : "Select a size"}</button>
        <WishButton id={product.id} name={product.name} className="round w-12! h-12! rounded-none!" />
      </div>
      <Link className="underlined mt-3" href={`/product/${product.id}`}>View details <Icon name="right" size={16} /></Link>
    </div>
  );
}
