"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/money";
import { searchProducts } from "@/lib/search";
import { useCatalog } from "./Catalog";
import { Dialog } from "./Dialog";
import { Icon } from "./Icon";

const TRY = ["Denim", "Sneakers", "Black", "Leather", "Sunglasses"];

export function SearchDrawer({ open, onClose: close }: { open: boolean; onClose: () => void }) {
  const catalog = useCatalog();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [pick, setPick] = useState(-1);
  const onClose = () => { setPick(-1); close(); };
  const input = useRef<HTMLInputElement>(null);
  const deferred = useDeferredValue(q);
  const hits = useMemo(() => searchProducts([...catalog.values()], deferred), [catalog, deferred]);
  const list = hits.slice(0, 6);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  const go = (href: string) => { onClose(); router.push(href); };
  return (
    <Dialog open={open} onClose={onClose} title="Search">
      <form role="search" className="sticky top-0 bg-white py-3 z-10" onSubmit={(e) => { e.preventDefault(); if (pick >= 0 && list[pick]) go(`/product/${list[pick].id}`); else if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`); }}>
        <input ref={input} className="input" type="search" placeholder="Name, colour or type" aria-label="Search products" role="combobox" aria-expanded={list.length > 0} aria-controls="search-hits" aria-autocomplete="list" aria-activedescendant={pick >= 0 ? `hit-${pick}` : undefined} autoComplete="off"
          value={q} onChange={(e) => { setQ(e.target.value); setPick(-1); }}
          onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setPick((i) => Math.max(-1, Math.min(list.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); } }} />
      </form>
      {!q.trim() && <div className="pt-3"><p className="micro mb-2">Try</p><div className="flex flex-wrap gap-x-5">{TRY.map((t) => <button key={t} className="underlined min-h-11!" onClick={() => { setQ(t); input.current?.focus(); }}>{t}</button>)}</div></div>}
      <div id="search-hits" role="listbox" aria-label="Products">
        {list.map((p, i) => (
          <Link key={p.id} id={`hit-${i}`} role="option" aria-selected={i === pick} href={`/product/${p.id}`} onClick={onClose} className="flex items-center gap-4 py-3 border-b border-line aria-selected:bg-paper hover:bg-paper">
            <span className={`tile w-16 h-[74px] flex-none ${p.category === "sunglasses" ? "fill" : "p-1.5"}`}><Image src={p.colours[0].image} alt="" width={128} height={148} sizes="64px" /></span>
            <span className="flex-1"><span className="block font-medium tracking-[-.02em]">{p.name}</span><span className="block text-sm text-muted">{p.colours[0].name}</span></span><span className="text-sm">{money(p.price)}</span>
          </Link>
        ))}
      </div>
      {q.trim() && deferred === q && (hits.length ? <button className="underlined mt-4 min-h-11!" onClick={() => go(`/search?q=${encodeURIComponent(q.trim())}`)}>See all {hits.length} {hits.length === 1 ? "result" : "results"} <Icon name="right" size={16} /></button>
        : <p className="py-8 text-muted">Nothing matches “{q}”. Try a colour, or a type such as jeans.</p>)}
    </Dialog>
  );
}
