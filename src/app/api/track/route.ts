import { body, email, limit, route, text } from "@/server/http";
import { findOrder } from "@/server/orders";
export const POST = route(async (req) => {
  limit(req, "track", 20, 60);
  const b = await body(req);
  return findOrder(text(b.id, "Order number", { max: 20 }), email(b.email));
});
