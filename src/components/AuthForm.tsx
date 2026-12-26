"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import type { PublicUser } from "@/lib/types";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const router = useRouter();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const isNew = mode === "register", q = next === "/account" ? "" : `?next=${encodeURIComponent(next)}`;
  return (
    <div className="wrap pt-[clamp(34px,9vh,110px)] grid lg:grid-cols-2 gap-12 min-h-[60vh]">
      <h1 className="display">{isNew ? "Create an account" : "Sign in"}</h1>
      <form className="grid gap-5 max-w-[460px] w-full content-start" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError("");
        try {
          const user = await api<PublicUser>(`/api/auth/${mode}`, { body: Object.fromEntries(new FormData(e.currentTarget)) });
          router.push(user.role === "admin" && next === "/account" ? "/admin" : next); router.refresh();
        } catch (x) { setError((x as Error).message); setBusy(false); }
      }}>
        {isNew && <label className="field">Full name<input name="name" required autoComplete="name" maxLength={100} /></label>}
        <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="field">Password<input name="password" type="password" required minLength={isNew ? 8 : 1} autoComplete={isNew ? "new-password" : "current-password"} />{isNew && <span className="text-muted font-normal">At least 8 characters</span>}</label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="cta" disabled={busy}>{busy ? "One moment" : isNew ? "Create account" : "Sign in"}</button>
        <p className="text-muted">{isNew ? <>Already have an account? <Link className="text-ink underline underline-offset-4" href={`/login${q}`}>Sign in</Link></> : <>New here? <Link className="text-ink underline underline-offset-4" href={`/register${q}`}>Create an account</Link></>}</p>
      </form>
    </div>
  );
}
