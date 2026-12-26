"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useUi } from "@/lib/store";
import { SECTIONS } from "./schema";
export function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname(), router = useRouter();
  const groups = [...new Set(SECTIONS.map((s) => s.group))];
  const link = "flex justify-between py-1.5 text-[.9rem] text-muted hover:text-ink aria-[current=page]:text-ink aria-[current=page]:font-medium";
  return (
    <nav aria-label="Admin" className="no-print border-line max-lg:border-b lg:border-r p-5 lg:sticky lg:top-0 lg:h-svh lg:overflow-y-auto">
      <Link href="/admin" className="logo inline-block text-[1.6rem]!" aria-label="Admin overview">FORMA<sup>®</sup></Link>
      <label className="field mt-4 lg:hidden">Section<select value={path} onChange={(e) => router.push(e.target.value)}><option value="/admin">Overview</option>{SECTIONS.map((s) => <option key={s.id} value={`/admin/${s.id}`}>{s.title}{badges[s.id] ? ` (${badges[s.id]})` : ""}</option>)}</select></label>
      <div className="max-lg:hidden mt-5"><Link href="/admin" aria-current={path === "/admin" ? "page" : undefined} className={`${link} mb-4`}>Overview</Link>{groups.map((g) => <div key={g} className="mb-5"><p className="micro mb-1">{g}</p>{SECTIONS.filter((s) => s.group === g).map((s) => <Link key={s.id} href={`/admin/${s.id}`} aria-current={path === `/admin/${s.id}` ? "page" : undefined} className={link}>{s.title}{s.id !== "inventory" && badges[s.id] > 0 && <span className="tabular-nums text-ink font-medium" aria-label={`${badges[s.id]} waiting`}>{badges[s.id]}</span>}</Link>)}</div>)}</div>
      <div className="flex lg:grid gap-x-5 justify-items-start"><Link href="/" className="underlined text-sm! min-h-11!">View shop</Link><button className="underlined text-sm! min-h-11!" onClick={async () => { try { await api("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); } catch (x) { useUi.getState().say((x as Error).message); } }}>Sign out</button></div>
    </nav>
  );
}
