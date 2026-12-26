import { phone } from "@/server/address";
import { currentUser, HttpError, publicUser } from "@/server/auth";
import { body, route, text } from "@/server/http";
import { store } from "@/server/store";
export const PUT = route(async (req) => {
  const me = await currentUser();
  if (me?.role !== "customer") throw new HttpError(401, "Sign in to continue.");
  const b = await body(req), name = text(b.name, "Name", { max: 100 }), tel = b.phone ? phone(b.phone) : "";
  return store.transact(["users"], ({ users }) => {
    const u = users.find((x) => x.id === me.id);
    if (!u) throw new HttpError(401, "Sign in to continue.");
    u.name = name; u.phone = tel;
    return publicUser(u);
  });
});
