import "server-only";
import sharp from "sharp";
import { HttpError } from "./auth";

const LIMIT = { limitInputPixels: 60_000_000 };
export const webImage = (input: Buffer) => sharp(input, LIMIT).rotate().resize(1800, 2400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();

/**
 * Fits an uploaded model photograph to the shared 620 x 1330 canvas, so hotspot percentages mean the same thing on every look,
 * and pre-renders the depth-of-field layers. Transparent files are cut-outs; opaque ones are blended onto the stage instead.
 */
export async function modelLayers(input: Buffer) {
  const src = sharp(input, LIMIT).rotate(), meta = await src.metadata();
  if (!meta.width || !meta.height || meta.height < 600 || meta.height < meta.width * 1.2) throw new HttpError(422, "Use a full-length portrait at least 600 pixels tall.");
  const cutout = !!meta.hasAlpha && !(await sharp(input, LIMIT).stats()).isOpaque;
  const background = cutout ? { r: 255, g: 255, b: 255, alpha: 0 } : { r: 255, g: 255, b: 255, alpha: 1 };
  const body = await (cutout ? src.trim() : src).resize(600, 1210, { fit: "inside" }).toBuffer({ resolveWithObject: true });
  const left = Math.round((620 - body.info.width) / 2), top = 1284 - body.info.height;
  const base = await sharp({ create: { width: 620, height: 1330, channels: 4, background } }).composite([{ input: body.data, left, top }]).png().toBuffer();
  const [front, near, far] = await Promise.all([
    sharp(base).webp({ quality: 88 }).toBuffer(),
    sharp(base).resize(310).blur(1.8).webp({ quality: 74 }).toBuffer(),
    sharp(base).resize(155).blur(2.6).webp({ quality: 74 }).toBuffer(),
  ]);
  return { sharp: front, near, far, cutout };
}
