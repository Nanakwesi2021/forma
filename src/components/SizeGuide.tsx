"use client";
import { useState } from "react";
import type { SizeSystem } from "@/lib/types";
import { APPAREL, EU, suggest, WAIST } from "@/lib/sizes";

const TABS = { apparel: ["Tops", "Chest"], waist: ["Bottoms", "Waist"], eu: ["Shoes", "Foot length"] } as const;
type Sys = keyof typeof TABS;
export function SizeGuide({ system = "apparel", onPick }: { system?: SizeSystem; onPick?: (size: string) => void }) {
  const [tab, setTab] = useState<Sys>(system === "one" ? "apparel" : system);
  const [inches, setInches] = useState(false);
  const [value, setValue] = useState("");
  const show = (cm: number) => (inches ? (cm / 2.54).toFixed(1) : String(cm));
  const cm = Number(value) * (inches ? 2.54 : 1);
  const result = value ? suggest(tab, cm) : null;
  const rows = tab === "apparel" ? APPAREL.map((r) => [r[0], show(r[1]), show(r[2])]) : tab === "waist" ? WAIST.map((r) => [r[0], show(r[1])]) : EU.map((r) => [r[0], show(r[1])]);
  return (
    <div>
      <div className="flex justify-between items-center border-b border-line">
        <div className="flex gap-6" role="group" aria-label="Type">{(Object.keys(TABS) as Sys[]).map((k) => <button key={k} aria-pressed={k === tab} onClick={() => { setTab(k); setValue(""); }} className="min-h-12 text-[.95rem] text-muted aria-pressed:text-ink aria-pressed:font-medium aria-pressed:shadow-[inset_0_-2px_0_#151514]">{TABS[k][0]}</button>)}</div>
        <button className="min-h-11 text-sm underline underline-offset-4" onClick={() => { setInches(!inches); setValue(""); }}>Show {inches ? "cm" : "inches"}</button>
      </div>
      <label className="field mt-6">Your {TABS[tab][1].toLowerCase()} ({inches ? "inches" : "cm"})<input type="number" inputMode="decimal" min={0} step="0.1" value={value} onChange={(e) => setValue(e.target.value)} /></label>
      <div className="min-h-[74px] py-3 text-[.95rem]" aria-live="polite">{value && (result ? <span className="flex items-center justify-between gap-4 min-h-11">We suggest {tab === "eu" ? "EU " : ""}{result}.{onPick && tab === system && <button className="underlined" onClick={() => onPick(result)}>Use this size</button>}</span> : <span className="block pt-2.5">That is outside our size range. Check the measurement and unit.</span>)}</div>
      <table className="w-full text-left text-[.95rem] tabular-nums"><thead><tr className="border-b border-line">{["Size", ...(tab === "apparel" ? ["Chest", "Waist"] : [TABS[tab][1]])].map((h) => <th key={h} className="py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]} className={`border-b border-line ${result === r[0] ? "bg-paper font-medium" : ""}`}>{r.map((c, i) => <td key={i} className="py-3">{c}</td>)}</tr>)}</tbody></table>
      <p className="text-sm text-muted mt-5 leading-normal">Measure over bare skin or a thin layer. For shoes, stand on paper and measure from heel to longest toe. Between two sizes, take the larger.</p>
    </div>
  );
}
