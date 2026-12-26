"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import type { StorefrontProduct } from "@/lib/types";
import { money } from "@/lib/money";
import { colourFamily, filterProducts, SORTS, type Filters } from "@/lib/search";
import { Dialog } from "./Dialog";
import { Icon } from "./Icon";
import { ProductCard } from "./ProductCard";

const DOTS: Record<string, string> = { Black: "#151514", White: "#fff", Grey: "#a5a5a3", Brown: "#5a3a2c", Red: "#6b1a2c", Beige: "#d9c9ae", Green: "#4c5a35", Blue: "#34508c" };

export function Listing(props: { products: StorefrontProduct[]; categoryNames: Record<string, string>; empty?: string }) {
  return <Suspense fallback={<Grid products={props.products} />}><Inner {...props} /></Suspense>;
}
const Grid = ({ products }: { products: StorefrontProduct[] }) => <div className="grid-products">{products.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 4} />)}</div>;

function Inner({ products, categoryNames, empty = "Nothing here yet." }: { products: StorefrontProduct[]; categoryNames: Record<string, string>; empty?: string }) {
  const path = usePathname(), params = useSearchParams();
  const [open, setOpen] = useState(false);
  const list = (k: string) => params.get(k)?.split(",").filter(Boolean) ?? [];
  const amount = (k: string) => (params.get(k) && Number.isFinite(Number(params.get(k))) ? Number(params.get(k)) * 100 : null);
  const f: Filters = { category: list("type"), colour: list("colour"), size: list("size"), min: amount("min"), max: amount("max"), sort: params.get("sort") ?? "featured", inStock: params.get("stock") === "1" };
  const facets = useMemo(() => ({
    category: [...new Set(products.map((p) => p.category))],
    colour: [...new Set(products.flatMap((p) => p.colours.map((c) => colourFamily(c.hex))))].sort(),
    size: [...new Set(products.flatMap((p) => p.sizes))],
    low: Math.min(...products.map((p) => p.price)) / 100, high: Math.max(...products.map((p) => p.price)) / 100,
  }), [products]);
  const shown = useMemo(() => filterProducts(products, f), [products, params]); // eslint-disable-line react-hooks/exhaustive-deps

  const write = (change: Record<string, string>) => {
    const q = new URLSearchParams(params);
    for (const [k, v] of Object.entries(change)) if (v) q.set(k, v); else q.delete(k);
    window.history.replaceState(null, "", q.size ? `${path}?${q}` : path);
  };
  const toggle = (key: string, have: string[], v: string) => write({ [key]: (have.includes(v) ? have.filter((x) => x !== v) : [...have, v]).join(",") });
  const clear = () => write({ type: "", colour: "", size: "", min: "", max: "", stock: "" });
  const count = f.category.length + f.colour.length + f.size.length + (f.min !== null ? 1 : 0) + (f.max !== null ? 1 : 0) + (f.inStock ? 1 : 0);
  const chips: [string, () => void][] = [
    ...f.category.map((v): [string, () => void] => [categoryNames[v] ?? v, () => toggle("type", f.category, v)]),
    ...f.colour.map((v): [string, () => void] => [v, () => toggle("colour", f.colour, v)]),
    ...f.size.map((v): [string, () => void] => [`Size ${v}`, () => toggle("size", f.size, v)]),
    ...(f.min !== null ? [[`From ${money(f.min)}`, () => write({ min: "" })] as [string, () => void]] : []),
    ...(f.max !== null ? [[`Up to ${money(f.max)}`, () => write({ max: "" })] as [string, () => void]] : []),
    ...(f.inStock ? [["In stock", () => write({ stock: "" })] as [string, () => void]] : []),
  ];
  if (!products.length) return <p className="py-24 text-lg text-muted">{empty}</p>;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 mb-6">
        <button className="flex items-center gap-2.5 min-h-11 text-[.925rem] font-medium" onClick={() => setOpen(true)}><Icon name="filter" size={19} />Filter{count > 0 && ` (${count})`}</button>
        {chips.map(([label, off]) => <button key={label} className="flex items-center gap-1.5 min-h-11 text-sm text-muted hover:text-ink" aria-label={`Remove filter ${label}`} onClick={off}>{label}<Icon name="close" size={13} /></button>)}
        <label className="ml-auto flex items-center gap-2 text-[.925rem] min-h-11"><span className="text-muted max-sm:sr-only">Sort</span>
          <select className="bg-transparent font-medium min-h-11" value={f.sort} onChange={(e) => write({ sort: e.target.value === "featured" ? "" : e.target.value })}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>
      <p className="sr-only" aria-live="polite">{shown.length} {shown.length === 1 ? "product" : "products"}</p>
      {shown.length ? <Grid products={shown} /> : <div className="py-20 grid gap-5 justify-items-start"><p className="display-2">Nothing matches those filters.</p><button className="underlined" onClick={clear}>Clear filters</button></div>}
      <Dialog open={open} onClose={() => setOpen(false)} title="Filter" foot={<div className="flex gap-2"><button className="cta cta-line" onClick={clear} disabled={!count}>Clear</button><button className="cta" onClick={() => setOpen(false)}>Show {shown.length}</button></div>}>
        {facets.category.length > 1 && <Group title="Type"><div className="grid grid-cols-2">{facets.category.map((c) => <Check key={c} on={f.category.includes(c)} label={categoryNames[c] ?? c} onChange={() => toggle("type", f.category, c)} />)}</div></Group>}
        <Group title="Colour"><div className="grid grid-cols-2">{facets.colour.map((c) => <Check key={c} on={f.colour.includes(c)} label={c} dot={DOTS[c]} onChange={() => toggle("colour", f.colour, c)} />)}</div></Group>
        <Group title="Size"><div className="sizes">{facets.size.map((s) => <label key={s} className="size has-focus-visible:outline-2 outline-offset-2" aria-checked={f.size.includes(s)}><input type="checkbox" className="sr-only" checked={f.size.includes(s)} onChange={() => toggle("size", f.size, s)} />{s}</label>)}</div></Group>
        <Group title="Price (GH₵)"><div className="grid grid-cols-2 gap-3">
          <Price key={`min${f.min}`} label="From" value={f.min} hint={facets.low} onSet={(v) => write({ min: v })} /><Price key={`max${f.max}`} label="To" value={f.max} hint={facets.high} onSet={(v) => write({ max: v })} /></div></Group>
        <div className="py-3"><Check on={f.inStock} label="In stock only" onChange={() => write({ stock: f.inStock ? "" : "1" })} /></div>
      </Dialog>
    </>
  );
}
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset className="pb-5 border-b border-line"><legend className="micro pt-5 pb-3">{title}</legend>{children}</fieldset>;
}
function Check({ on, label, dot, onChange }: { on: boolean; label: string; dot?: string; onChange: () => void }) {
  return <label className="flex items-center gap-3 min-h-11 text-[.95rem]"><input type="checkbox" className="size-[18px] accent-ink" checked={on} onChange={onChange} />{dot && <i className="size-4 rounded-full shadow-[inset_0_0_0_1px_#0003]" style={{ background: dot }} />}{label}</label>;
}
function Price({ label, value, hint, onSet }: { label: string; value: number | null; hint: number; onSet: (v: string) => void }) {
  return <label className="field">{label}<input type="number" min={0} inputMode="numeric" placeholder={String(hint)} defaultValue={value === null ? "" : value / 100} onBlur={(e) => onSet(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onSet(e.currentTarget.value); }} /></label>;
}
