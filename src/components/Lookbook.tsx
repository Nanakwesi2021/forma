"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import gsap from "gsap";
import type { Collection, StorefrontLook } from "@/lib/types";
import { clamp, keyframe, mod, wrapDistance } from "@/lib/orbit";
import { useCatalog } from "./Catalog";
import { HotspotCard } from "./HotspotCard";
import { Icon } from "./Icon";
import { OutfitPanel, piecesFor, type Piece } from "./OutfitPanel";
import { reducedMotion, useCarousel } from "./useCarousel";

const DWELL = 3400;
const pad = (n: number) => String(n + 1).padStart(2, "0");
const ramp = (v: number, from: number, to: number) => clamp((v - from) / (to - from), 0, 1);

// Depth keyframes at 0, 1, 2 and 3 places from the centre
const X = [0, 0.285, 0.455, 0.56], SCALE = [1, 0.84, 0.71, 0.62], LIFT = [0, 0.04, 0.068, 0.08];

interface Props { looks: StorefrontLook[]; collections: Collection[]; title: string; intro: string; readUrl?: boolean }

export function Lookbook({ looks: all, collections, title, intro, readUrl }: Props) {
  const [group, setGroup] = useState<string | null>(null);
  const looks = useMemo(() => {
    const c = collections.find((x) => x.id === group);
    return c ? all.filter((l) => c.lookIds.includes(l.id)) : all;
  }, [all, collections, group]);
  const groups = collections.filter((c) => all.filter((l) => c.lookIds.includes(l.id)).length >= 3);
  const stage = useRef<HTMLDivElement>(null);

  const changeGroup = (id: string | null) => {
    if (id === group) return;
    if (reducedMotion() || !stage.current) { setGroup(id); return; }
    gsap.to(stage.current, { opacity: 0, x: -50, duration: 0.28, ease: "power2.in", onComplete: () => { flushSync(() => setGroup(id)); gsap.fromTo(stage.current, { opacity: 0, x: 70 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" }); } });
  };
  // a new key gives each collection its own carousel state
  if (!looks.length) return null;
  return <LookbookStage key={`${group ?? "all"}:${looks.map((l) => l.id).join()}`} {...{ looks, title, intro, readUrl, stage, groups, group, changeGroup }} />;
}

function LookbookStage({ looks, title, intro, readUrl, stage, groups, group, changeGroup }: {
  looks: StorefrontLook[]; title: string; intro: string; readUrl?: boolean; stage: React.RefObject<HTMLDivElement | null>;
  groups: Collection[]; group: string | null; changeGroup: (id: string | null) => void;
}) {
  const catalog = useCatalog();
  const root = useRef<HTMLElement>(null);
  const studio = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const figures = useRef<(HTMLDivElement | null)[]>([]);
  const focus = useRef({ v: 0 });
  const [solo, setSolo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const [card, setCard] = useState<{ slot: string; style: React.CSSProperties } | null>(null);
  const [outfits, setOutfits] = useState<Record<string, Piece[]>>({});
  const n = looks.length;

  const box = useRef({ w: 0, h: 0 });
  const spacing = useCallback(() => Math.max(box.current.w * X[1], box.current.h * 0.3), []);
  const render = useCallback((pos: number) => {
    const el = stage.current;
    if (!el) return;
    const w = (box.current.w = el.clientWidth), h = (box.current.h = el.clientHeight), f = focus.current.v;
    const unit = Math.max(1, spacing() / (w * X[1]));
    el.style.setProperty("--fig-w", `${(h * 1.08 * 620) / 1330}px`);
    figures.current.forEach((fig, i) => {
      if (!fig || i >= n) return;
      const d = wrapDistance(i, pos, n), k = Math.abs(d);
      const x = Math.sign(d) * keyframe(X, k) * w * unit * (1 + f * 0.16);
      const near = clamp(1 - k, 0, 1);
      const s = keyframe(SCALE, k) * (1 + f * 0.05 * near);
      // fade before the loop seam, so no figure is ever seen jumping sides
      const seam = ramp(n / 2 - k, 0, 0.5);
      const alpha = seam * (1 - ramp(k, 2, 2.7)) * (1 - f * (1 - near));
      fig.style.transform = `translate3d(${x.toFixed(2)}px, ${(-keyframe(LIFT, k) * h).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      fig.style.opacity = alpha.toFixed(3);
      fig.style.zIndex = String(10 - Math.round(k * 2));
      fig.style.visibility = alpha < 0.01 ? "hidden" : "visible";
      const [far, mid, sharp] = fig.querySelectorAll<HTMLElement>("img");
      // until the sharp photograph is decoded, the small blurred one stands in for it
      const loaded = sharp.dataset.ready === "true";
      far.style.opacity = ramp(k, 1.05, 1.5).toFixed(3);
      mid.style.opacity = ((loaded ? ramp(k, 0.12, 0.4) : 1) * (1 - ramp(k, 1.5, 2))).toFixed(3);
      sharp.style.opacity = (1 - ramp(k, 0.4, 1.02) * 0.92 - ramp(k, 1.02, 1.3) * 0.08).toFixed(3);
    });
  }, [n, spacing, stage]);

  const { active, dragging, step, goTo, draw, wasDragged, bind } = useCarousel({ count: n, pixelsPerItem: () => Math.max(spacing(), box.current.w < 700 ? box.current.w * 0.46 : 0), render, onUserMove: () => { setPlaying(false); setCard(null); } });
  const look = looks[active];
  const pieces = outfits[look.id] ?? piecesFor(look, catalog);

  // open the look and pieces a shared link points at. The address is only known in the browser, after the static page has loaded.
  useEffect(() => {
    if (!readUrl) return;
    const q = new URLSearchParams(location.search), i = looks.findIndex((l) => l.id === q.get("look"));
    if (i < 0) return;
    goTo(i, true);
    const wanted = q.get("pieces")?.split(",").map((s) => s.split("."));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off read of the address after hydration
    if (wanted?.length) setOutfits((o) => ({ ...o, [looks[i].id]: piecesFor(looks[i], catalog).map((p) => {
      const [, productId, colourId] = wanted.find((w) => w[0] === p.slot) ?? [];
      const product = productId ? catalog.get(productId) : undefined;
      if (!product) return { ...p, removed: true };
      return { ...p, productId: product.id, colourId: product.colours.find((c) => c.id === colourId)?.id ?? product.colours[0].id, size: product.sizes.length === 1 ? product.sizes[0] : "" };
    }) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- first mount only: later edits must not be overwritten
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.6] });
    io.observe(studio.current!);
    return () => io.disconnect();
  }, []);

  const setFocus = useCallback((on: boolean) => {
    setSolo(on); setCard(null); setPlaying(false);
    if (reducedMotion()) { focus.current.v = on ? 1 : 0; draw(); return; }
    gsap.to(focus.current, { v: on ? 1 : 0, duration: 0.75, ease: "power3.out", overwrite: true, onUpdate: draw });
  }, [draw]);
  const move = useCallback((d: number) => { setCard(null); setPlaying(false); step(d); }, [step]);

  useEffect(() => {
    if (!playing || !inView) return;
    const t = setInterval(() => step(1), DWELL);
    return () => clearInterval(t);
  }, [playing, inView, step]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!inView || e.defaultPrevented || document.querySelector('dialog[open], [data-sheet="open"]')) return;
      if ((e.target as HTMLElement).closest("input, select, textarea, [role=radiogroup], [role=slider]")) return;
      if (e.key === "Escape") { if (card) setCard(null); else if (solo) setFocus(false); }
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [inView, card, solo, move, setFocus]);

  // trailing "View" cursor
  const quick = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc } | null>(null);
  const trackCursor = (e: React.PointerEvent) => {
    const c = cursor.current;
    if (!c || e.pointerType !== "mouse") return;
    quick.current ??= { x: gsap.quickTo(c, "x", { duration: 0.35, ease: "power3" }), y: gsap.quickTo(c, "y", { duration: 0.35, ease: "power3" }) };
    const r = studio.current!.getBoundingClientRect();
    quick.current.x(e.clientX - r.left); quick.current.y(e.clientY - r.top);
    c.dataset.on = String(!solo && !card && !!(e.target as HTMLElement).closest(".stage") && !(e.target as HTMLElement).closest(".pin"));
  };

  const openPin = (slot: string, el: HTMLElement) => {
    if (card?.slot === slot) { setCard(null); return; }
    setPlaying(false);
    const s = studio.current!.getBoundingClientRect(), r = el.getBoundingClientRect();
    const right = r.right - s.left + 26, fits = right + 316 < s.width - 12;
    const top = clamp(r.top - s.top - 130, 12, Math.max(12, s.height - 470));
    setCard({ slot, style: { left: fits ? right : Math.max(12, r.left - s.left - 342), top } });
  };
  /** Closing the card hands the keyboard back to the pin that opened it. */
  const closeCard = () => { const slot = card?.slot; setCard(null); if (slot) studio.current?.querySelector<HTMLElement>(`.pin[data-slot="${slot}"]`)?.focus({ preventScroll: true }); };
  const openSpot = card && look.hotspots.find((h) => h.id === card.slot);

  return (
    <section ref={root} className="lookbook" id="looks" aria-label="Shop the look">
      <div ref={studio} className="studio" onPointerMove={trackCursor} onPointerLeave={() => { if (cursor.current) cursor.current.dataset.on = "false"; }}>
        <div className="studio-head">
          <div key={solo ? look.id : "intro"} className="soft-in">
            {solo ? <><p className="micro mt-0!">Look {pad(active)}</p><h1 className="mt-2 text-[clamp(1.8rem,2.8vw,3.2rem)]!">{look.name}</h1></> : <><h1>{title}</h1><p>{intro}</p></>}
          </div>
          {solo
            ? <button className="round bg-white" aria-label="Back to all looks" onClick={() => setFocus(false)}><Icon name="close" size={18} /></button>
            : groups.length > 0 && <div className="collections" role="group" aria-label="Collections">
                {[{ id: null, name: "All looks" }, ...groups].map((g) => <button key={g.id ?? "all"} aria-pressed={g.id === group} onClick={() => changeGroup(g.id)}>{g.name}</button>)}
              </div>}
        </div>

        <div ref={stage} className="stage" data-dragging={dragging} aria-roledescription="carousel" aria-label={`${n} looks`} {...bind}
          onClick={(e) => { if (!wasDragged() && e.target === e.currentTarget) { if (card) setCard(null); else if (solo) setFocus(false); } }}>
          {looks.map((l, i) => {
            const on = i === active;
            const eager = Math.abs(wrapDistance(i, 0, n)) <= 1;
            return (
              <div key={l.id} ref={(el) => { figures.current[i] = el; }} className={`figure ${l.model.cutout ? "" : "studio-photo"}`} style={{ opacity: i === 0 ? 1 : 0 }}>
                <span className="ground" />
                <Image src={l.model.far} alt="" fill sizes="160px" unoptimized draggable={false} />
                <Image src={l.model.near} alt="" fill sizes="310px" unoptimized loading="eager" decoding="sync" draggable={false} />
                <Image src={l.model.image} alt={l.model.alt} fill sizes="(max-width: 850px) 62vw, 460px" quality={82} preload={i === 0} loading={i === 0 ? undefined : "eager"} fetchPriority={i === 0 ? "high" : eager ? "auto" : "low"} draggable={false} onLoad={(e) => { e.currentTarget.dataset.ready = "true"; draw(); }} />
                <button className="hit" tabIndex={on ? 0 : -1} aria-hidden={!on} aria-label={solo ? "Show all looks" : `Focus on ${l.name}`}
                  onClick={() => { if (wasDragged()) return; if (card) { setCard(null); return; } if (on) setFocus(!solo); else { setPlaying(false); goTo(i); } }} />
                {on && !dragging && (
                  <div className="pins">
                    {l.hotspots.map((h, k) => {
                      const p = catalog.get(h.productId);
                      return p && (
                        <button key={h.id} className="pin" data-slot={h.id} data-hot={hot === h.id} aria-expanded={card?.slot === h.id} aria-label={`${k + 1}. ${p.name}`} style={{ left: `${h.x}%`, top: `${h.y}%`, "--i": k } as React.CSSProperties}
                          onPointerDown={(e) => e.stopPropagation()} onMouseEnter={() => setHot(h.id)} onMouseLeave={() => setHot(null)} onClick={(e) => openPin(h.id, e.currentTarget)}>
                          {k + 1}<span className="pin-tip" aria-hidden>{p.name}<b>View piece</b></span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {solo && !card && <p className="micro hint">Tap a pin to shop the piece</p>}
        <div ref={cursor} className="view-cursor" aria-hidden>View</div>
        {card && openSpot && catalog.get(openSpot.productId) && <HotspotCard key={openSpot.id} hotspot={openSpot} product={catalog.get(openSpot.productId)!} style={card.style} onClose={closeCard} />}

        <div className="controls">
          <button className="icon-btn" aria-label="Previous look" onClick={() => move(-1)}><Icon name="left" /></button>
          <div className="track" data-playing={playing} style={{ "--dwell": `${DWELL}ms` } as React.CSSProperties}>
            {looks.map((l, i) => <button key={l.id} className="marker" aria-current={i === active} aria-label={`Look ${pad(i)}, ${l.name}`} onClick={() => { setCard(null); setPlaying(false); goTo(i); }}>{pad(i)}{i === active && <span key={active}>{l.name}</span>}</button>)}
          </div>
          <span className="flex ml-auto">
            <button className="icon-btn" aria-label={playing ? "Pause" : "Play all looks"} aria-pressed={playing} onClick={() => { if (solo) setFocus(false); setCard(null); if (!playing) step(1); setPlaying(!playing); }}><Icon name={playing ? "pause" : "play"} size={18} /></button>
            <button className="icon-btn" aria-label="Next look" onClick={() => move(1)}><Icon name="right" /></button>
          </span>
        </div>
        <p className="sr-only" aria-live="polite">Look {mod(active, n) + 1} of {n}, {look.name}</p>
      </div>
      <OutfitPanel look={look} pieces={pieces} onChange={(next) => setOutfits((o) => ({ ...o, [look.id]: next }))} hot={hot} onHot={setHot} visible={inView && !card} />
      <div className="sheet-spacer hidden max-[850px]:block" />
    </section>
  );
}
