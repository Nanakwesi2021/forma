"use client";
import type { KeyboardEvent } from "react";
import type { StorefrontProduct } from "@/lib/types";
import { stockKey, stockState } from "@/lib/pricing";
import { useShop, useUi } from "@/lib/store";
import { Icon } from "./Icon";

export const SIZE_LABEL = { apparel: "Size", waist: "Waist (inches)", eu: "Shoe size (EU)", one: "Fit" } as const;

/** Arrow keys move through a radiogroup, as screen-reader users expect. */
function roving(e: KeyboardEvent<HTMLElement>) {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault(); e.stopPropagation();
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
  const next = all[(all.indexOf(document.activeElement as HTMLElement) + d + all.length) % all.length];
  next?.focus();
  if (next?.getAttribute("aria-disabled") !== "true") next?.click();
}

export function SizePicker({ product, colourId, value, onChange, label = true }: {
  product: StorefrontProduct; colourId: string; value: string; onChange: (s: string) => void; label?: boolean;
}) {
  const name = SIZE_LABEL[product.sizeSystem];
  const first = value || product.sizes.find((s) => product.stock[stockKey(colourId, s)]) || product.sizes[0];
  return (
    <div>
      {label && <p className="micro mb-2">{name}</p>}
      <div className="sizes" role="radiogroup" aria-label={name} onKeyDown={roving}>
        {product.sizes.map((s) => {
          const out = !product.stock[stockKey(colourId, s)];
          return (
            <button key={s} type="button" role="radio" className="size" aria-checked={value === s} aria-disabled={out} tabIndex={s === first ? 0 : -1}
              aria-label={out ? `${s}, sold out` : s} style={product.sizeSystem === "one" ? { gridColumn: "span 2" } : undefined} onClick={() => !out && onChange(s)}>{s}</button>
          );
        })}
      </div>
    </div>
  );
}

export function ColourPicker({ product, value, onChange, showName = true }: { product: StorefrontProduct; value: string; onChange: (c: string) => void; showName?: boolean }) {
  const current = product.colours.find((c) => c.id === value);
  return (
    <div>
      {showName && <p className="text-sm"><span className="text-muted">Colour </span>{current?.name}{current?.preview && <span className="text-muted"> (digital colour preview)</span>}</p>}
      <div className="swatches" role="radiogroup" aria-label="Colour" onKeyDown={roving}>
        {product.colours.map((c) => (
          <button key={c.id} type="button" role="radio" className="swatch" aria-checked={c.id === value} tabIndex={c.id === value ? 0 : -1}
            aria-label={c.preview ? `${c.name}, digital colour preview` : c.name} title={c.name} onClick={() => onChange(c.id)}><i style={{ background: c.hex }} /></button>
        ))}
      </div>
    </div>
  );
}

export function StockNote({ product, colourId, size }: { product: StorefrontProduct; colourId: string; size: string }) {
  const qty = size ? product.stock[stockKey(colourId, size)] ?? 0 : null;
  const any = product.sizes.some((s) => product.stock[stockKey(colourId, s)]);
  const text = qty === null ? (any ? "Available. Choose a size." : "Sold out in this colour") : { in: "In stock", low: `Only ${qty} left`, out: "Sold out" }[stockState(qty)];
  return <p className="text-sm text-muted" aria-live="polite">{text}</p>;
}

export function WishButton({ id, name, className = "round" }: { id: string; name: string; className?: string }) {
  const on = useShop((s) => s.wishlist.includes(id));
  const toggle = useShop((s) => s.toggleWish);
  const say = useUi((s) => s.say);
  return (
    <button type="button" className={className} aria-pressed={on} aria-label={`${on ? "Remove" : "Save"} ${name} ${on ? "from" : "to"} wishlist`}
      onClick={(e) => { e.preventDefault(); toggle(id); say(on ? "Removed from wishlist" : "Saved to wishlist"); }}>
      <Icon name="heart" size={19} fill={on} />
    </button>
  );
}

/** Adds to the bag, respecting what is already in it, and opens the bag drawer. */
export function useAddToBag() {
  const add = useShop((s) => s.add);
  const { open, say } = useUi.getState();
  return (items: { product: StorefrontProduct; colourId: string; size: string; qty?: number }[], openBag = true) => {
    const bag = useShop.getState().bag, wanted = new Map<string, number>(); // the same piece can appear twice in one outfit
    for (const i of items) {
      const key = `${i.product.id}|${i.colourId}|${i.size}`, asked = (wanted.get(key) ?? 0) + (i.qty ?? 1);
      wanted.set(key, asked);
      const have = bag.find((l) => l.productId === i.product.id && l.colourId === i.colourId && l.size === i.size)?.qty ?? 0;
      const left = i.product.stock[stockKey(i.colourId, i.size)] ?? 0;
      if (have + asked > left) { say(left ? `Only ${left} of ${i.product.name} in ${i.size} available, and ${have} already in your bag` : `${i.product.name} in ${i.size} is sold out`); return false; }
    }
    add(items.map((i) => ({ productId: i.product.id, colourId: i.colourId, size: i.size, qty: i.qty ?? 1 })));
    if (openBag) open("bag");
    return true;
  };
}
