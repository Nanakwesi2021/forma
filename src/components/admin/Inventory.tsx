"use client";
 
import { useEffect, useMemo, useRef, useState } from "react";
import { download, parseCsv } from "@/lib/csv";
import type { InventoryRow, Product } from "@/lib/types";
import { useUi } from "@/lib/store";
import { useSave } from "./useSave";

/** Edits are kept as differences, so only the cells you touch are sent. */
export function Inventory({ rows, products }: { rows: InventoryRow[]; products: Product[] }) {
  const { save, error, busy, setError } = useSave("inventory"), say = useUi((s) => s.say), file = useRef<HTMLInputElement>(null);
  const [edits, setEdits] = useState<Record<string, number>>({}), [q, setQ] = useState(""), [tab, setTab] = useState("all");
  const stock = useMemo(() => new Map(rows.map((r) => [r.id, r.stock])), [rows]);
  const cells = useMemo(() => products.flatMap((p) => p.colours.flatMap((c) => p.sizes.map((s) => ({ p, c, s, key: `${c.id}|${s}`, now: stock.get(p.id)?.[`${c.id}|${s}`] ?? 0 })))), [products, stock]);
  const fits = (n: number, t: string) => t === "all" || (t === "low" ? n > 0 && n <= 3 : n <= 0);
  const shown = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) && cells.some((x) => x.p === p && fits(x.now, tab)));
  const changes = Object.entries(edits).flatMap(([k, to]) => { const at = k.indexOf("|"), id = k.slice(0, at), key = k.slice(at + 1), from = stock.get(id)?.[key] ?? 0; return from === to ? [] : [{ id, key, from, to }]; });
  const set = (id: string, key: string, n: number) => setEdits((e) => ({ ...e, [`${id}|${key}`]: Math.max(0, Math.floor(n) || 0) }));
  // a saved edit is let go only once the fresh figure has arrived, so the old one never flashes back
  const [seen, setSeen] = useState(stock);
  if (seen !== stock) { setSeen(stock); setEdits((e) => Object.fromEntries(Object.entries(e).filter(([k, n]) => { const at = k.indexOf("|"); return stock.get(k.slice(0, at))?.[k.slice(at + 1)] !== n; }))); }
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (changes.length) e.preventDefault(); }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [changes.length]);

  const load = async (f: File) => {
    const [head, ...body] = parseCsv(await f.text()), col = (n: string) => head?.findIndex((h) => h.trim().toLowerCase() === n) ?? -1;
    const [a, b, c, d] = ["product id", "colour id", "size", "stock"].map(col);
    if ([a, b, c, d].some((i) => i < 0)) { setError("The file needs these columns: Product ID, Colour ID, Size and Stock. Download the spreadsheet to get them."); return; }
    const next: Record<string, number> = {}; let skipped = 0;
    for (const r of body) { const id = r[a]?.trim(), key = `${r[b]?.trim()}|${r[c]?.trim()}`, n = Number(r[d]); if (stock.get(id)?.[key] === undefined || !Number.isInteger(n) || n < 0 || r[d].trim() === "") skipped++; else next[`${id}|${key}`] = n; }
    setError(""); setEdits((e) => ({ ...e, ...next })); const n = Object.keys(next).length; say(`${n} ${n === 1 ? "row" : "rows"} read${skipped ? `, ${skipped} skipped` : ""}. Check them, then save.`);
  };
  const count = (t: string) => cells.filter((x) => fits(x.now, t)).length;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-6"><input className="input max-w-xs" type="search" aria-label="Find a product" placeholder="Find a product" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="a-tabs" role="group" aria-label="Stock">{[["all", "All sizes"], ["low", "Three or fewer"], ["out", "Sold out"]].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l} ({count(k)})</button>)}</div>
        <span className="flex gap-2 ml-auto"><button className="a-btn" onClick={() => download("forma-stock.csv", [["Product ID", "Product", "Colour ID", "Colour", "Size", "Stock"], ...cells.map((x) => [x.p.id, x.p.name, x.c.id, x.c.name, x.s, x.now])])}>Download spreadsheet</button><button className="a-btn" onClick={() => file.current?.click()}>Upload spreadsheet</button><input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void load(f); e.target.value = ""; }} /></span></div>
      {shown.map((p) => <section key={p.id} className="border-t border-line py-6 grid lg:grid-cols-[210px_minmax(0,1fr)] gap-5">
        <div className="flex gap-3"><img src={p.colours[0].image} alt="" className="a-thumb" /><div><h2 className="text-[1rem] tracking-[-.02em]">{p.name}</h2><p className="text-sm text-muted">{cells.filter((x) => x.p === p).reduce((n, x) => n + (edits[`${p.id}|${x.key}`] ?? x.now), 0)} in stock{p.status === "draft" && ", draft"}</p></div></div>
        <div className="overflow-x-auto pb-1"><table><thead><tr><th><span className="sr-only">Colour</span></th>{p.sizes.map((s) => <th key={s} className="px-1 pb-1.5 text-sm font-medium text-center">{s}</th>)}</tr></thead><tbody>{p.colours.map((c) => <tr key={c.id}><th scope="row" className="pr-5 font-normal text-left text-sm whitespace-nowrap min-w-[120px]"><i className="inline-block size-3.5 rounded-full align-[-2px] mr-2 shadow-[inset_0_0_0_1px_#0003]" style={{ background: c.hex }} />{c.name}</th>
          {p.sizes.map((s) => { const key = `${c.id}|${s}`, was = stock.get(p.id)?.[key] ?? 0, n = edits[`${p.id}|${key}`] ?? was; return <td key={s} className="p-1"><input type="number" min={0} inputMode="numeric" aria-label={`${p.name}, ${c.name}, ${s}`} className={`input w-[68px]! min-h-11! px-1! py-0! text-center ${n !== was ? "font-medium! shadow-[inset_0_0_0_2px_#151514]!" : ""} ${n ? (n <= 3 ? "bg-[#f3efe4]!" : "") : "bg-paper! text-alert"}`} value={n} onChange={(e) => set(p.id, key, Number(e.target.value))} /></td>; })}</tr>)}</tbody></table></div></section>)}
      {!shown.length && <p className="py-10 text-muted">Nothing matches.</p>}
      {(changes.length > 0 || error) && <div className="save-bar">{error ? <p className="form-error flex-1" role="alert">{error}</p> : <p className="flex-1">{changes.length} {changes.length === 1 ? "change" : "changes"} not saved</p>}<button className="a-btn" onClick={() => { setEdits({}); setError(""); }}>Undo all</button><button className="a-btn solid" disabled={busy || !changes.length} onClick={async () => { await save({ changes }, "Stock saved"); }}>{busy ? "Saving" : "Save stock"}</button></div>}
    </>
  );
}
