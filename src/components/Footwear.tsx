"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StorefrontProduct } from "@/lib/types";
import { money } from "@/lib/money";
import { clamp, keyframe, mod, wrapDistance } from "@/lib/orbit";
import { useUi } from "@/lib/store";
import { Icon } from "./Icon";
import { ColourPicker, SizePicker, StockNote, useAddToBag, WishButton } from "./Pickers";
import { Dialog } from "./Dialog";
import { useCarousel } from "./useCarousel";

const pad = (n: number) => String(n).padStart(2, "0");
/** The arc: position (% of stage), scale and tilt at -3 to +3 places from the selected shoe. */
const WIDE = { x: [17, 25, 35.5, 52, 72.5, 92, 107], y: [116, 91, 64, 38, 21, 21, 31], s: [0.28, 0.36, 0.6, 1, 0.56, 0.27, 0.16], r: [-38, -30, -14, 0, 9, 24, 34] };
const TALL = { x: [-26, -2, 20, 52, 84, 104, 124], y: [104, 92, 78, 44, 16, 9, 6], s: [0.24, 0.34, 0.5, 1, 0.46, 0.26, 0.18], r: [-32, -24, -13, 0, 10, 20, 28] };
type Path = typeof WIDE;
const at = (path: Path, d: number) => ({ x: keyframe(path.x, d, -3), y: keyframe(path.y, d, -3), s: keyframe(path.s, d, -3), r: keyframe(path.r, d, -3) });

