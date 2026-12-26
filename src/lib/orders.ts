import type { OrderStatus } from "./types.ts";
export const STATUS_LABEL: Record<OrderStatus, string> = { placed: "Order placed", packed: "Packed", dispatched: "On its way", delivered: "Delivered", cancelled: "Cancelled" };
export const ORDER_STEPS: OrderStatus[] = ["placed", "packed", "dispatched", "delivered"];
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const PAYMENT_LABEL = { sandbox: "simulated, nothing charged", due: "to pay on delivery", paid: "paid", refunded: "refunded" } as const;
export const RETURN_LABEL = { requested: "Your return request is being reviewed.", approved: "Your return is approved. We will refund you once we have checked the pieces.", refunded: "Your return is complete and refunded.", declined: "Your return request was declined. Contact us if you have a question." } as const;
