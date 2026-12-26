import { readFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/server/store";

const TYPES: Record<string, string> = { ".webp": "image/webp", ".mp4": "video/mp4", ".webm": "video/webm" };
/** Serves files uploaded from the admin. Names are random and never reused, so they can be cached for good. */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const root = path.join(DATA_DIR, "uploads"), file = path.resolve(root, ...(await params).path), type = TYPES[path.extname(file)];
  if (!type || !file.startsWith(root + path.sep)) return new Response("Not found", { status: 404 });
  const data = await readFile(file).catch(() => null);
  if (!data) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = { "content-type": type, "cache-control": "public, max-age=31536000, immutable", "accept-ranges": "bytes" };
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range) {
    const from = Number(range[1]), to = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
    if (from > to) return new Response(null, { status: 416, headers: { "content-range": `bytes */${data.length}` } });
    return new Response(new Uint8Array(data.subarray(from, to + 1)), { status: 206, headers: { ...headers, "content-range": `bytes ${from}-${to}/${data.length}` } });
  }
  return new Response(new Uint8Array(data), { headers });
}
