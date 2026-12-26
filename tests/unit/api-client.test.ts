import { expect, test, vi } from "vitest";
import { api } from "@/lib/api";
const reply = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status })));

test("sends JSON and picks the method", async () => {
  reply({ ok: 1 }); await api("/a"); await api("/b", { body: { x: 1 } }); await api("/c", { method: "PUT", body: {} });
  const calls = vi.mocked(fetch).mock.calls; expect(calls.map((c) => c[1]!.method)).toEqual(["GET", "POST", "PUT"]); expect(calls[0][1]!.headers).toBeUndefined(); expect(calls[1][1]!.body).toBe('{"x":1}');
});
test("turns every kind of failure into a readable message", async () => {
  reply({ error: "Sold out." }, 409); await expect(api("/a")).rejects.toThrow("Sold out.");
  reply("<html>crash</html>", 500); await expect(api("/a")).rejects.toThrow("Something went wrong");
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); })); await expect(api("/a")).rejects.toThrow("could not reach the shop");
});
