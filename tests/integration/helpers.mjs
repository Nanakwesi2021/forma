import { readFileSync } from "node:fs";
export const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const env = Object.fromEntries(readFileSync(new URL("../../.env.local", import.meta.url), "utf8").split("\n").filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
let n = 0;
/** A browser-like client with its own cookie jar and its own rate-limit bucket. */
export function client() {
  let cookie = ""; const ip = `10.${process.pid % 250}.${Math.floor(Math.random() * 250)}.${++n % 250}`;
  return async (path, { method, body, form, headers = {} } = {}) => {
    const res = await fetch(BASE + path, { method: method ?? (body || form ? "POST" : "GET"), redirect: "manual", headers: { cookie, "x-forwarded-for": ip, ...(body ? { "content-type": "application/json" } : {}), ...headers }, body: form ?? (body ? JSON.stringify(body) : undefined) });
    const set = res.headers.getSetCookie().find((c) => c.startsWith("forma_session")); if (set) cookie = set.split(";")[0];
    const type = res.headers.get("content-type") ?? "";
    return { status: res.status, headers: res.headers, data: type.includes("json") ? await res.json() : type.startsWith("text") ? await res.text() : Buffer.from(await res.arrayBuffer()) };
  };
}
export async function admin() {
  const c = client(), r = await c("/api/auth/login", { body: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD } });
  if (r.status !== 200) throw new Error("admin sign-in failed");
  return c;
}
export const address = { name: "Ama Test", phone: "024 000 0000", line1: "1 Test Street", city: "Accra", region: "Greater Accra", notes: "" };
export const order = (lines, extra = {}) => ({ lines, zoneId: "accra", paymentId: "momo", email: "ama@example.test", address, ...extra });
