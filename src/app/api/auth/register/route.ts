import { register } from "@/server/auth";
import { body, email, limit, password, route, text } from "@/server/http";
export const POST = route(async (req) => {
  limit(req, "register", 10, 60);
  const b = await body(req);
  return register({ email: email(b.email), name: text(b.name, "Name", { max: 100 }), password: password(b.password, 8) });
});
