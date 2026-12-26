"use client";
import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { useUi } from "@/lib/store";
import type { Order } from "@/lib/types";
import { OrderDetails } from "./OrderDetails";
const never = () => () => undefined;
const read = () => { try { return sessionStorage.getItem("forma-order"); } catch { return null; } };
export function Confirmation() {
  const recent = useUi((s) => s.lastOrder), stored = useSyncExternalStore(never, read, () => undefined);
  const order = useMemo<Order | null | undefined>(() => { if (recent) return recent; if (stored === undefined) return undefined; try { return JSON.parse(stored ?? "null"); } catch { return null; } }, [recent, stored]);
  if (order === undefined) return <div className="min-h-[60vh]" />;
  if (!order) return <div className="wrap pt-24 min-h-[60vh] grid content-start justify-items-start gap-6"><h1 className="display">No recent order</h1><p className="text-lg text-muted">Look up an order with its number and your email.</p><Link className="cta w-auto!" href="/track-order">Track an order</Link></div>;
  return (
    <div className="wrap pt-[clamp(34px,8vh,96px)]">
      <h1 className="display">Thank you, {order.address.name.split(" ")[0]}.</h1>
      <p className="mt-5 text-lg leading-normal max-w-[56ch]">Your order number is <strong className="font-medium">{order.id}</strong>. Keep it with the email {order.email} to track this order.</p>
      <p className="mt-2 mb-12 text-muted">This is a preview store: the order is recorded, nothing was charged and nothing will ship.</p>
      <OrderDetails order={order} />
      <div className="flex flex-wrap gap-3 mt-12"><Link className="cta w-auto!" href="/shop-the-look">Keep shopping</Link><Link className="cta cta-line w-auto!" href="/track-order">Track this order</Link></div>
    </div>
  );
}
