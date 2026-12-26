"use client";
 
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { money } from "@/lib/money";
import { day } from "@/lib/orders";
import { Dialog } from "../Dialog";
import { Icon } from "../Icon";
import { confirmAction } from "./Confirm";
import { MediaPicker } from "./MediaPicker";
import { DEFAULT_SIZES, PAGE_NAMES, type Field, SECTIONS } from "./schema";
import { Upload } from "./Upload";
import { useSave } from "./useSave";

type Row = Record<string, unknown>;
type Opt = { value: string; label: string; department?: string }[];
type OptionSets = Record<"products" | "looks" | "models" | "categories", Opt>;
const HEAD: Record<string, string> = { id: "Name", minSubtotal: "Minimum", uses: "Used", expires: "Last day", eta: "Delivery time", freeOver: "Free over", href: "Link", gender: "Wears", provider: "How it works" };
const title = (r: Row) => String(r.name || r.title || r.text || r.id || "this item");

export function ResourceEditor({ sectionId, rows, options }: { sectionId: string; rows: Row[]; options: OptionSets }) {
  const section = SECTIONS.find((s) => s.id === sectionId)!; // looked up here because it holds functions, which cannot cross from the server
  const [draft, setDraft] = useState<Row | null>(null), [q, setQ] = useState(""), [state, setState] = useState("all"), [picked, setPicked] = useState<string[]>([]);
  const original = useRef("");
  const { save, remove, act, error, busy, setError } = useSave(section.table!);
  const cols = section.columns ?? ["name"], whole = !q && state === "all";
  const cell = (r: Row, c: string): React.ReactNode => {
    const v = r[c];
    if (["price", "fee", "minSubtotal"].includes(c)) return Number(v) ? money(Number(v)) : c === "minSubtotal" ? "None" : money(0);
    if (c === "freeOver") return v === null || v === undefined ? "Never" : money(Number(v));
    if (c === "value") return r.kind === "fixed" ? money(Number(v)) : `${v}%`;
    if (c === "uses") return `${v ?? 0}${r.maxUses ? ` of ${r.maxUses}` : ""}`;
    if (c === "expires") return v ? <span className={new Date(String(v)) < new Date() ? "text-alert" : ""}>{day(String(v))}{new Date(String(v)) < new Date() && " (expired)"}</span> : "No end";
    if (c === "category") return options.categories.find((o) => o.value === v)?.label ?? String(v);
    if (c === "stock") return Number(v) ? String(v) : <span className="text-alert">Sold out</span>;
    if (c === "regions") { const list = (v as string[]) ?? []; return list.length > 2 ? `${list.length} regions` : list.join(", ") || "None"; }
    if (c === "id" && sectionId === "content") return PAGE_NAMES[String(v)]?.[0] ?? String(v);
    if (c === "shown") return r.hidden ? "Hidden" : r.draft ? "Shown, marked as draft" : "Shown";
    if (c === "provider") return v === "manual" ? "Collected in person" : "Simulated online";
    if (c === "gender" || c === "department") return <span className="capitalize">{String(v)}</span>;
    return String(v ?? "");
  };
  const shown = useMemo(() => rows.filter((r) => (state === "all" || r.status === state) && (!q || `${title(r)} ${r.id} ${r.category ?? ""} ${r.text ?? ""} ${r.description ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [rows, q, state]);

  const open = (r: Row) => { setError(""); original.current = JSON.stringify(r); setDraft(r); };
  const close = async () => { if (!draft) return; /* already saved or deleted */ if (JSON.stringify(draft) === original.current || await confirmAction("Close without saving your changes?", "Discard changes")) setDraft(null); };
  const set = (k: string, v: unknown) => setDraft((d) => {
    const next = { ...d!, [k]: v };
    if (k === "sizeSystem") next.sizes = DEFAULT_SIZES[String(v)];
    if (k === "department" && sectionId === "products" && options.categories.find((c) => c.value === next.category)?.department !== v) next.category = options.categories.find((c) => c.department === v)?.value ?? "";
    if (k === "kind") next.value = v === "fixed" ? 1000 : 10;
    return next;
  });
  const shift = (id: string, d: number) => { const ids = rows.map((r) => String(r.id)), i = ids.indexOf(id); [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; void act({ action: "reorder", ids }, "Order saved"); };
  const bulk = async (status: string) => { if (await act({ action: "status", ids: picked, status }, status === "active" ? "Now live" : "Moved to draft") !== null) setPicked([]); };
  const all = shown.length > 0 && shown.every((r) => picked.includes(String(r.id)));

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-4">
        {rows.length > 6 && <input className="input max-w-xs" type="search" aria-label="Find" placeholder="Find" value={q} onChange={(e) => setQ(e.target.value)} />}
        {section.status && <div className="a-tabs" role="group" aria-label="Status">{[["all", "All"], ["active", "Live"], ["draft", "Draft"]].map(([k, l]) => <button key={k} aria-pressed={state === k} onClick={() => setState(k)}>{l} ({k === "all" ? rows.length : rows.filter((r) => r.status === k).length})</button>)}</div>}
        {section.blank && <button className="a-btn solid ml-auto" onClick={() => open({ ...structuredClone(section.blank!), isCreate: true })}><Icon name="plus" size={16} />Add</button>}
      </div>
      {picked.length > 0 && <div className="flex flex-wrap items-center gap-2 mb-3"><span className="mr-2 text-[.925rem]">{picked.length} selected</span><button className="a-btn" disabled={busy} onClick={() => bulk("active")}>Make live</button><button className="a-btn" disabled={busy} onClick={() => bulk("draft")}>Move to draft</button><button className="underlined min-h-11! ml-2" onClick={() => setPicked([])}>Clear</button></div>}
      {error && !draft && <p className="form-error mb-3" role="alert">{error}</p>}
      <div className="overflow-x-auto"><table className="a-table">
        <thead><tr>{section.status && <th className="w-9"><input type="checkbox" className="size-4 accent-ink align-middle" aria-label="Select all" checked={all} onChange={() => setPicked(all ? [] : shown.map((r) => String(r.id)))} /></th>}{section.thumb && <th className="w-14"><span className="sr-only">Photograph</span></th>}{cols.map((c) => <th key={c}>{c === "id" && sectionId === "discounts" ? "Code" : HEAD[c] ?? c[0].toUpperCase() + c.slice(1)}</th>)}{section.status && <th>Live</th>}<th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{shown.map((r) => { const id = String(r.id), i = rows.indexOf(r), href = section.view?.(r); return (
          <tr key={id}>
            {section.status && <td><input type="checkbox" className="size-4 accent-ink align-middle" aria-label={`Select ${title(r)}`} checked={picked.includes(id)} onChange={() => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])} /></td>}
            {section.thumb && <td>{section.thumb(r) ? <img src={section.thumb(r)} alt="" loading="lazy" className="a-thumb" /> : <span className="a-thumb block" />}</td>}
            {cols.map((c, k) => <td key={c} className="max-w-[320px]">{k === 0 ? <button className="font-medium text-left min-h-11 hover:underline underline-offset-4" onClick={() => open(structuredClone(r))}>{cell(r, c)}</button> : <span className="line-clamp-2">{cell(r, c)}</span>}</td>)}
            {section.status && <td><button role="switch" className="switch align-middle" aria-checked={r.status === "active"} aria-label={`${title(r)} is live`} disabled={busy} onClick={() => act({ action: "status", ids: [id], status: r.status === "active" ? "draft" : "active" }, r.status === "active" ? "Moved to draft" : "Now live")} /></td>}
            <td className="pr-0!"><span className="flex justify-end items-center">
              {section.sortable && whole && <><button className="icon-btn min-w-9! disabled:opacity-25" aria-label={`Move ${title(r)} up`} disabled={busy || i === 0} onClick={() => shift(id, -1)}><Icon name="up" size={15} /></button><button className="icon-btn min-w-9! disabled:opacity-25" aria-label={`Move ${title(r)} down`} disabled={busy || i === rows.length - 1} onClick={() => shift(id, 1)}><Icon name="up" size={15} className="rotate-180" /></button></>}
              {href && <Link href={href} target="_blank" className="underlined min-h-11! mx-3">View</Link>}
              {section.copy && <button className="underlined min-h-11! mx-3" aria-label={`Copy ${title(r)}`} onClick={() => { const c = structuredClone(r); delete c.id; delete c.createdAt; if (c.name) c.name = `${c.name} copy`; if (c.text) c.text = `${c.text} (copy)`; open({ ...c, status: "draft", isCreate: true }); }}>Copy</button>}
              <button className="underlined min-h-11! ml-3" aria-label={`Edit ${title(r)}`} onClick={() => open(structuredClone(r))}>Edit</button></span></td>
          </tr>); })}</tbody>
      </table></div>
      {!shown.length && <p className="py-10 text-muted">{rows.length ? "Nothing matches." : "Nothing here yet."}</p>}
      <Dialog variant="wide" open={!!draft} onClose={close} title={draft?.isCreate ? "Add" : `Edit ${draft ? (sectionId === "content" ? PAGE_NAMES[String(draft.id)]?.[0] : title(draft)) : ""}`} foot={draft && <>{error && <p className="form-error mb-3" role="alert">{error}</p>}<div className="flex gap-2">
        {!draft.isCreate && !section.fixed && <button className="cta cta-line" disabled={busy} onClick={async () => { if (await confirmAction(`Delete ${title(draft)}? This cannot be undone.`, "Delete") && await remove(String(draft.id)) !== null) setDraft(null); }}>Delete</button>}
        <button className="cta" disabled={busy} onClick={async () => { if (await save(draft)) setDraft(null); }}>{busy ? "Saving" : "Save"}</button></div></>}>
        {draft && <div className="grid gap-5 py-4">{section.fields!.filter((f) => !f.when || f.when(draft)).map((f) => <FieldInput key={f.key + (f.type === "lines" ? draft.sizeSystem : "") + (f.type === "worth" ? draft.kind : "")} field={f} row={draft} value={draft[f.key]} onChange={(v) => set(f.key, v)} onMerge={(v) => setDraft((d) => ({ ...d!, ...v }))} options={options} />)}</div>}
      </Dialog>
    </>
  );
}

function FieldInput({ field: f, row, value, onChange, onMerge, options }: { field: Field; row: Row; value: unknown; onChange: (v: unknown) => void; onMerge: (v: Row) => void; options: OptionSets }) {
  const list = (Array.isArray(value) ? value : []) as Row[];
  const edit = (i: number, change: Row) => onChange(list.map((x, j) => (j === i ? { ...x, ...change } : x)));
  const drop = (i: number) => onChange(list.filter((_, j) => j !== i));
  const lift = (i: number) => { const n = [...list]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); };
  const hint = f.hint && <span className="font-normal text-muted">{f.hint}</span>;
  const tools = (i: number, name: string) => <span className="flex"><button type="button" className="icon-btn min-w-9! disabled:opacity-25" aria-label={`Move ${name} earlier`} disabled={i === 0} onClick={() => lift(i)}><Icon name="up" size={15} /></button><button type="button" className="icon-btn min-w-9!" aria-label={`Remove ${name}`} onClick={() => drop(i)}><Icon name="close" size={15} /></button></span>;
  const cash = (v: unknown, set: (n: number | null) => void) => <input type="number" min={0} step="0.01" defaultValue={v === null || v === undefined ? "" : Number(v) / 100} onChange={(e) => set(e.target.value === "" ? null : Math.round(Number(e.target.value) * 100))} />;
  const group = (body: React.ReactNode) => <fieldset><legend className="text-sm font-medium mb-2">{f.label} {hint}</legend>{body}</fieldset>;
  switch (f.type) {
    case "textarea": return <label className="field">{f.label}<textarea rows={f.rows ?? 4} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{hint}</label>;
    case "lines": return <label className="field">{f.label}<textarea rows={4} defaultValue={list.join("\n")} onChange={(e) => onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))} />{hint}</label>;
    case "money": return <label className="field">{f.label}{cash(value, (n) => onChange(n ?? (f.key === "freeOver" ? null : 0)))}{hint}</label>;
    case "worth": return row.kind === "fixed" ? <label className="field">Amount off (GH₵){cash(value, (n) => onChange(n ?? 0))}</label> : <label className="field">Percentage off<input type="number" min={1} max={100} value={String(value ?? "")} onChange={(e) => onChange(Number(e.target.value))} /></label>;
    case "number": return <label className="field">{f.label}<input type="number" min={0} value={String(value ?? "")} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />{hint}</label>;
    case "date": return <label className="field">{f.label}<input type="date" value={String(value ?? "").slice(0, 10)} onChange={(e) => onChange(e.target.value ? new Date(`${e.target.value}T23:59:59Z`).toISOString() : "")} />{hint}</label>;
    case "checkbox": return <label className="flex items-center gap-3 min-h-11"><input type="checkbox" className="size-[18px] accent-ink" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{f.label}</label>;
    case "select": { const o = (typeof f.options === "string" ? options[f.options] : f.options) as Opt, fit = f.options === "categories" ? o.filter((x) => x.department === row.department) : o; return <label className="field">{f.label}<select value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>{!fit.some((x) => x.value === value) && <option value="">Choose</option>}{fit.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>{hint}</label>; }
    case "multi": { const o = (typeof f.options === "string" ? options[f.options] : f.options).filter((x) => x.value !== row.id), have = (value as string[]) ?? []; return group(<div className="grid grid-cols-2 sm:grid-cols-3 max-h-60 overflow-y-auto border border-line px-3">{o.map((x) => <label key={x.value} className="flex items-center gap-2.5 min-h-10 text-[.9rem]"><input type="checkbox" className="size-4 accent-ink" checked={have.includes(x.value)} onChange={() => onChange(have.includes(x.value) ? have.filter((v) => v !== x.value) : [...have, x.value])} />{x.label}</label>)}</div>); }
    case "image": return group(<>{!!value && <img src={String(value)} alt="" className="w-full max-h-64 object-cover mb-3 bg-paper" />}<MediaPicker kind="image" label={value ? "Upload a replacement" : "Upload an image"} onPick={onChange} /></>);
    case "model": return group(<div className="flex gap-5 items-end">{!!value && <img src={String(value)} alt="" className="h-64 bg-paper" />}<Upload kind="model" label={value ? "Replace photograph" : "Upload photograph"} onDone={(r) => onMerge({ image: r.src, near: r.near, far: r.far, cutout: !!r.cutout })} /></div>);
    case "colours": return group(<>{list.map((c, i) => <div key={i} className="grid grid-cols-[64px_minmax(0,1fr)_52px_auto] gap-x-3 gap-y-1 items-center mb-4"><img src={String(c.image)} alt="" className="w-16 h-16 object-contain bg-paper row-span-2" /><input className="input" aria-label={`Name of colour ${i + 1}`} value={String(c.name)} onChange={(e) => edit(i, { name: e.target.value })} /><input type="color" aria-label={`Value of colour ${i + 1}`} className="w-full h-[50px]" value={String(c.hex)} onChange={(e) => edit(i, { hex: e.target.value })} />{tools(i, String(c.name))}<span className="col-span-3 flex flex-wrap items-center gap-x-5 gap-y-1"><MediaPicker kind="image" label="Replace photograph" onPick={(src) => edit(i, { image: src, preview: false })} /><label className="flex items-center gap-2 text-sm min-h-11"><input type="checkbox" className="size-4 accent-ink" checked={!!c.preview} onChange={(e) => edit(i, { preview: e.target.checked })} />Digital colour preview</label></span></div>)}<MediaPicker kind="image" label="Add a colour" onPick={(src) => onChange([...list, { id: "", name: "New colour", hex: "#888888", image: src }])} /></>);
    case "gallery": return group(<>{list.map((g, i) => <div key={`${g.src}${i}`} className="grid grid-cols-[64px_minmax(0,1fr)_auto] gap-3 items-start mb-4"><img src={String(g.src)} alt="" className="w-16 h-16 object-contain bg-paper" /><span className="grid gap-2"><input className="input" aria-label="Description for screen readers" placeholder="Description for screen readers" value={String(g.alt)} onChange={(e) => edit(i, { alt: e.target.value })} /><span className="grid grid-cols-2 gap-2"><input className="input" aria-label="Caption" placeholder="Caption (optional)" value={String(g.caption ?? "")} onChange={(e) => edit(i, { caption: e.target.value })} /><select className="input" aria-label="Type of photograph" value={String(g.kind)} onChange={(e) => edit(i, { kind: e.target.value })}><option value="worn">On a model</option><option value="detail">Detail</option><option value="cutout">Product only</option></select></span></span>{tools(i, "photograph")}</div>)}<MediaPicker kind="image" label="Add a photograph" onPick={(src) => onChange([...list, { src, alt: "", kind: "detail", caption: "" }])} /></>);
    case "videos": return group(<>{list.map((g, i) => <div key={`${g.src}${i}`} className="grid grid-cols-[96px_minmax(0,1fr)_auto] gap-3 items-center mb-3"><video src={String(g.src)} className="w-24 h-16 bg-black" muted preload="metadata" /><input className="input" aria-label="Video title" value={String(g.title)} onChange={(e) => edit(i, { title: e.target.value })} />{tools(i, "video")}</div>)}<MediaPicker kind="video" label="Add a video" onPick={(src) => onChange([...list, { src, title: "Product video" }])} /></>);
    case "code": return <label className="field">{f.label}<input value={String(value ?? "")} readOnly={!row.isCreate} className={row.isCreate ? "uppercase" : "bg-paper!"} onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />{row.isCreate ? hint : null}</label>;
    default: return <label className="field">{f.label}<input value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />{hint}</label>;
  }
}
