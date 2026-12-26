"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useUi } from "@/lib/store";
/** Sends one change to a section, reports the outcome, then refreshes the server-rendered page. */
export function useSave(table: string) {
  const router = useRouter(), say = useUi((s) => s.say);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const run = async <T,>(method: "PUT" | "DELETE" | "POST", body: unknown, done: string): Promise<T | null> => {
    setBusy(true); setError("");
    try { const r = await api<T>(`/api/admin/${table}`, { method, body }); say(done); router.refresh(); return r; }
    catch (e) { setError((e as Error).message); return null; } finally { setBusy(false); }
  };
  return {
    save: <T,>(row: unknown, done = "Saved") => run<T>("PUT", row, done),
    remove: (id: string) => run("DELETE", { id }, "Deleted"),
    act: (body: { action: "reorder" | "status"; ids: string[]; status?: string }, done = "Saved") => run("POST", body, done),
    error, busy, setError,
  };
}
export async function upload(file: File, kind: "image" | "model" | "video") {
  const form = new FormData(); form.set("file", file); form.set("kind", kind);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form }), data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "The upload failed.");
  return data as { src: string; near?: string; far?: string; cutout?: boolean };
}
