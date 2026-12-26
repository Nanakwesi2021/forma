import { login } from "@/server/auth";
import { body, email, guardAccount, limit, password, route } from "@/server/http";
export const POST = route(async (req) => {
  limit(req, "login", 10, 60);
  const b = await body(req);
  const mail = email(b.email), pass = password(b.password);
  return guardAccount(mail, () => login(mail, pass));
});
