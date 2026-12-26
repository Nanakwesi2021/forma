"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useUi } from "@/lib/store";
import type { PublicUser } from "@/lib/types";
export function AccountForm({ user }: { user: PublicUser }) {
  const router = useRouter(), [note, setNote] = useState<[string, boolean] | null>(null);
  return (
    <form className="grid gap-5" onSubmit={async (e) => { e.preventDefault(); try { await api("/api/account", { method: "PUT", body: Object.fromEntries(new FormData(e.currentTarget)) }); setNote(["Details saved", true]); router.refresh(); } catch (x) { setNote([(x as Error).message, false]); } }}>
      <h2 className="title-3">Your details</h2>
      <label className="field">Email<input value={user.email} readOnly className="bg-paper!" /></label>
      <label className="field">Full name<input name="name" required defaultValue={user.name} autoComplete="name" /></label>
      <label className="field">Phone<input name="phone" type="tel" defaultValue={user.phone} autoComplete="tel" /></label>
      {note && <p role="status" className={note[1] ? "" : "form-error"}>{note[0]}</p>}
      <div className="flex gap-3"><button className="cta w-auto!">Save details</button><button type="button" className="cta cta-line w-auto!" onClick={async () => { try { await api("/api/auth/logout", { method: "POST" }); router.push("/"); router.refresh(); } catch (x) { useUi.getState().say((x as Error).message); } }}>Sign out</button></div>
    </form>
  );
}
