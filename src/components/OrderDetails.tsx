"use client";
import Image from "next/image";
import { useState } from "react";
import { api } from "@/lib/api";
import { money } from "@/lib/money";
import { day, ORDER_STEPS as STEPS, PAYMENT_LABEL, RETURN_LABEL, STATUS_LABEL } from "@/lib/orders";
import type { Order } from "@/lib/types";
import { TotalRows } from "./Totals";


export function OrderDetails({ order }: { order: Order }) {
  const reached = STEPS.indexOf(order.status);
  return (
    <div className="grid lg:grid-cols-[1.4fr_1fr] gap-x-[6vw] gap-y-10">
      <div>
        {order.status === "cancelled" ? <p className="title-3 mb-8">This order was cancelled.</p> : (
          <ol className="grid grid-cols-4 gap-1.5 mb-10">{STEPS.map((s, i) => { const at = order.history.find((h) => h.status === s)?.at; return <li key={s} aria-current={i === reached ? "step" : undefined} className={`border-t-2 pt-3 text-[.85rem] leading-tight ${i <= reached ? "border-ink font-medium" : "border-line text-muted"}`}>{STATUS_LABEL[s]}{at && <span className="block text-muted font-normal mt-1">{day(at)}</span>}</li>; })}</ol>
        )}
        <ul>{order.lines.map((l) => <li key={`${l.productId}${l.colourId}${l.size}`} className="flex gap-4 items-center border-t border-line py-4"><Image src={l.image} alt="" width={140} height={154} sizes="70px" className="w-[70px] h-[77px] object-contain bg-paper p-1" /><span className="flex-1"><span className="block font-medium">{l.name}</span><span className="block text-sm text-muted">{l.colour}, {l.size}, quantity {l.qty}</span></span><span>{money(l.price * l.qty)}</span></li>)}</ul>
        {order.returnStatus ? <p className="mt-6">{RETURN_LABEL[order.returnStatus]}</p> : order.status === "delivered" && <ReturnForm order={order} />}
      </div>
      <div className="grid gap-7 content-start">
        <div><h3 className="micro mb-2">Delivering to</h3><p className="leading-relaxed">{order.address.name}<br />{order.address.line1}<br />{order.address.city}, {order.address.region}<br />{order.address.phone}</p></div>
        {order.status !== "delivered" && order.status !== "cancelled" && <div><h3 className="micro mb-2">Estimated delivery</h3><p>{order.eta}</p></div>}
        {order.tracking && <div><h3 className="micro mb-2">Courier tracking</h3><p className="break-words">{order.tracking}</p></div>}
        <div><h3 className="micro mb-2">Payment</h3><p>{order.paymentMethod}, {PAYMENT_LABEL[order.paymentStatus]}</p></div>
        <TotalRows totals={order} zoneChosen />
      </div>
    </div>
  );
}
function ReturnForm({ order }: { order: Order }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [state, setState] = useState("");
  if (state === "sent") return <p className="mt-6" role="status">Return requested. We will reply to {order.email}.</p>;
  if (!open) return <button className="underlined mt-6" onClick={() => setOpen(true)}>Start a return</button>;
  return <form className="grid gap-4 mt-6 max-w-lg" onSubmit={async (e) => { e.preventDefault(); try { await api("/api/returns", { body: { orderId: order.id, email: order.email, reason } }); setState("sent"); } catch (x) { setState((x as Error).message); } }}>
    <label className="field">What would you like to return, and why?<textarea rows={3} required maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} /></label>{state && <p className="form-error" role="alert">{state}</p>}<button className="cta w-auto! justify-self-start">Request return</button></form>;
}
