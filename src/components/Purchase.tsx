"use client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { StorefrontProduct } from "@/lib/types";
import { money } from "@/lib/money";
import { useShop } from "@/lib/store";
import { useCatalog } from "./Catalog";
import { Dialog } from "./Dialog";
import { Icon } from "./Icon";
import { ColourPicker, SizePicker, StockNote, useAddToBag, WishButton } from "./Pickers";
import { ProductCard } from "./ProductCard";
import { SizeGuide } from "./SizeGuide";

export function ProductTop({ product: p, children }: { product: StorefrontProduct; children: React.ReactNode }) {
  const router = useRouter();
  const add = useAddToBag();
  const [colour, setColour] = useState(p.colours[0].id);
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : "");
  const [shot, setShot] = useState(0);
  const [guide, setGuide] = useState(false);
  const [past, setPast] = useState(false);
  const buy = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const viewed = useShop((s) => s.viewed), ready = useShop((s) => s.ready);
  useEffect(() => { if (ready) viewed(p.id); }, [p.id, ready, viewed]);
  useEffect(() => {
    // Watches the space above the screen, not the screen itself: a fast scroll can jump the buttons from below to above without ever showing them.
    const io = new IntersectionObserver(([e]) => setPast(e.intersectionRatio > 0.99), { rootMargin: "100000px 0px -100% 0px", threshold: [0, 1] });
    io.observe(buy.current!);
    return () => io.disconnect();
  }, []);
  const current = p.colours.find((c) => c.id === colour) ?? p.colours[0];
  const shots = [
    { src: current.image, alt: `${p.name} in ${current.name}`, caption: current.preview ? `Digital colour preview made from the ${p.colours[0].name} photograph` : "", cut: p.category !== "sunglasses", video: false },
    ...p.gallery.map((g) => ({ src: g.src, alt: g.alt, caption: g.caption ?? "", cut: false, video: false })),
    ...p.videos.map((v) => ({ src: v.src, alt: v.title, caption: v.title, cut: false, video: true })),
  ];
  const chooseColour = (c: string) => { setColour(c); setShot(0); if (p.sizes.length > 1) setSize(""); };
  const submit = () => { if (!size) { picker.current?.scrollIntoView({ block: "center" }); return; } add([{ product: p, colourId: colour, size }]); };
  return (
    <div className="pdp">
      <Gallery shots={shots} index={shot} onIndex={setShot} />
      <div className="pdp-buy">
        <div className="flex justify-between items-start gap-4"><h1 className="display-2 pt-1">{p.name}</h1><WishButton id={p.id} name={p.name} /></div>
        <p className="text-xl mt-2">{money(p.price)}</p>
        <p className="mt-4 text-[#4a4a46] leading-relaxed max-w-[46ch]">{p.description}</p>
        <div className="mt-6"><ColourPicker product={p} value={colour} onChange={chooseColour} /></div>
        <div className="mt-4" ref={picker}>
          <SizePicker product={p} colourId={colour} value={size} onChange={setSize} />
          <div className="flex justify-between items-center mt-2 min-h-11 gap-4"><StockNote product={p} colourId={colour} size={size} />{p.sizeSystem !== "one" && <button className="underlined text-sm! min-h-11!" onClick={() => setGuide(true)}>Size guide</button>}</div>
        </div>
        <div ref={buy} className="grid gap-2 mt-2">
          <button className="cta" disabled={!size} onClick={submit}>{size ? "Add to bag" : "Select a size"}</button>
          <button className="cta cta-line" disabled={!size} onClick={() => { if (add([{ product: p, colourId: colour, size }], false)) router.push("/checkout"); }}>Buy now</button>
        </div>
        <div className="mt-8">{children}</div>
      </div>
      <Dialog open={guide} onClose={() => setGuide(false)} title="Size guide"><SizeGuide system={p.sizeSystem} onPick={(s) => { if (p.stock[`${colour}|${s}`]) { setSize(s); setGuide(false); } }} /></Dialog>
      <div className="sticky-buy" data-on={past}>
        <Image src={current.image} alt="" width={96} height={96} className="w-11 h-12 object-contain max-sm:hidden" sizes="48px" />
        <div className="min-w-0 flex-1"><p className="font-medium truncate tracking-[-.02em]">{p.name}</p><p className="text-sm text-muted truncate">{money(p.price)}{size && `, ${current.name}, ${size}`}</p></div>
        <button className="cta w-auto! min-h-[48px]! px-7!" onClick={submit}>{size ? "Add to bag" : "Choose size"}</button>
      </div>
    </div>
  );
}

