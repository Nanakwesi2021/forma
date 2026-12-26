import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { HttpError, requireAdmin } from "@/server/auth";
import { route } from "@/server/http";
import { DATA_DIR, store } from "@/server/store";
import { modelLayers, webImage } from "@/server/images";

const MB = 1024 * 1024;
/** kind=image makes one web image; kind=model also builds the two blurred depth layers; kind=video stores mp4 or webm. */
export const POST = route(async (req) => {
  await requireAdmin();
  if (Number(req.headers.get("content-length") ?? 0) > 62 * MB) throw new HttpError(413, "That file is too large.");
  const form = await req.formData().catch(() => { throw new HttpError(400, "The upload was not readable."); });
  const file = form.get("file"), kind = form.get("kind");
  if (!(file instanceof File)) throw new HttpError(422, "Choose a file.");
  const bytes = Buffer.from(await file.arrayBuffer()), id = randomUUID(), dir = path.join(DATA_DIR, "uploads");
  await mkdir(dir, { recursive: true });
  const save = async (name: string, data: Buffer) => { await writeFile(path.join(dir, name), data); return `/media/${name}`; };
  let out: { src: string; near?: string; far?: string; cutout?: boolean };
  if (kind === "video") {
    if (bytes.length > 60 * MB) throw new HttpError(413, "Videos can be up to 60 MB.");
    const mp4 = bytes.subarray(4, 8).toString() === "ftyp", webm = bytes.subarray(0, 4).toString("hex") === "1a45dfa3";
    if (!mp4 && !webm) throw new HttpError(422, "Upload an MP4 or WebM video.");
    out = { src: await save(`${id}.${mp4 ? "mp4" : "webm"}`, bytes) };
  } else {
    if (bytes.length > 25 * MB) throw new HttpError(413, "Images can be up to 25 MB.");
    try {
      if (kind === "model") {
        const m = await modelLayers(bytes);
        out = { src: await save(`${id}.webp`, m.sharp), near: await save(`${id}-near.webp`, m.near), far: await save(`${id}-far.webp`, m.far), cutout: m.cutout };
      } else out = { src: await save(`${id}.webp`, await webImage(bytes)) };
    } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(422, "That file is not a readable image."); }
  }
  await store.transact(["media"], ({ media }) => { media.push({ id, src: out.src, kind: kind === "video" ? "video" : "image", name: file.name.slice(0, 120), createdAt: new Date().toISOString() }); });
  return out;
});
