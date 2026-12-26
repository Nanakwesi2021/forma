"use client";
 
import Link from "next/link";
import { useState } from "react";
import { download } from "@/lib/csv";
import { money } from "@/lib/money";
import { day, ORDER_STEPS, STATUS_LABEL } from "@/lib/orders";
import type { Order, OrderStatus, ReturnRequest } from "@/lib/types";
import { Icon } from "../Icon";
import { confirmAction } from "./Confirm";
import { useSave } from "./useSave";

export const PAY: Record<Order["paymentStatus"], string> = { sandbox: "Simulated", due: "To collect", paid: "Paid", refunded: "Refunded" };
const NEXT: Partial<Record<OrderStatus, [OrderStatus, string]>> = { placed: ["packed", "Mark as packed"], packed: ["dispatched", "Mark as dispatched"], dispatched: ["delivered", "Mark as delivered"] };
const TABS: ("all" | OrderStatus)[] = ["all", ...ORDER_STEPS, "cancelled"];

export function Orders({ rows, focus }: { rows: Order[]; focus?: string }) {
  const [q, setQ] = useState(focus ?? ""), [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const shown = rows.filter((o) => (tab === "all" || o.status === tab) && `${o.id} ${o.email} ${o.address.name} ${o.address.phone}`.toLowerCase().includes(q.trim().toLowerCase()));
  if (!rows.length) return <p className="py-10 text-muted">No orders yet. Place a test order in the shop to see one here.</p>;
  const csv = () => download("forma-orders.csv", [["Order", "Date", "Status", "Name", "Email", "Phone", "Address", "City", "Region", "Pieces", "Subtotal", "Discount", "Code", "Delivery", "Total", "Payment", "Payment status", "Tracking"],
    ...shown.map((o) => [o.id, o.createdAt, o.status, o.address.name, o.email, o.address.phone, o.address.line1, o.address.city, o.address.region, o.lines.map((l) => `${l.qty} x ${l.name} ${l.colour} ${l.size}`).join("; "), o.subtotal / 100, o.discount / 100, o.discountCode ?? "", o.shipping / 100, o.total / 100, o.paymentMethod, PAY[o.paymentStatus], o.tracking ?? ""])]);
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-2"><input className="input max-w-xs" type="search" aria-label="Find an order" placeholder="Number, name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="a-tabs" role="group" aria-label="Status">{TABS.map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === "all" ? "All" : STATUS_LABEL[t]} ({t === "all" ? rows.length : rows.filter((o) => o.status === t).length})</button>)}</div>
        <button className="a-btn ml-auto" onClick={csv} disabled={!shown.length}>Download spreadsheet</button></div>
      {shown.map((o) => <OrderRow key={o.id} o={o} open={o.id === focus} />)}
      {!shown.length && <p className="py-10 text-muted">No orders match.</p>}
    </>
  );
}

