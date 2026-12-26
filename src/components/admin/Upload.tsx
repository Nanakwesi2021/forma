"use client";
import { useState } from "react";
import { upload } from "./useSave";
export function Upload({ kind, label, onDone }: { kind: "image" | "model" | "video"; label: string; onDone: (r: Awaited<ReturnType<typeof upload>>) => void }) {
  const [state, setState] = useState("");
  return (
    <span className="inline-grid gap-1">
      <label className="cta cta-line w-auto! min-h-11! text-sm! has-focus-visible:outline-2 outline-offset-2">{state === "busy" ? "Uploading" : label}
        <input type="file" className="sr-only" accept={kind === "video" ? "video/mp4,video/webm" : "image/png,image/jpeg,image/webp,image/avif"} disabled={state === "busy"} onChange={async (e) => { const input = e.currentTarget, f = input.files?.[0]; if (!f) return; setState("busy"); try { onDone(await upload(f, kind)); setState(""); } catch (x) { setState((x as Error).message); } input.value = ""; }} /></label>
      {state && state !== "busy" && <span className="form-error" role="alert">{state}</span>}
    </span>
  );
}
