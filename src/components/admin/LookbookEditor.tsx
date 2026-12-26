"use client";
 
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Collection, FashionModel, Hotspot, Look, Product } from "@/lib/types";
import { clamp } from "@/lib/orbit";
import { Icon } from "../Icon";
import { confirmAction } from "./Confirm";
import { Upload } from "./Upload";
import { useSave } from "./useSave";

const newPin = () => `h${Date.now().toString(36)}`;
const round = (n: number) => Math.round(clamp(n, 0, 100) * 10) / 10;
export function LookbookEditor({ looks, models, products, collections, start: startId }: { looks: Look[]; models: FashionModel[]; products: Product[]; collections: Collection[]; start?: string }) {
  const first = looks.find((l) => l.id === startId) ?? looks[0], inside = (id: string) => collections.filter((c) => c.lookIds.includes(id)).map((c) => c.id);
  const [draft, setDraft] = useState<Look>(() => structuredClone(first));
  const [groups, setGroups] = useState<string[]>(() => inside(first.id));
  const [past, setPast] = useState<Look[]>([]);
  const [saved, setSaved] = useState(() => JSON.stringify([first, inside(first.id)]));
  const [fresh, setFresh] = useState<FashionModel | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const board = useRef<HTMLDivElement>(null), drag = useRef<string | null>(null);
  const lookSave = useSave("looks"), modelSave = useSave("models");
  const model = fresh ?? models.find((m) => m.id === draft.modelId);
  const dirty = !!fresh || JSON.stringify([draft, groups]) !== saved;
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [dirty]);
  const remember = () => setPast((p) => [...p.slice(-29), draft]);
  const change = (c: Partial<Look>) => { remember(); setDraft((d) => ({ ...d, ...c })); };
  const show = (l: Look, g: string[], isNew = false) => { setDraft(structuredClone(l)); setGroups(g); setSaved(JSON.stringify([l, g])); setPast([]); setFresh(null); setPick(null); setIsNew(isNew); lookSave.setError(""); modelSave.setError(""); };
  const leave = async () => !dirty || confirmAction("Leave this look without saving your changes?", "Discard changes");
  const spot = (id: string, c: Partial<Hotspot>) => setDraft((d) => ({ ...d, hotspots: d.hotspots.map((h) => (h.id === id ? { ...h, ...c } : h)) }));
  const at = (e: { clientX: number; clientY: number }) => { const r = board.current!.getBoundingClientRect(); return { x: round(((e.clientX - r.left) / r.width) * 100), y: round(((e.clientY - r.top) / r.height) * 100) }; };
  const load = async (id: string) => { const l = looks.find((x) => x.id === id); if (l && await leave()) show(l, inside(id)); };
  const start = async (from?: Look) => { if (await leave()) show({ id: "", name: from ? `${from.name} copy` : "", modelId: from?.modelId ?? "", order: looks.length + 1, status: "draft", hotspots: from ? structuredClone(from.hotspots) : [] }, [], true); };
  const save = async () => {
    if (!model) { lookSave.setError("Upload or choose a model photograph first."); return; }
    let modelId = draft.modelId;
    if (fresh) { const m = await modelSave.save<FashionModel>({ ...fresh, isCreate: true }, "Model saved"); if (!m) return; modelId = m.id; setFresh(null); setDraft((d) => ({ ...d, modelId: m.id })); }
    const result = await lookSave.save<Look>({ ...draft, modelId, collectionIds: groups, isCreate: isNew }, draft.status === "active" ? "Look saved and live in the shop" : "Look saved as a draft");
    if (result) show(result, groups);
  };
  const error = lookSave.error || modelSave.error, busy = lookSave.busy || modelSave.busy;
  return (
    <div className="grid xl:grid-cols-[minmax(300px,460px)_minmax(0,1fr)] gap-10 items-start">
      <div>
        <div ref={board} data-testid="board" className="relative bg-paper aspect-[620/1330] cursor-crosshair select-none touch-none"
          onClick={(e) => { if (!model || (e.target as HTMLElement).closest("button")) return; const id = newPin(); change({ hotspots: [...draft.hotspots, { id, productId: products[0].id, ...at(e), match: "exact" }] }); setPick(id); }}>
          {model ? <img src={model.image} alt={model.alt} className={`w-full h-full pointer-events-none ${model.cutout ? "" : "mix-blend-multiply"}`} draggable={false} /> : <p className="absolute inset-0 grid place-items-center text-muted p-8 text-center">Upload a full-length photograph, or choose an existing model.</p>}
          {draft.hotspots.map((h, i) => <button key={h.id} type="button" className="pin" data-hot={pick === h.id} style={{ left: `${h.x}%`, top: `${h.y}%`, "--i": i } as React.CSSProperties} aria-label={`Pin ${i + 1}, ${products.find((p) => p.id === h.productId)?.name}. Arrow keys move it.`}
            onPointerDown={(e) => { remember(); drag.current = h.id; setPick(h.id); e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (drag.current === h.id) spot(h.id, at(e)); }} onPointerUp={() => { drag.current = null; }}
            onKeyDown={(e) => { const s = e.shiftKey ? 2 : 0.5, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (d) { e.preventDefault(); remember(); spot(h.id, { x: round(h.x + d[0]), y: round(h.y + d[1]) }); } if (e.key === "Delete" || e.key === "Backspace") change({ hotspots: draft.hotspots.filter((x) => x.id !== h.id) }); }} onFocus={() => setPick(h.id)}>{i + 1}</button>)}
        </div>
      </div>
      <div className="grid gap-6">
        <div className="flex gap-3 items-end"><label className="field flex-1">Look<select value={isNew ? "" : draft.id} onChange={(e) => load(e.target.value)}>{isNew && <option value="">New look</option>}{looks.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label><button className="cta cta-line w-auto! min-h-[50px]!" onClick={() => start()}><Icon name="plus" size={16} />New look</button></div>
        <div className="flex flex-wrap gap-2 -mt-2"><button className="a-btn" disabled={!past.length} onClick={() => { setDraft(past.at(-1)!); setPast(past.slice(0, -1)); }}>Undo</button>{!isNew && <button className="a-btn" onClick={() => start(draft)}>Copy look</button>}{!isNew && draft.status === "active" && <Link className="a-btn" target="_blank" href={`/shop-the-look?look=${draft.id}`}>View in shop</Link>}</div>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="field">Name<input value={draft.name} onChange={(e) => change({ name: e.target.value })} /></label>
          <label className="field">Model<select value={fresh ? "" : draft.modelId} onChange={(e) => { setFresh(null); change({ modelId: e.target.value }); }}><option value="">{fresh ? "New upload" : "Choose a model"}</option>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <fieldset><legend className="text-sm font-medium mb-1">Show in collections</legend><div className="flex flex-wrap gap-x-5">{collections.map((c) => <label key={c.id} className="flex items-center gap-2 min-h-11 text-[.925rem]"><input type="checkbox" className="size-4 accent-ink" checked={groups.includes(c.id)} onChange={() => setGroups(groups.includes(c.id) ? groups.filter((x) => x !== c.id) : [...groups, c.id])} />{c.name}</label>)}</div></fieldset>
          <label className="field">Status<select value={draft.status} onChange={(e) => change({ status: e.target.value as Look["status"] })}><option value="active">Live</option><option value="draft">Draft</option></select></label>
        </div>
        <div><Upload kind="model" label="Upload a model photograph" onDone={(r) => setFresh({ id: "", name: `Model ${String(models.length + 1).padStart(2, "0")}`, gender: "unisex", image: r.src, near: r.near!, far: r.far!, alt: "Model wearing a FORMA look", cutout: !!r.cutout })} /><p className="text-sm text-muted mt-2">A transparent PNG gives the best depth. Photographs on plain white also work.</p></div>
        {fresh && <div className="grid sm:grid-cols-2 gap-4"><label className="field">Model name<input value={fresh.name} onChange={(e) => setFresh({ ...fresh, name: e.target.value })} /></label><label className="field">Wears<select value={fresh.gender} onChange={(e) => setFresh({ ...fresh, gender: e.target.value as FashionModel["gender"] })}><option value="men">Men</option><option value="women">Women</option><option value="unisex">Unisex</option></select></label><label className="field sm:col-span-2">Description for screen readers<input value={fresh.alt} onChange={(e) => setFresh({ ...fresh, alt: e.target.value })} /></label></div>}
        <fieldset><legend className="title-3 mb-2">Pins</legend>
          {draft.hotspots.length ? draft.hotspots.map((h, i) => <div key={h.id} className={`grid grid-cols-[28px_minmax(0,1.4fr)_minmax(0,1fr)_96px_40px] gap-3 items-center py-2.5 border-t border-line ${pick === h.id ? "bg-paper" : ""}`} onFocus={() => setPick(h.id)}>
            <span className="text-center font-medium">{i + 1}</span>
            <select className="input min-h-11! py-1!" aria-label={`Product for pin ${i + 1}`} value={h.productId} onChange={(e) => { remember(); spot(h.id, { productId: e.target.value }); }}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <select className="input min-h-11! py-1!" aria-label={`Match for pin ${i + 1}`} value={h.match} onChange={(e) => { remember(); spot(h.id, { match: e.target.value as Hotspot["match"] }); }}><option value="exact">Exact</option><option value="closest">Closest match</option></select>
            <span className="text-sm text-muted tabular-nums">{h.x}%, {h.y}%</span>
            <button className="icon-btn min-w-10!" aria-label={`Delete pin ${i + 1}`} onClick={() => change({ hotspots: draft.hotspots.filter((x) => x.id !== h.id) })}><Icon name="close" size={15} /></button></div>) : <p className="text-muted">Click on a garment in the photograph to add the first pin.</p>}
        </fieldset>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="flex gap-3"><button className="cta w-auto!" disabled={busy} onClick={save}>{busy ? "Saving" : "Save look"}</button>{dirty && <span className="self-center text-sm text-muted">Not saved yet</span>}{!isNew && <button className="cta cta-line w-auto!" disabled={busy || looks.length < 2} onClick={async () => { if (await confirmAction(`Delete the look ${draft.name}? This cannot be undone.`, "Delete") && await lookSave.remove(draft.id) !== null) { const next = looks.find((l) => l.id !== draft.id); if (next) show(next, inside(next.id)); } }}>Delete look</button>}</div>
      <LookOrder looks={looks} current={draft.id} onOpen={load} /></div>
    </div>
  );
}
/** The order looks appear in the shop. Saved straight away. */
function LookOrder({ looks, current, onOpen }: { looks: Look[]; current: string; onOpen: (id: string) => void }) {
  const { act, error, busy } = useSave("looks"), ids = looks.map((l) => l.id);
  const shift = (i: number, d: number) => { const n = [...ids]; [n[i], n[i + d]] = [n[i + d], n[i]]; void act({ action: "reorder", ids: n }, "Order saved"); };
  return <section className="mt-6"><h2 className="title-3 mb-2">Order in the lookbook</h2>{error && <p className="form-error" role="alert">{error}</p>}<ol>{looks.map((l, i) => <li key={l.id} className={`flex items-center border-t border-line ${l.id === current ? "bg-paper" : ""}`}><span className="w-9 text-center text-sm tabular-nums">{i + 1}</span><button className="flex-1 text-left min-h-11 hover:underline underline-offset-4" onClick={() => onOpen(l.id)}>{l.name}{l.status === "draft" && <span className="text-muted">, draft</span>}</button><button className="icon-btn disabled:opacity-25" aria-label={`Move ${l.name} up`} disabled={busy || i === 0} onClick={() => shift(i, -1)}><Icon name="up" size={15} /></button><button className="icon-btn disabled:opacity-25" aria-label={`Move ${l.name} down`} disabled={busy || i === looks.length - 1} onClick={() => shift(i, 1)}><Icon name="up" size={15} className="rotate-180" /></button></li>)}</ol></section>;
}