export function Footwear({ products }: { products: StorefrontProduct[] }) {
  const n = products.length;
  const orbit = useRef<HTMLDivElement>(null);
  const shoes = useRef<(HTMLDivElement | null)[]>([]);
  const arc = useRef<SVGPathElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState<Record<string, { colour?: string; size?: string }>>({});
  const [explore, setExplore] = useState(false);
  const [inView, setInView] = useState(false);
  const add = useAddToBag();

  const render = useCallback((pos: number) => {
    const el = orbit.current;
    if (!el) return;
    const w = el.clientWidth, h = el.clientHeight, tall = w <= 850, path = tall ? TALL : WIDE;
    el.style.setProperty("--shoe-w", tall ? `${Math.min(w * 0.74, 460)}px` : `${Math.min(w * 0.35, h * 0.86)}px`);
    shoes.current.forEach((shoe, i) => {
      if (!shoe || i >= n) return;
      const d = wrapDistance(i, pos, n), p = at(path, d);
      const alpha = clamp((Math.min(3, n / 2) - Math.abs(d)) / 0.45, 0, 1);
      shoe.style.transform = `translate3d(${((p.x / 100) * w).toFixed(2)}px, ${((p.y / 100) * h).toFixed(2)}px, 0) rotate(${p.r.toFixed(2)}deg) scale(${p.s.toFixed(4)})`;
      shoe.style.opacity = alpha.toFixed(3);
      shoe.style.visibility = alpha < 0.01 ? "hidden" : "visible";
      shoe.style.zIndex = String(Math.round(p.s * 10));
    });
    let line = "";
    for (let d = -3; d <= 3.001; d += 0.2) { const p = at(path, d); line += `${line ? "L" : "M"}${((p.x / 100) * w).toFixed(1)} ${((p.y / 100) * h).toFixed(1)}`; }
    arc.current?.setAttribute("d", line);
    dial.current?.style.setProperty("--turn", `${(-pos * 45).toFixed(1)}px`);
  }, [n]);

  const width = () => orbit.current?.clientWidth ?? 1000;
  const { active, dragging, step, goTo, wasDragged, bind } = useCarousel({ count: n, pixelsPerItem: () => width() * (width() <= 850 ? 0.46 : 0.2), render, duration: 0.85 });
  const wheel = useDialDrag(step);

  const p = products[active] ?? products[0];
  const picked = choice[p.id] ?? {};
  const colour = picked.colour ?? p.colours[0].id, size = picked.size ?? "";
  const pick = (id: string, c: { colour?: string; size?: string }) => setChoice((s) => ({ ...s, [id]: { ...s[id], ...c } }));
  const imageOf = (q: StorefrontProduct) => q.colours.find((c) => c.id === choice[q.id]?.colour) ?? q.colours[0];

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.5), { threshold: [0, 0.5] });
    io.observe(orbit.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, select, textarea, [role=radiogroup], [role=slider]")) return;
      // the full-screen explorer shares this carousel, so one listener serves both
      if (!explore && (!inView || document.querySelector('dialog[open], [data-sheet="open"]'))) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [inView, explore, step]);

  return (
    <section className="footwear" id="footwear" aria-label="Footwear">
      <div className="shoe-copy">
        <p className="micro tabular-nums">{pad(active + 1)} / {pad(n)}</p>
        <div key={p.id} className="soft-in">
          <h2>{p.name}</h2>
          <p className="text-lg font-medium mb-3">{money(p.price)}</p>
          <button className="underlined" onClick={() => setExplore(true)}>View details <Icon name="right" size={16} /></button>
        </div>
      </div>
      <div ref={orbit} className="orbit" data-dragging={dragging} aria-roledescription="carousel" aria-label={`${n} shoes`} {...bind}>
        <svg className="arc" aria-hidden><path ref={arc} fill="none" stroke="#d5d5d0" strokeWidth="1" /></svg>
        {products.map((q, i) => (
          <div key={q.id} ref={(el) => { shoes.current[i] = el; }} className="shoe" style={{ opacity: 0 }}>
            <span className="cast" />
            <Image src={imageOf(q).image} alt={i === active ? `${q.name} in ${imageOf(q).name}` : ""} width={720} height={460} sizes="(max-width: 850px) 74vw, 36vw" quality={82} draggable={false} />
            <button className="absolute inset-0" tabIndex={i === active ? 0 : -1} aria-hidden={i !== active} aria-label={`Explore ${q.name}`} onClick={() => { if (wasDragged()) return; if (i === active) setExplore(true); else goTo(i); }} />
          </div>
        ))}
      </div>
      <div className="dial-wrap">
        <button className="icon-btn" aria-label="Previous shoe" onClick={() => step(-1)}><Icon name="left" size={19} /></button>
        <div className="relative">
          <span className="dial-notch" aria-hidden />
          <div ref={dial} className="dial" role="slider" tabIndex={0} aria-label="Spin the wheel to change shoe" aria-valuemin={1} aria-valuemax={n} aria-valuenow={active + 1} aria-valuetext={p.name} {...wheel}
            onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } }} />
          <div className="dial-labels" aria-hidden><span>01</span><span>Drag the wheel</span><span>{pad(n)}</span></div>
        </div>
        <button className="icon-btn" aria-label="Next shoe" onClick={() => step(1)}><Icon name="right" size={19} /></button>
      </div>
      <div className="shoe-buy">
        <ColourPicker product={p} value={colour} onChange={(c) => pick(p.id, { colour: c, size: "" })} />
        <div className="mt-3"><SizePicker product={p} colourId={colour} value={size} onChange={(s) => pick(p.id, { size: s })} /></div>
        <div className="flex gap-2 mt-3">
          <button className="cta" disabled={!size} onClick={() => add([{ product: p, colourId: colour, size }])}>{size ? "Add to bag" : "Select a size"}</button>
          <WishButton id={p.id} name={p.name} className="round w-[54px]! h-[54px]! rounded-none!" />
        </div>
      </div>
      <Dialog variant="fullscreen" open={explore} onClose={() => setExplore(false)} title={`Explore ${p.name}`}>
        <Explorer products={products} active={active} imageOf={imageOf} colour={colour} size={size} onPick={(c) => pick(p.id, c)} onStep={step} onGo={goTo} onClose={() => setExplore(false)} />
      </Dialog>
    </section>
  );
}

/** Each 70px of wheel travel turns to the next shoe. */
function useDialDrag(step: (d: number) => void) {
  const drag = useRef<{ x: number } | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => { drag.current = { x: e.clientX }; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) >= 70) { step(dx < 0 ? 1 : -1); d.x = e.clientX; }
    },
    onPointerUp: () => { drag.current = null; },
    onPointerCancel: () => { drag.current = null; },
  };
}

