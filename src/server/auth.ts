import "server-only";
import { createHmac, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import type { PublicUser, User } from "@/lib/types";
import { store } from "./store";

const scrypt = promisify(scryptCb) as (p: string, s: string, n: number) => Promise<Buffer>;
const COOKIE = "forma_session";
const ADMIN_ID = "admin";
const WEEK = 60 * 60 * 24 * 7;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing. Run `npm run setup`.");
  return s;
}
const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}
async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return same((await scrypt(password, salt, 64)).toString("hex"), hash ?? "");
}
const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");
/** The admin password is part of the admin signature, so changing it ends every admin session. */
const seal = (id: string, exp: string | number) => sign(`${id}.${exp}${id === ADMIN_ID ? `.${process.env.ADMIN_PASSWORD}` : ""}`);
export const publicUser = ({ passwordHash: _, ...user }: User): PublicUser => user;

async function startSession(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + WEEK;
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, `${userId}.${exp}.${seal(userId, exp)}`, { httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: WEEK });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

const adminUser = (): PublicUser => ({ id: ADMIN_ID, email: process.env.ADMIN_EMAIL ?? "", name: "FORMA Admin", phone: "", role: "admin", createdAt: "" });

export async function currentUser(): Promise<PublicUser | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, mac] = raw.split(".");
  if (!id || !exp || !mac || !same(mac, seal(id, exp)) || Number(exp) * 1000 < Date.now()) return null;
  if (id === ADMIN_ID) return process.env.ADMIN_PASSWORD ? adminUser() : null;
  const user = await store.get("users", id);
  return user && !user.disabled ? publicUser(user) : null;
}
export async function requireAdmin() {
  const user = await currentUser();
  if (user?.role !== "admin") throw new HttpError(403, "Admin access is required.");
  return user;
}

const normal = (email: string) => email.trim().toLowerCase();

export async function register(input: { email: string; name: string; password: string }) {
  const email = normal(input.email);
  const passwordHash = await hashPassword(input.password);
  const user: User = { id: randomUUID(), email, name: input.name.trim(), phone: "", role: "customer", passwordHash, createdAt: new Date().toISOString() };
  await store.transact(["users"], ({ users }) => {
    if (email === normal(process.env.ADMIN_EMAIL ?? "") || users.some((u) => u.email === email)) throw new HttpError(409, "An account with this email already exists.");
    users.push(user);
  });
  await startSession(user.id);
  return publicUser(user);
}

export async function login(rawEmail: string, password: string) {
  const email = normal(rawEmail);
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD && email === normal(ADMIN_EMAIL)) {
    if (!same(sign(password), sign(ADMIN_PASSWORD))) throw new HttpError(401, "Email or password is incorrect.");
    await startSession(ADMIN_ID);
    return adminUser();
  }
  const user = (await store.list("users")).find((u) => u.email === email);
  // hash even when the account is unknown, so timing does not reveal which emails exist
  const ok = await checkPassword(password, user?.passwordHash ?? `${"0".repeat(32)}:${"0".repeat(128)}`);
  if (!user || !ok) throw new HttpError(401, "Email or password is incorrect.");
  if (user.disabled) throw new HttpError(403, "This account is closed. Contact us if you think that is a mistake.");
  await startSession(user.id);
  return publicUser(user);
}

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
