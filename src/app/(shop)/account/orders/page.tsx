import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OrderDetails } from "@/components/OrderDetails";
import { Icon } from "@/components/Icon";
import { money } from "@/lib/money";
import { day, STATUS_LABEL } from "@/lib/orders";
import { currentUser } from "@/server/auth";
import { withReturn } from "@/server/orders";
import { store } from "@/server/store";
export const metadata: Metadata = { title: "Order History", robots: { index: false } };
export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/account/orders");
  const orders = (await store.list("orders")).filter((o) => o.userId === user.id).reverse(),
    detailed = await Promise.all(orders.map(withReturn));
  return (
    <div className="wrap pt-[clamp(34px,8vh,96px)] min-h-[60vh]">
      <h1 className="display mb-12">Order History</h1>
      {detailed.length ? detailed.map((o) => <details key={o.id} className="fold"><summary className="gap-4 min-h-[76px]!"><span>{o.id}<span className="block text-sm text-muted font-normal">{day(o.createdAt)}</span></span><span className="ml-auto text-right">{money(o.total)}<span className="block text-sm text-muted font-normal">{STATUS_LABEL[o.status]}</span></span><Icon name="plus" size={17} /></summary><div className="py-8"><OrderDetails order={o} /></div></details>)
        : <div className="grid gap-6 justify-items-start"><p className="text-lg text-muted">You have not placed an order yet.</p><Link className="cta w-auto!" href="/shop-the-look">Shop the looks</Link></div>}
    </div>
  );
}