function OrderRow({ o, open }: { o: Order; open: boolean }) {
  const { save, error, busy } = useSave("orders");
  const [notes, setNotes] = useState(o.notes ?? ""), [tracking, setTracking] = useState(o.tracking ?? "");
  const next = NEXT[o.status], changed = notes !== (o.notes ?? "") || tracking !== (o.tracking ?? "");
  return (
    <details className="fold" open={open}>
      <summary className="gap-4 min-h-[68px]!"><span className="min-w-0">{o.id}<span className="block text-sm text-muted font-normal truncate">{day(o.createdAt)}, {o.address.name}</span></span><span className="ml-auto text-right">{money(o.total)}<span className="block text-sm text-muted font-normal">{STATUS_LABEL[o.status]}{o.paymentStatus === "due" && o.status !== "cancelled" && ", payment to collect"}</span></span><Icon name="plus" size={16} /></summary>
      <div className="grid xl:grid-cols-[1.3fr_1fr] gap-x-12 gap-y-8 pt-3 pb-9">
        <div>
          <ul>{o.lines.map((l) => <li key={l.productId + l.colourId + l.size} className="flex items-center gap-4 py-2.5 border-b border-line"><img src={l.image} alt="" className="a-thumb" /><span className="flex-1">{l.name}<span className="block text-sm text-muted">{l.colour}, {l.size}</span></span><span className="text-sm">{l.qty} × {money(l.price)}</span></li>)}</ul>
          <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-[.925rem] mt-4 [&>dd]:text-right"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd>{o.discount > 0 && <><dt>Discount ({o.discountCode})</dt><dd>−{money(o.discount)}</dd></>}<dt>Delivery ({o.zone})</dt><dd>{o.shipping ? money(o.shipping) : "Free"}</dd><dt className="font-medium">Total</dt><dd className="font-medium">{money(o.total)}</dd></dl>
          <ol className="mt-6 text-sm text-muted grid gap-1">{o.history.map((h) => <li key={h.status}>{STATUS_LABEL[h.status]}, {new Date(h.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</li>)}</ol>
        </div>
        <div className="grid gap-5 content-start">
          <p className="text-[.95rem] leading-relaxed">{o.address.name}<br />{o.address.line1}<br />{o.address.city}, {o.address.region}<br /><a className="underline underline-offset-4" href={`tel:${o.address.phone}`}>{o.address.phone}</a><br /><a className="underline underline-offset-4 break-all" href={`mailto:${o.email}?subject=${encodeURIComponent(`Your FORMA order ${o.id}`)}`}>{o.email}</a>{o.address.notes && <><br />Customer note: {o.address.notes}</>}</p>
          <p className="text-[.95rem]">{o.paymentMethod}. {o.status === "cancelled" && o.paymentStatus === "due" ? "Nothing to collect" : PAY[o.paymentStatus]}.</p>
          <label className="field">Courier tracking, shown to the customer<input value={tracking} maxLength={200} onChange={(e) => setTracking(e.target.value)} /></label>
          <label className="field">Staff notes, never shown to the customer<textarea rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {changed && <button className="a-btn solid" disabled={busy} onClick={() => save({ id: o.id, notes, tracking }, "Order saved")}>Save details</button>}
            {next && <button className={`a-btn ${changed ? "" : "solid"}`} disabled={busy} onClick={() => save({ id: o.id, status: next[0], notes, tracking }, "Order updated")}>{next[1]}</button>}
            {o.paymentStatus === "due" && o.status !== "cancelled" && <button className="a-btn" disabled={busy} onClick={() => save({ id: o.id, paid: true }, "Marked as paid")}>Mark as paid</button>}
            <Link className="a-btn" href={`/admin/slip/${o.id}`}>Packing slip</Link>
            {(o.status === "placed" || o.status === "packed") && <button className="a-btn" disabled={busy} onClick={async () => { if (await confirmAction(`Cancel ${o.id}? Its pieces go back into stock.`, "Cancel order")) void save({ id: o.id, status: "cancelled" }, "Order cancelled"); }}>Cancel order</button>}
          </div>
        </div>
      </div>
    </details>
  );
}

export function Returns({ rows, orders }: { rows: ReturnRequest[]; orders: Order[] }) {
  const [tab, setTab] = useState<"open" | "done">("open");
  const isOpen = (r: ReturnRequest) => r.status === "requested" || r.status === "approved", shown = rows.filter((r) => isOpen(r) === (tab === "open"));
  if (!rows.length) return <p className="py-10 text-muted">No return requests. Customers can start one from a delivered order.</p>;
  return <><div className="a-tabs mb-3" role="group" aria-label="Status">{(["open", "done"] as const).map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === "open" ? "Open" : "Finished"} ({rows.filter((r) => isOpen(r) === (t === "open")).length})</button>)}</div>
    {shown.map((r) => <ReturnRow key={r.id} r={r} order={orders.find((o) => o.id === r.orderId)} />)}{!shown.length && <p className="py-10 text-muted">Nothing here.</p>}
    <p className="text-sm text-muted mt-6">Marking a refund records it. It does not move any money.</p></>;
}
function ReturnRow({ r, order }: { r: ReturnRequest; order?: Order }) {
  const { save, error, busy } = useSave("returns"), [restock, setRestock] = useState(true);
  const go = (status: string, done: string) => save({ id: r.id, status, restock: status === "refunded" && restock }, done);
  return (
    <article className="border-t border-line py-6 grid lg:grid-cols-[1fr_auto] gap-5">
      <div><h2 className="text-[1.05rem] tracking-[-.02em]"><Link className="underline underline-offset-4" href={`/admin/orders?order=${r.orderId}`}>{r.orderId}</Link>, <span className="capitalize">{r.status}</span></h2>
        <p className="text-sm text-muted mt-1">{day(r.createdAt)}, <a className="underline underline-offset-4" href={`mailto:${r.email}?subject=${encodeURIComponent(`Your return for ${r.orderId}`)}`}>{r.email}</a></p>
        <p className="mt-3 max-w-[60ch]">{r.reason}</p>
        {order && <p className="text-sm text-muted mt-3">{order.lines.map((l) => `${l.qty} × ${l.name}, ${l.colour}, ${l.size}`).join("; ")}. {money(order.total)}.</p>}{r.restocked && <p className="text-sm text-muted">Pieces returned to stock.</p>}{error && <p className="form-error mt-2" role="alert">{error}</p>}</div>
      <div className="flex flex-wrap gap-2 content-start">
        {r.status === "requested" && <><button className="a-btn solid" disabled={busy} onClick={() => go("approved", "Return approved")}>Approve</button><button className="a-btn" disabled={busy} onClick={() => go("declined", "Return declined")}>Decline</button></>}
        {r.status === "approved" && <><label className="flex items-center gap-2.5 text-sm min-h-11 mr-2"><input type="checkbox" className="size-4 accent-ink" checked={restock} onChange={(e) => setRestock(e.target.checked)} />Put the pieces back in stock</label><button className="a-btn solid" disabled={busy} onClick={() => go("refunded", "Marked as refunded")}>Mark as refunded</button></>}
      </div>
    </article>
  );
}
