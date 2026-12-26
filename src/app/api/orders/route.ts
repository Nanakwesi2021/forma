import { revalidatePath } from "next/cache";
import { parseAddress } from "@/server/address";
import { currentUser } from "@/server/auth";
import { body, email, limit, route, text } from "@/server/http";
import { parseLines, placeOrder } from "@/server/orders";
export const POST = route(async (req) => {
  limit(req, "order", 20, 60);
  const b = await body(req), user = await currentUser();
  const order = await placeOrder({
    lines: parseLines(b.lines), code: b.code ? text(b.code, "Discount code", { max: 40 }) : undefined, paymentId: text(b.paymentId, "Payment method"),
    email: email(b.email), address: parseAddress(b.address), userId: user?.role === "customer" ? user.id : null,
  });
  revalidatePath("/", "layout"); // stock changed
  return order;
});
