import Link from "next/link";
import { SalesPlot } from "@/components/admin/Analytics";
import { SECTIONS } from "@/components/admin/schema";
import { report } from "@/lib/analytics";
import { money } from "@/lib/money";
import { day, STATUS_LABEL } from "@/lib/orders";
import { currentUser } from "@/server/auth";
import { todo } from "@/server/admin";
import { store } from "@/server/store";

export default async function Overview() {
  if ((await currentUser())?.role !== "admin") return null;
  const [n, orders, activity] = await Promise.all([todo(), store.list("orders"), store.list("activity")]);
  const week = report(orders, 14), tasks: [number, string, string, string][] = [[n.orders, "order to pack or send", "orders to pack or send", "/admin/orders"], [n.returns, "return to review", "returns to review", "/admin/returns"], [n.messages, "message to answer", "messages to answer", "/admin/messages"], [n.inventory, "size sold out", "sizes sold out", "/admin/inventory"]];
  return (
    <>
      <h1 className="display-2">Overview</h1>
      <ul className="mt-8 border-t border-ink">{tasks.map(([k, a, b, h]) => <li key={h}><Link href={h} className="flex items-baseline gap-5 border-b border-line py-4 hover:bg-paper"><span className={`text-[2rem] tracking-[-.05em] leading-none tabular-nums min-w-14 ${k ? "" : "text-muted"}`}>{k}</span><span className={k ? "" : "text-muted"}>{k === 1 ? a : b}</span></Link></li>)}</ul>
      <section className="mt-14"><div className="flex justify-between items-baseline mb-5"><h2 className="title-3">{money(week.sales)} in the last 14 days</h2><Link className="underlined text-sm! min-h-11!" href="/admin/analytics">Sales analytics</Link></div>{week.orders ? <SalesPlot daily={week.daily} /> : <p className="text-muted">Sales appear here after the first test order.</p>}</section>
      <div className="grid xl:grid-cols-2 gap-x-14 gap-y-12 mt-14">
        <section><h2 className="title-3 mb-3">Latest orders</h2>{orders.length ? orders.slice(-6).reverse().map((o) => <Link key={o.id} href={`/admin/orders?order=${o.id}`} className="flex justify-between border-t border-line py-3 hover:bg-paper"><span>{o.id}<span className="block text-sm text-muted">{o.address.name}, {day(o.createdAt)}</span></span><span className="text-right">{money(o.total)}<span className="block text-sm text-muted">{STATUS_LABEL[o.status]}</span></span></Link>) : <p className="text-muted">No orders yet.</p>}</section>
        <section><h2 className="title-3 mb-3">Recent changes</h2>{activity.length ? <ul className="max-h-[420px] overflow-y-auto">{activity.slice(0, 40).map((a) => <li key={a.id} className="border-t border-line py-3 text-[.925rem]">{a.action}: {a.item}<span className="block text-sm text-muted">{SECTIONS.find((s) => s.table === a.section)?.title ?? a.section}, {new Date(a.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></li>)}</ul> : <p className="text-muted">Changes made in the admin are listed here.</p>}</section>
      </div>
    </>
  );
}
