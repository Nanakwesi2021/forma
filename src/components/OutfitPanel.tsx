"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { StorefrontLook, StorefrontProduct } from "@/lib/types";
import { money } from "@/lib/money";
import { outfitUrl } from "@/lib/outfits";
import { stockKey, stockState } from "@/lib/pricing";
import { useShop, useUi } from "@/lib/store";
import { useCatalog } from "./Catalog";
import { Dialog } from "./Dialog";
import { SIZE_LABEL, useAddToBag } from "./Pickers";
import { Icon } from "./Icon";

export interface Piece { slot: string; original: string; productId: string; colourId: string; size: string; removed: boolean }

export function piecesFor(look: StorefrontLook, catalog: Map<string, StorefrontProduct>): Piece[] {
  return look.hotspots.flatMap((h) => {
    const p = catalog.get(h.productId);
    return p ? [{ slot: h.id, original: p.id, productId: p.id, colourId: p.colours[0].id, size: p.sizes.length === 1 ? p.sizes[0] : "", removed: false }] : [];
  });
}
/** Pieces that can stand in for each other */
const ROLE: Record<string, string> = { shirts: "top", tshirts: "top", sweatshirts: "top", jackets: "top", trousers: "bottom", jeans: "bottom", sneakers: "shoes", loafers: "shoes" };
const roleOf = (p: StorefrontProduct) => ROLE[p.category] ?? p.category;

