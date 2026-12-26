"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Order } from "@/lib/types";
import { OrderDetails } from "./OrderDetails";
export function TrackForm() {
  const [order, setOrder] = useState<Order | null>(null), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  return (
    <>
      <form className="grid sm:grid-cols-[1fr_1.4fr_auto] gap-4 items-end max-w-[860px]" onSubmit={async (e) => {
        e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setError("");
        try { setOrder(await api<Order>("/api/track", { body: { id: f.get("id"), email: f.get("email") } })); } catch (x) { setOrder(null); setError((x as Error).message); }
        setBusy(false);
      }}>
        <label className="field">Order number<input name="id" required placeholder="FM-000000" autoComplete="off" /></label>
        <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
        <button className="cta w-auto! min-h-[50px]!" disabled={busy}>{busy ? "Looking" : "Track"}</button>
      </form>
      {error && <p className="form-error mt-4" role="alert">{error}</p>}
      {order && <section className="mt-16" aria-label={`Order ${order.id}`}><h2 className="display-2 mb-8">{order.id}</h2><OrderDetails key={order.id} order={order} /></section>}
    </>
  );
}