function Gallery({ shots, index, onIndex }: { shots: { src: string; alt: string; caption: string; cut: boolean; video: boolean }[]; index: number; onIndex: (i: number) => void }) {
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [first] = useState(shots[0].src); // the opening photograph appears at once; later ones ease in
  const start = useRef<{ x: number; y: number } | null>(null);
  const shot = shots[Math.min(index, shots.length - 1)];
  const move = (d: number) => { setZoom(false); onIndex((index + d + shots.length) % shots.length); };
  const aim = (e: React.PointerEvent | React.MouseEvent) => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`); };
  return (
    <div className="min-w-0">
      <div className="pdp-main outline-none focus-visible:outline-2 -outline-offset-4!" data-zoom={zoom} role="group" tabIndex={0} aria-label="Product images. Press Enter to zoom, arrow keys to change image."
        onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOrigin("50% 40%"); setZoom(!zoom); } if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); if (e.key === "Escape") setZoom(false); }}
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
        onPointerMove={(e) => { if (zoom) aim(e); }}
        onPointerUp={(e) => {
          const s = start.current; start.current = null;
          if (!s || shot.video || (e.target as HTMLElement).closest("button")) return;
          const dx = e.clientX - s.x;
          if (!zoom && Math.abs(dx) > 45) move(dx < 0 ? 1 : -1);
          else if (Math.hypot(dx, e.clientY - s.y) < 8) { aim(e); setZoom(!zoom); }
        }}>
        {shot.video ? <video key={shot.src} src={shot.src} controls playsInline preload="metadata" aria-label={shot.alt} />
          : <Image key={shot.src} src={shot.src} alt={shot.alt} width={1100} height={1100} sizes="(max-width: 960px) 100vw, 62vw" quality={82} preload={index === 0} draggable={false} className={`${shot.src === first ? "" : "soft-in"} ${shot.cut ? "cut" : ""}`} style={{ transform: zoom ? "scale(2.2)" : undefined, transformOrigin: origin }} />}
        {shots.length > 1 && !zoom && <div className="absolute bottom-3 right-4 flex gap-1 bg-white">
          <button className="icon-btn" aria-label="Previous image" onClick={() => move(-1)}><Icon name="left" size={18} /></button><button className="icon-btn" aria-label="Next image" onClick={() => move(1)}><Icon name="right" size={18} /></button></div>}
        {shot.caption && !zoom && <p className="absolute left-5 bottom-5 max-w-[60%] text-[.8rem] text-[#4a4a46]">{shot.caption}</p>}
      </div>
      {shots.length > 1 && <div className="flex gap-2 p-3 overflow-x-auto">{shots.map((s, i) => <button key={s.src} className="thumb h-[78px]! w-[72px]!" aria-label={`Image ${i + 1} of ${shots.length}`} aria-current={i === index} onClick={() => { setZoom(false); onIndex(i); }}>{s.video ? <Icon name="play" className="m-auto" /> : <Image src={s.src} alt="" width={140} height={150} sizes="72px" className="w-full h-full object-contain" />}</button>)}</div>}
    </div>
  );
}

export function RecentlyViewed({ exclude }: { exclude?: string }) {
  const catalog = useCatalog();
  const items = useShop((s) => s.recent).filter((id) => id !== exclude).flatMap((id) => catalog.get(id) ?? []).slice(0, 6);
  if (!items.length) return null;
  return <section className="pt-24"><h2 className="wrap display-2 mb-8">Recently viewed</h2><div className="rail">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div></section>;
}
