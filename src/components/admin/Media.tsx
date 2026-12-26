"use client";
 
import { useRouter } from "next/navigation";
import { useState } from "react";
import { day } from "@/lib/orders";
import type { MediaItem } from "@/lib/types";
import { confirmAction } from "./Confirm";
import { Upload } from "./Upload";
import { useSave } from "./useSave";
type Item = MediaItem & { used: string[]; builtIn?: boolean };
export function Media({ rows }: { rows: Item[] }) {
  const router = useRouter(), { save, remove, error, busy } = useSave("media"), [tab, setTab] = useState("uploads"), [q, setQ] = useState("");
  const fits = (m: Item, t: string) => (t === "uploads" ? !m.builtIn : t === "unused" ? !m.builtIn && !m.used.length : !!m.builtIn), shown = rows.filter((m) => fits(m, tab) && m.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><input className="input max-w-xs" type="search" aria-label="Find a file" placeholder="Find" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="a-tabs" role="group" aria-label="Files">{[["uploads", "Uploads"], ["unused", "Not used"], ["shop", "Came with the shop"]].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l} ({rows.filter((m) => fits(m, k)).length})</button>)}</div>
        <span className="flex gap-2 ml-auto"><Upload kind="image" label="Upload a photograph" onDone={() => { setTab("uploads"); router.refresh(); }} /><Upload kind="video" label="Upload a video" onDone={() => { setTab("uploads"); router.refresh(); }} /></span></div>
      {error && <p className="form-error mt-4" role="alert">{error}</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-x-4 gap-y-9 mt-7">{shown.map((m) => <figure key={m.src} className="min-w-0">
        {m.kind === "video" ? <video src={m.src} controls preload="metadata" className="w-full aspect-[.85] bg-black" /> : <a href={m.src} target="_blank" rel="noreferrer" aria-label={`Open ${m.name}`}><img src={m.src} alt="" loading="lazy" className="w-full aspect-[.85] object-contain bg-paper" /></a>}
        <figcaption className="mt-2">{m.builtIn ? <span className="block truncate text-[.925rem]">{m.name}</span> : <input className="w-full text-[.925rem] min-h-11 bg-transparent border-b border-line focus:border-ink outline-none" aria-label={`Name of ${m.name}`} defaultValue={m.name} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== m.name) void save({ id: m.id, name: v }, "Renamed"); }} />}
          <span className="block text-sm text-muted mt-1">{m.used.length ? `Used by ${m.used.join(", ")}` : "Not used"}{!m.builtIn && `. ${day(m.createdAt)}`}</span>
          {!m.builtIn && <button className="underlined text-sm! min-h-11! disabled:text-muted" disabled={busy || m.used.length > 0} onClick={async () => { if (await confirmAction(`Delete ${m.name}? The file is removed for good.`, "Delete")) void remove(m.id); }}>Delete</button>}</figcaption></figure>)}</div>
      {!shown.length && <p className="py-10 text-muted">{tab === "unused" ? "Every upload is in use." : "Nothing here yet. Files uploaded in any section are listed here."}</p>}
    </>
  );
}
