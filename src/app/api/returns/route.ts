import { randomUUID } from "node:crypto";
import { HttpError } from "@/server/auth";
import { body, email, limit, route, text } from "@/server/http";
import { findOrder } from "@/server/orders";
import { store } from "@/server/store";
export const POST = route(async (req) => {
  limit(req, "return", 10, 60);
  const b = await body(req), order = await findOrder(text(b.orderId, "Order number", { max: 20 }), email(b.email));
  if (order.status !== "delivered") throw new HttpError(409, "A return can be started once the order is delivered.");
  const reason = text(b.reason, "Reason", { max: 1000 });
  await store.transact(["returns"], ({ returns }) => {
    if (returns.some((r) => r.orderId === order.id && r.status !== "declined")) throw new HttpError(409, "A return is already open for this order.");
    returns.push({ id: randomUUID(), orderId: order.id, email: order.email, reason, status: "requested", createdAt: new Date().toISOString() });
  });
});
