/** One test per bug found in review. Each was written first and seen to fail. */
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Look, Order } from "@/lib/types";
import { seed, tempData } from "../support/data";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => jar.set(k, v), delete: (k: string) => jar.delete(k) }),
  headers: async () => new Headers(),
}));

let data: Awaited<ReturnType<typeof tempData>>;
beforeAll(async () => { data = await tempData(); });
afterAll(() => data.remove());
beforeEach(() => {
  jar.clear();
  vi.stubEnv("FORMA_DATA_DIR", data.dir); vi.stubEnv("SESSION_SECRET", "s".repeat(40)); vi.stubEnv("ADMIN_EMAIL", "boss@forma.test"); vi.stubEnv("ADMIN_PASSWORD", "first-password");
});
const post = (headers: Record<string, string>, body: unknown = {}) => new Request("http://shop.test/api/x", { method: "POST", headers: { host: "shop.test", ...headers }, body: JSON.stringify(body) });

describe("security", () => {
  test("a password cannot be guessed without limit by faking the sender's address", async () => {
    const { POST } = await import("@/app/api/auth/login/route");
    const codes: number[] = [];
    for (let i = 0; i < 14; i++) codes.push((await POST(post({ "x-forwarded-for": `9.9.9.${i}` }, { email: "boss@forma.test", password: "wrong" }), {})).status);
    expect(codes).toContain(429);
  });
  test("a request with an opaque origin is refused, not a server error", async () => {
    const { route } = await import("@/server/http");
    const res = await route(async () => ({ ok: true }))(post({ origin: "null" }), {});
    expect(res.status).toBe(403);
  });
  test("changing the admin password signs out existing admin sessions", async () => {
    const { currentUser, login } = await import("@/server/auth");
    await login("boss@forma.test", "first-password");
    expect((await currentUser())?.role).toBe("admin");
    vi.stubEnv("ADMIN_PASSWORD", "second-password");
    expect(await currentUser()).toBeNull();
  });
  test("spaces in a password are kept exactly as typed", async () => {
    const register = (await import("@/app/api/auth/register/route")).POST, login = (await import("@/app/api/auth/login/route")).POST;
    expect((await register(post({}, { email: "space@forma.test", name: "Space", password: " padded pass " }), {})).status).toBe(200);
    expect((await login(post({}, { email: "space@forma.test", password: "padded pass" }), {})).status).toBe(401);
    expect((await login(post({}, { email: "space@forma.test", password: " padded pass " }), {})).status).toBe(200);
  });
});

describe("admin rules", () => {
  test("the last live look cannot be hidden, because the home page needs one", async () => {
    const { adminAction } = await import("@/server/admin"), ids = seed<Look>("looks").map((l) => l.id);
    await expect(adminAction("looks", { action: "status", ids, status: "draft" })).rejects.toThrow(/at least one look live/);
  });
  test("a photograph shown in a past order cannot be deleted", async () => {
    const { adminDelete } = await import("@/server/admin"), { store } = await import("@/server/store");
    await store.transact(["media", "orders"], (d) => {
      d.media.push({ id: "m1", src: "/media/old.webp", kind: "image", name: "Old", createdAt: "" });
      d.orders.push({ id: "FM-1", lines: [{ image: "/media/old.webp" }] } as unknown as Order);
    });
    await expect(adminDelete("media", "m1")).rejects.toThrow(/FM-1/);
  });
});
