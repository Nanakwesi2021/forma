import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { currentUser } from "@/server/auth";
import { store } from "@/server/store";
export const metadata: Metadata = { title: "Account", robots: { index: false } };
export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");
  const orders = (await store.list("orders")).filter((o) => o.userId === user.id);
  return (
    <div className="wrap pt-[clamp(34px,8vh,96px)] min-h-[60vh]">
      <h1 className="display mb-14">Hello, {user.name.split(" ")[0]}.</h1>
      <div className="grid lg:grid-cols-2 gap-x-[8vw] gap-y-14">
        <AccountForm user={user} />
        <nav aria-label="Account" className="border-t border-line h-fit">{[["Order history", "/account/orders", orders.length ? `${orders.length} ${orders.length === 1 ? "order" : "orders"}` : "No orders yet"], ["Wishlist", "/wishlist", "Saved pieces and outfits"], ["Track an order", "/track-order", "Use an order number"]].map(([t, h, s]) => <Link key={h} href={h} className="flex justify-between items-center min-h-[76px] border-b border-line hover:bg-paper"><span className="title-3">{t}</span><span className="text-sm text-muted">{s}</span></Link>)}</nav>
      </div>
    </div>
  );
}
