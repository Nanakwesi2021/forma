"use client";
 
import { createContext, useContext, useState } from "react";
import { Dialog } from "../Dialog";
import { Upload } from "./Upload";
export interface LibraryItem { src: string; kind: "image" | "video"; name: string }
const Library = createContext<LibraryItem[]>([]);
export const LibraryProvider = Library.Provider;
/** Upload something new, or reuse a file that is already in the shop. */
export function MediaPicker({ kind, label, onPick }: { kind: "image" | "video"; label: string; onPick: (src: string) => void }) {
  const items = useContext(Library).filter((m) => m.kind === kind), [open, setOpen] = useState(false), [q, setQ] = useState("");
  const shown = items.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <span className="inline-flex flex-wrap gap-2">
      <Upload kind={kind} label={label} onDone={(r) => onPick(r.src)} />
      {items.length > 0 && <button type="button" className="a-btn" onClick={() => setOpen(true)}>Choose from library</button>}
      <Dialog variant="wide" open={open} onClose={() => setOpen(false)} title="Library">
        {open && <><input className="input my-3" type="search" aria-label="Find a file" placeholder="Find" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">{shown.map((m) => <button key={m.src} type="button" className="text-left min-w-0 group" onClick={() => { onPick(m.src); setOpen(false); }}>{m.kind === "video" ? <video src={m.src} preload="metadata" muted className="w-full aspect-[.85] bg-black" /> : <img src={m.src} alt="" loading="lazy" className="w-full aspect-[.85] object-contain bg-paper group-hover:outline-2 outline-ink" />}<span className="block text-[.8rem] text-muted truncate mt-1">{m.name}</span></button>)}</div>
          {!shown.length && <p className="py-10 text-muted">Nothing matches that name.</p>}</>}
      </Dialog>
    </span>
  );
}
