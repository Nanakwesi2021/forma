import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/PrintButton";
import { money } from "@/lib/money";
import { day } from "@/lib/orders";
import { currentUser } from "@/server/auth";
import { store } from "@/server/store";
export default async function Slip({ params }: { params: Promise<{ id: string }> }) {
  if ((await currentUser())?.role !== "admin") return null;
  const o = await store.get("orders", (await params).id);
  if (!o) notFound();
  return (
    <div className="max-w-[760px]">
      <div className="no-print flex gap-2 mb-10"><PrintButton /><Link className="a-btn" href={`/admin/orders?order=${o.id}`}>Back to order</Link></div>
      <div className="flex justify-between items-start"><p className="logo">FORMA<sup>®</sup></p><div className="text-right"><h1 className="title-3">{o.id}</h1><p className="text-sm text-muted mt-1">{day(o.createdAt)}</p></div></div>
      <div className="grid grid-cols-2 gap-8 my-10 leading-relaxed"><div><h2 className="micro mb-2">Deliver to</h2><p>{o.address.name}<br />{o.address.line1}<br />{o.address.city}, {o.address.region}<br />{o.address.phone}</p></div><div><h2 className="micro mb-2">Delivery</h2><p>{o.zone}{o.tracking && <><br />{o.tracking}</>}{o.address.notes && <><br />{o.address.notes}</>}</p>{o.paymentStatus === "due" && <p className="mt-3 font-medium">Collect {money(o.total)} on delivery</p>}</div></div>
      <table className="a-table"><thead><tr><th>Piece</th><th>Colour</th><th>Size</th><th>Quantity</th></tr></thead><tbody>{o.lines.map((l) => <tr key={l.productId + l.colourId + l.size}><td className="py-3!">{l.name}</td><td>{l.colour}</td><td>{l.size}</td><td>{l.qty}</td></tr>)}</tbody></table>
    </div>
  );
}