function Explorer({ products, active, imageOf, colour, size, onPick, onStep, onGo, onClose }: {
  products: StorefrontProduct[]; active: number; imageOf: (p: StorefrontProduct) => { id: string; image: string; name: string };
  colour: string; size: string; onPick: (c: { colour?: string; size?: string }) => void; onStep: (d: number) => void; onGo: (i: number) => void; onClose: () => void;
}) {
  const p = products[active], n = products.length, add = useAddToBag();
  const img = imageOf(p).image;
  // the outgoing shoe blurs away under the incoming one
  const [layers, setLayers] = useState({ now: img, was: "", index: active, dir: 1 });
  if (layers.now !== img) {
    const d = wrapDistance(active, layers.index, n);
    setLayers({ now: img, was: layers.now, index: active, dir: d < 0 ? -1 : 1 });
  }
  const start = useRef<number | null>(null);
  const order = useMemo(() => products.map((_, i) => i), [products]);
  return (
    <div className="explorer" style={{ "--dir": layers.dir } as React.CSSProperties}>
      <button className="absolute z-10 top-4 right-[var(--gap)] flex items-center gap-2 min-h-11 text-sm font-medium" onClick={onClose}>Close <Icon name="close" size={18} /></button>
      <div className="min-w-0">
        <div className="stagebox" onPointerDown={(e) => { start.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerUp={(e) => { const dx = start.current === null ? 0 : e.clientX - start.current; start.current = null; if (Math.abs(dx) > 40) onStep(dx < 0 ? 1 : -1); }}>
          {layers.was && <div key={`out-${layers.was}`} className="morph out" aria-hidden><Image src={layers.was} alt="" width={720} height={460} sizes="60vw" quality={82} draggable={false} /></div>}
          <div key={layers.now} className="morph in"><Image src={layers.now} alt={`${p.name} in ${imageOf(p).name}`} width={720} height={460} sizes="60vw" quality={82} draggable={false} /></div>
          <span className="absolute left-[20%] right-[20%] bottom-[7%] h-[7%] bg-[radial-gradient(50%_50%,#0f0c0855,#0000)] -z-10" aria-hidden />
        </div>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4 mt-6">
          <div className="flex gap-2 overflow-x-auto p-0.5">{order.map((i) => <button key={products[i].id} className="thumb" aria-label={`Show ${products[i].name}`} aria-current={i === active} onClick={() => onGo(i)}><Image src={imageOf(products[i]).image} alt="" width={140} height={90} sizes="78px" /></button>)}</div>
          <div className="flex items-center gap-4">
            <button className="round" aria-label="Previous shoe" onClick={() => onStep(-1)}><Icon name="left" size={18} /></button>
            <span className="micro tabular-nums">{pad(mod(active, n) + 1)} / {pad(n)}</span>
            <button className="round" aria-label="Next shoe" onClick={() => onStep(1)}><Icon name="right" size={18} /></button>
          </div>
        </div>
      </div>
      <div className="max-w-[440px] w-full">
        <div key={p.id} className="soft-in">
          <h2 className="text-[clamp(2rem,3.4vw,3.6rem)] font-bold uppercase leading-[.92]">{p.name}</h2>
          <p className="text-lg font-medium mt-3">{money(p.price)}</p>
          <p className="text-muted mt-2 mb-4 leading-normal">{p.description}</p>
        </div>
        <ColourPicker product={p} value={colour} onChange={(c) => onPick({ colour: c, size: "" })} />
        <div className="mt-4"><SizePicker product={p} colourId={colour} value={size} onChange={(s) => onPick({ size: s })} /></div>
        <div className="my-2.5"><StockNote product={p} colourId={colour} size={size} /></div>
        <div className="flex gap-2">
          <button className="cta" disabled={!size} onClick={() => { if (add([{ product: p, colourId: colour, size }], false)) { onClose(); setTimeout(() => useUi.getState().open("bag"), 60); } }}>{size ? "Add to bag" : "Select a size"}</button>
          <WishButton id={p.id} name={p.name} className="round w-[54px]! h-[54px]! rounded-none!" />
        </div>
        <Link href={`/product/${p.id}`} className="underlined mt-4">View full details <Icon name="right" size={16} /></Link>
      </div>
    </div>
  );
}
