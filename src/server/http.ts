import "server-only";
import { NextResponse } from "next/server";
import { HttpError } from "./auth";

const hits = new Map<string, { n: number; until: number }>();
/** Small in-memory limiter. Replace with a shared store when running more than one instance. */
export function limit(req: Request, bucket: string, max: number, seconds: number) {
  const key = `${bucket}:${req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local"}`;
  const now = Date.now(), hit = hits.get(key);
  if (hits.size > 5000) for (const [k, h] of hits) if (h.until < now) hits.delete(k);
  if (!hit || hit.until < now) { hits.set(key, { n: 1, until: now + seconds * 1000 }); return; }
  if (++hit.n > max) throw new HttpError(429, "Too many attempts. Wait a minute and try again.");
}

/**
 * Limits wrong passwords per account. The sender's address can be faked in a header, so it cannot be the only limit.
 * Correct sign-ins clear the count.
 */
export async function guardAccount<T>(account: string, attempt: () => Promise<T>, max = 10, seconds = 60): Promise<T> {
  const key = `account:${account}`, now = Date.now(), hit = hits.get(key);
  if (hit && hit.until >= now && hit.n >= max) throw new HttpError(429, "Too many attempts. Wait a minute and try again.");
  try {
    const result = await attempt();
    hits.delete(key);
    return result;
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) { const live = hits.get(key); if (live && live.until >= now) live.n++; else hits.set(key, { n: 1, until: now + seconds * 1000 }); }
    throw e;
  }
}

function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  // sandboxed frames and some redirects send the word "null", which is not an address
  const host = URL.canParse(origin) ? new URL(origin).host : null;
  if (host !== req.headers.get("host")) throw new HttpError(403, "Request blocked.");
}

type Handler<C> = (req: Request, ctx: C) => Promise<unknown>;
export const route = <C = unknown>(fn: Handler<C>) => async (req: Request, ctx: C) => {
  try {
    if (req.method !== "GET") assertSameOrigin(req);
    const out = await fn(req, ctx);
    return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
};

export async function body(req: Request): Promise<Record<string, unknown>> {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, "The request was not readable.");
  return data as Record<string, unknown>;
}
export function text(v: unknown, label: string, { min = 1, max = 200 } = {}) {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length < min) throw new HttpError(422, min > 1 ? `${label} needs at least ${min} characters.` : `${label} is required.`);
  if (s.length > max) throw new HttpError(422, `${label} is too long.`);
  return s;
}
/** Passwords are never trimmed: a space is part of what the person chose. */
export function password(v: unknown, min = 1) {
  if (typeof v !== "string" || v.length < min) throw new HttpError(422, min > 1 ? `Password needs at least ${min} characters.` : "Password is required.");
  if (v.length > 200) throw new HttpError(422, "Password is too long.");
  return v;
}
export function email(v: unknown) {
  const s = text(v, "Email", { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) throw new HttpError(422, "Enter a valid email address.");
  return s;
}