export function OutfitPanel({ look, pieces, onChange, hot, onHot, visible }: {
  look: StorefrontLook; pieces: Piece[]; onChange: (next: Piece[]) => void; hot: string | null; onHot: (slot: string | null) => void; visible: boolean;
}) {
  const catalog = useCatalog();
  const add = useAddToBag();
  const say = useUi((s) => s.say);
  const toggleOutfit = useShop((s) => s.toggleOutfit);
  const [replacing, setReplacing] = useState<Piece | null>(null);
  const [missingFor, setMissingFor] = useState(""), missing = missingFor === look.id;
  const [sheet, setSheet] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; h: number; open: boolean; moved: boolean } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 850px)");
    const on = () => { setNarrow(mq.matches); if (!mq.matches) setSheet(false); };
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    if (!sheet) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) setSheet(false);
      if (e.key !== "Tab" || !panel.current || document.querySelector("dialog[open]")) return;
      const f = [...panel.current.querySelectorAll<HTMLElement>("a,button:not(:disabled),select")];
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge || !panel.current.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0])?.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [sheet]);

  const kept = pieces.filter((p) => !p.removed && catalog.has(p.productId));
  const sized = kept.filter((p) => p.size);
  const total = kept.reduce((n, p) => n + (catalog.get(p.productId)?.price ?? 0), 0);
  const patch = (slot: string, change: Partial<Piece>) => onChange(pieces.map((p) => (p.slot === slot ? { ...p, ...change } : p)));
  const outfitId = `${look.id}:${kept.map((p) => `${p.productId}.${p.colourId}`).join(",")}`;
  const saved = useShop((s) => s.outfits.some((o) => o.id === outfitId));

  const addPieces = (list: Piece[]) => {
    if (list.some((p) => !p.size)) { setMissingFor(look.id); say("Choose a size for each piece first"); return; }
    if (add(list.map((p) => ({ product: catalog.get(p.productId)!, colourId: p.colourId, size: p.size })))) setSheet(false);
  };
  const share = async () => {
    const url = location.origin + outfitUrl(look.id, kept);
    if (navigator.share && narrow) { await navigator.share({ title: `${look.name} | FORMA`, url }).catch(() => undefined); return; }
    try { await navigator.clipboard.writeText(url); say("Outfit link copied"); } catch { window.prompt("Copy this outfit link", url); }
  };

  const down = (e: PointerEvent) => { if (narrow) { drag.current = { y: e.clientY, h: panel.current!.offsetHeight, open: sheet, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); } };
  const move = (e: PointerEvent) => {
    const d = drag.current, el = panel.current;
    if (!d || !el) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 5) { d.moved = true; el.dataset.dragging = "true"; }
    if (d.moved) el.style.translate = `0 ${Math.min(d.h - 76, Math.max(0, (d.open ? 0 : d.h - 76) + dy))}px`;
  };
  const up = (e: PointerEvent) => {
    const d = drag.current, el = panel.current;
    drag.current = null;
    if (!d || !el) return;
    delete el.dataset.dragging; el.style.translate = "";
    if (d.moved) { const dy = e.clientY - d.y; if (Math.abs(dy) > 50) setSheet(dy < 0); }
    else setSheet(!d.open);
  };
  const head = <><h2 className="title-3">In this look</h2><span className="micro flex items-center gap-3">{kept.length} {kept.length === 1 ? "piece" : "pieces"}{narrow && <><b className="text-ink font-medium text-sm normal-case tracking-normal">{money(total)}</b><Icon name="up" size={16} className={sheet ? "rotate-180" : ""} /></>}</span></>;

  return (
    <>
      <div className="sheet-scrim" data-on={sheet} onClick={() => setSheet(false)} />
      <aside ref={panel} className="panel" aria-label="In this look" data-sheet={sheet ? "open" : "closed"} data-visible={visible || sheet} role={sheet ? "dialog" : undefined} aria-modal={sheet || undefined}>
        {narrow
          ? <button className="panel-head" aria-expanded={sheet} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={(e) => { if (e.detail === 0) setSheet(!sheet); }}>{head}</button>
          : <div className="panel-head">{head}</div>}
        <div className="panel-list" key={look.id} inert={narrow && !sheet}>
          {pieces.map((piece, i) => {
            const p = catalog.get(piece.productId);
            if (!p) return null;
            const colour = p.colours.find((c) => c.id === piece.colourId) ?? p.colours[0];
            const n = piece.size ? p.stock[stockKey(piece.colourId, piece.size)] ?? 0 : null;
            if (piece.removed) return (
              <div key={piece.slot} className="flex justify-between items-center border-t border-line py-2 text-sm text-muted">
                <span>{p.name} removed</span><button className="underlined min-h-[44px]! text-ink" onClick={() => patch(piece.slot, { removed: false })}>Put back</button>
              </div>
            );
            return (
              <div key={piece.slot} className="piece soft-in" style={{ "--i": i } as React.CSSProperties} data-hot={hot === piece.slot} onMouseEnter={() => onHot(piece.slot)} onMouseLeave={() => onHot(null)}>
                <Link href={`/product/${p.id}`} className={`tile ${p.category === "sunglasses" ? "fill p-0!" : ""}`} aria-label={`View ${p.name}`}>
                  <span className={`num ${p.category === "sunglasses" ? "text-white" : ""}`} aria-hidden>{i + 1}</span>
                  <Image src={colour.image} alt="" width={224} height={260} sizes="112px" />
                </Link>
                <div className="min-w-0 flex flex-col">
                  <div className="flex justify-between gap-1 -mr-3 -mt-3">
                    <Link href={`/product/${p.id}`} className="font-medium tracking-[-.02em] leading-tight pt-3">{p.name}</Link>
                    <span className="flex -mr-1">
                      <button className="icon-btn min-w-9!" aria-label={`Replace ${p.name}`} title="Replace" onClick={() => setReplacing(piece)}><Icon name="swap" size={17} /></button>
                      <button className="icon-btn min-w-9!" aria-label={`Remove ${p.name}`} title="Remove" onClick={() => patch(piece.slot, { removed: true })}><Icon name="close" size={16} /></button>
                    </span>
                  </div>
                  <p className="text-[.82rem] text-muted -mt-2">{colour.name}</p>
                  <div className="flex items-center justify-between gap-2 mt-auto pt-2.5">
                    <span className="text-[.92rem]">{money(p.price)}</span>
                    {p.sizes.length === 1 ? <span className="text-[.82rem] text-muted">One size</span> :
                      <select className="piece-size" aria-label={`${SIZE_LABEL[p.sizeSystem]} for ${p.name}`} aria-invalid={missing && !piece.size} value={piece.size} onChange={(e) => patch(piece.slot, { size: e.target.value })}>
                        <option value="">Size</option>
                        {p.sizes.map((s) => { const left = p.stock[stockKey(piece.colourId, s)] ?? 0; return <option key={s} value={s} disabled={!left}>{s}{left ? "" : " (sold out)"}</option>; })}
                      </select>}
                  </div>
                  {n !== null && stockState(n) === "low" && <p className="text-[.78rem] text-muted mt-1.5">Only {n} left</p>}
                  {piece.productId !== piece.original && <button className="underlined text-[.8rem]! self-start" onClick={() => { const o = catalog.get(piece.original)!; patch(piece.slot, { productId: o.id, colourId: o.colours[0].id, size: o.sizes.length === 1 ? o.sizes[0] : "" }); }}>Swap back to {catalog.get(piece.original)?.name}</button>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="panel-foot" inert={narrow && !sheet}>
          <div className="flex justify-between items-baseline mb-4"><span className="tracking-[-.02em]">Complete the look</span><strong className="font-medium text-lg" aria-live="polite">{money(total)}</strong></div>
          <button className="cta" disabled={!kept.length} onClick={() => addPieces(kept)}>{kept.length === pieces.length ? "Add full look to bag" : `Add ${kept.length} ${kept.length === 1 ? "piece" : "pieces"} to bag`}<Icon name="right" size={18} className="go" /></button>
          <div className="flex justify-between flex-wrap gap-x-4 mt-2">
            <button className="underlined min-h-[44px]! disabled:text-muted disabled:after:hidden" disabled={!sized.length || sized.length === kept.length} onClick={() => addPieces(sized)}>Add selected ({sized.length})</button>
            <span className="flex gap-5">
              <button className="underlined min-h-[44px]!" aria-pressed={saved} disabled={!kept.length} onClick={() => { toggleOutfit({ id: outfitId, lookId: look.id, name: look.name, pieces: kept.map(({ slot, productId, colourId }) => ({ slot, productId, colourId })) }); say(saved ? "Outfit removed" : "Outfit saved to your wishlist"); }}>{saved ? "Saved" : "Save"}</button>
              <button className="underlined min-h-[44px]!" disabled={!kept.length} onClick={share}>Share</button>
            </span>
          </div>
        </div>
      </aside>
      <Dialog open={!!replacing} onClose={() => setReplacing(null)} title={`Replace ${replacing ? catalog.get(replacing.productId)?.name : ""}`}>
        {replacing && (() => {
          const from = catalog.get(replacing.productId)!;
          const options = [...catalog.values()].filter((p) => roleOf(p) === roleOf(from) && p.id !== from.id);
          if (!options.length) return <p className="py-10 text-muted">There is nothing to swap this with yet.</p>;
          return <div className="grid grid-cols-2 gap-x-3 gap-y-6 pt-4">{options.map((p) => (
            <button key={p.id} className="text-left group" onClick={() => { patch(replacing.slot, { productId: p.id, colourId: p.colours[0].id, size: p.sizes.length === 1 ? p.sizes[0] : "" }); setReplacing(null); say(`Swapped in ${p.name}`); }}>
              <span className="tile aspect-[.9] p-4"><Image src={p.colours[0].image} alt="" width={300} height={330} sizes="200px" /></span>
              <span className="block mt-2 font-medium tracking-[-.02em]">{p.name}</span><span className="block text-sm text-muted">{p.colours[0].name}, {money(p.price)}</span>
            </button>))}</div>;
        })()}
      </Dialog>
    </>
  );
}
