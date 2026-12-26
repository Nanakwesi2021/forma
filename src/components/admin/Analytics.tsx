"use client";
import { useState } from "react";
import { niceMax, report, type Sale } from "@/lib/analytics";
import { download } from "@/lib/csv";
import { money } from "@/lib/money";
import type { Product } from "@/lib/types";
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function SalesPlot({ daily }: { daily: { d: string; total: number; orders: number }[] }) {
  const top = niceMax(Math.max(...daily.map((x) => x.total)));
  return <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
    <div className="flex flex-col justify-between text-xs text-muted text-right h-[220px] -my-1.5 tabular-nums"><span>{money(top)}</span><span>{money(top / 2)}</span><span>0</span></div>
    <div className="plot bg-[linear-gradient(#e6e6e2,#e6e6e2)] bg-[length:100%_1px] bg-no-repeat bg-[position:0_50%]" role="group" aria-label="Sales by day">{daily.map((x) => <div key={x.d} className="bar" tabIndex={x.total ? 0 : -1} aria-label={`${short(x.d)}: ${money(x.total)}, ${x.orders} orders`}><i style={{ height: `${(x.total / top) * 100}%` }} /><span className="tip"><b className="font-medium">{money(x.total)}</b><br />{short(x.d)}, {x.orders} {x.orders === 1 ? "order" : "orders"}</span></div>)}</div>
    <span /><div className="flex justify-between text-xs text-muted mt-2"><span>{short(daily[0].d)}</span><span>{short(daily[Math.floor(daily.length / 2)].d)}</span><span>{short(daily.at(-1)!.d)}</span></div></div>;
}
const Change = ({ now, was }: { now: number; was: number }) => <span className="block text-sm text-muted mt-1">{was ? `${now >= was ? "Up" : "Down"} ${Math.abs(Math.round(((now - was) / was) * 100))}% on the period before` : now ? "Nothing in the period before" : ""}</span>;
function Ranked({ title, rows, cash }: { title: string; rows: [string, number][]; cash?: boolean }) {
  const most = rows[0]?.[1] || 1;
  return <section><h2 className="title-3 mb-3">{title}</h2>{rows.length ? <ul>{rows.slice(0, 8).map(([k, v]) => <li key={k} className="grid grid-cols-[minmax(110px,150px)_minmax(0,1fr)_auto] gap-3 items-center py-1.5 text-[.925rem]"><span className="truncate">{k[0].toUpperCase() + k.slice(1)}</span><span className="h-2.5 bg-ink rounded-r-[4px] min-w-0.5" style={{ width: `${(v / most) * 100}%` }} /><span className="tabular-nums text-right">{cash ? money(v) : v}</span></li>)}</ul> : <p className="text-muted">Nothing in this period.</p>}</section>;
}
export function Analytics({ sales, products }: { sales: Sale[]; products: Pick<Product, "id" | "department">[] }) {
  const [days, setDays] = useState(30), [table, setTable] = useState(false), r = report(sales, days, undefined, products);
  return (
    <div className="grid gap-12">
      <div className="flex flex-wrap items-center gap-4"><div className="a-tabs" role="group" aria-label="Period">{[7, 30, 90, 365].map((d) => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>{d === 365 ? "12 months" : `${d} days`}</button>)}</div>
        <button className="a-btn ml-auto" onClick={() => download(`forma-sales-${days}-days.csv`, [["Date", "Sales (GHS)", "Orders"], ...r.daily.map((x) => [x.d, x.total / 100, x.orders])])}>Download spreadsheet</button></div>
      <dl className="grid grid-cols-2 xl:grid-cols-4 gap-y-8 gap-x-4">
        {([["Sales", money(r.sales), <Change key="a" now={r.sales} was={r.before.sales} />], ["Orders", r.orders, <Change key="b" now={r.orders} was={r.before.orders} />], ["Average order", money(r.average), <span key="c" className="block text-sm text-muted mt-1">{r.units} pieces sold</span>], ["Customers", r.customers, <span key="d" className="block text-sm text-muted mt-1">{r.lost} cancelled or refunded</span>]] as const).map(([k, v, extra]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd><span className="text-[2.1rem] tracking-[-.05em] leading-tight">{v}</span>{extra}</dd></div>)}</dl>
      <section><div className="flex justify-between items-baseline mb-5"><h2 className="title-3">Sales by day</h2><button className="underlined text-sm! min-h-11!" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Show chart" : "Show table"}</button></div>
        {!r.orders ? <p className="text-muted">No sales in this period.</p> : table ? <div className="max-h-80 overflow-y-auto"><table className="a-table"><thead><tr><th>Date</th><th>Sales</th><th>Orders</th></tr></thead><tbody>{r.daily.filter((x) => x.orders).reverse().map((x) => <tr key={x.d}><td>{short(x.d)}</td><td>{money(x.total)}</td><td>{x.orders}</td></tr>)}</tbody></table></div> : <SalesPlot daily={r.daily} />}</section>
      <div className="grid xl:grid-cols-2 gap-x-14 gap-y-12"><Ranked title="Best sellers, by pieces" rows={r.products} /><Ranked title="Departments" rows={r.departments} cash /><Ranked title="Delivery zones" rows={r.zones} cash /><Ranked title="Payment methods" rows={r.payments} cash /><Ranked title="Discount codes, money off" rows={r.codes} cash /></div>
      <p className="text-sm text-muted">Test orders only. Cancelled and refunded orders are left out of sales.</p>
    </div>
  );
}
