"use client";
import Link from "next/link";
import { useState } from "react";
import { download } from "@/lib/csv";
import { money } from "@/lib/money";
import { day, STATUS_LABEL } from "@/lib/orders";
import type { Message, Order, PublicUser } from "@/lib/types";
import { Dialog } from "../Dialog";
import { confirmAction } from "./Confirm";
import { useSave } from "./useSave";

interface Person { key: string; name: string; email: string; phone: string; user?: PublicUser; orders: Order[]; spent: number; last: string }
/** Accounts and guests together, matched by email. */
function people(users: PublicUser[], orders: Order[]): Person[] {
  const map = new Map<string, Person>();
  for (const u of users) map.set(u.email, { key: u.id, name: u.name, email: u.email, phone: u.phone, user: u, orders: [], spent: 0, last: u.createdAt });
  for (const o of orders) {
    const owner = o.userId ? users.find((u) => u.id === o.userId)?.email : undefined, email = owner ?? o.email;
    const p = map.get(email) ?? { key: email, name: o.address.name, email, phone: o.address.phone, orders: [], spent: 0, last: o.createdAt };
    p.orders.push(o); p.phone ||= o.address.phone; if (o.createdAt > p.last) p.last = o.createdAt;
    if (o.status !== "cancelled" && o.paymentStatus !== "refunded") p.spent += o.total;
    map.set(email, p);
  }
  return [...map.values()].sort((a, b) => b.last.localeCompare(a.last));
}
export function Customers({ users, orders }: { users: PublicUser[]; orders: Order[] }) {
  const all = people(users, orders), [q, setQ] = useState(""), [tab, setTab] = useState("all"), [openKey, setOpenKey] = useState<string | null>(null);
  const { save, remove, error, busy } = useSave("users");
  const fits = (p: Person, t: string) => t === "all" || (t === "account") === !!p.user;
  const shown = all.filter((p) => fits(p, tab) && `${p.name} ${p.email} ${p.phone}`.toLowerCase().includes(q.toLowerCase())), person = all.find((p) => p.key === openKey);
  if (!all.length) return <p className="py-10 text-muted">No customers yet. Accounts and guest orders both appear here.</p>;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mb-4"><input className="input max-w-xs" type="search" aria-label="Find a customer" placeholder="Name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="a-tabs" role="group" aria-label="Type">{[["all", "All"], ["account", "Accounts"], ["guest", "Guests"]].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l} ({all.filter((p) => fits(p, k)).length})</button>)}</div>
        <button className="a-btn ml-auto" onClick={() => download("forma-customers.csv", [["Name", "Email", "Phone", "Type", "Orders", "Spent", "Last active"], ...shown.map((p) => [p.name, p.email, p.phone, p.user ? "Account" : "Guest", p.orders.length, p.spent / 100, p.last])])}>Download spreadsheet</button></div>
      <div className="overflow-x-auto"><table className="a-table"><thead><tr>{["Name", "Email", "Type", "Orders", "Spent", "Last active"].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{shown.map((p) => <tr key={p.key}><td><button className="font-medium min-h-11 text-left hover:underline underline-offset-4" onClick={() => setOpenKey(p.key)}>{p.name}</button></td><td>{p.email}</td><td>{p.user ? (p.user.disabled ? "Closed account" : "Account") : "Guest"}</td><td>{p.orders.length}</td><td>{money(p.spent)}</td><td>{day(p.last)}</td></tr>)}</tbody></table></div>
      {!shown.length && <p className="py-10 text-muted">No one matches.</p>}
      <Dialog open={!!person} onClose={() => setOpenKey(null)} title={person?.name ?? "Customer"} foot={person?.user && <>{error && <p className="form-error mb-3" role="alert">{error}</p>}<div className="flex gap-2">
        <button className="cta cta-line" disabled={busy} onClick={async () => { if (await confirmAction(`Delete ${person.name}'s account? Their orders stay on record. This cannot be undone.`, "Delete account") && await remove(person.user!.id) !== null) setOpenKey(null); }}>Delete</button>
        <button className="cta" disabled={busy} onClick={() => save({ id: person.user!.id, disabled: !person.user!.disabled }, person.user!.disabled ? "Account reopened" : "Account closed")}>{person.user.disabled ? "Reopen account" : "Close account"}</button></div></>}>
        {person && <div className="py-4"><p className="leading-relaxed"><a className="underline underline-offset-4 break-all" href={`mailto:${person.email}`}>{person.email}</a>{person.phone && <><br /><a className="underline underline-offset-4" href={`tel:${person.phone}`}>{person.phone}</a></>}<br />{person.user ? `Account since ${day(person.user.createdAt)}` : "Guest, no account"}{person.user?.disabled && ". Closed: they cannot sign in."}</p>
          <h3 className="title-3 mt-8 mb-2">Orders</h3>{person.orders.length ? person.orders.map((o) => <Link key={o.id} href={`/admin/orders?order=${o.id}`} className="flex justify-between border-t border-line py-3 hover:bg-paper"><span>{o.id}<span className="block text-sm text-muted">{day(o.createdAt)}</span></span><span className="text-right">{money(o.total)}<span className="block text-sm text-muted">{STATUS_LABEL[o.status]}</span></span></Link>) : <p className="text-muted">No orders yet.</p>}</div>}
      </Dialog>
    </>
  );
}

export function Messages({ rows }: { rows: Message[] }) {
  const { save, remove, error, busy } = useSave("messages"), [tab, setTab] = useState<"open" | "done">("open");
  const shown = rows.filter((m) => !!m.handled === (tab === "done"));
  if (!rows.length) return <p className="py-10 text-muted">No messages yet. They arrive from the contact page.</p>;
  return <><div className="a-tabs mb-3" role="group" aria-label="Status">{(["open", "done"] as const).map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === "open" ? "To answer" : "Closed"} ({rows.filter((m) => !!m.handled === (t === "done")).length})</button>)}</div>{error && <p className="form-error mb-2" role="alert">{error}</p>}
    {shown.map((m) => <article key={m.id} className="border-t border-line py-6 max-w-3xl"><h2 className="text-[1.05rem] tracking-[-.02em]">{m.topic}</h2><p className="text-sm text-muted mt-1">{m.name}, {m.email}, {day(m.createdAt)}</p><p className="mt-3 whitespace-pre-wrap leading-relaxed break-words">{m.body}</p>
      <div className="flex flex-wrap gap-2 mt-4"><a className="a-btn solid" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic}`)}&body=${encodeURIComponent(`Hello ${m.name},\n\n`)}`}>Reply by email</a><button className="a-btn" disabled={busy} onClick={() => save({ id: m.id, handled: !m.handled }, m.handled ? "Reopened" : "Closed")}>{m.handled ? "Reopen" : "Mark as answered"}</button><button className="a-btn" disabled={busy} onClick={async () => { if (await confirmAction(`Delete this message from ${m.name}? This cannot be undone.`, "Delete")) void remove(m.id); }}>Delete</button></div></article>)}
    {!shown.length && <p className="py-10 text-muted">{tab === "open" ? "All answered." : "Nothing closed yet."}</p>}</>;
}
