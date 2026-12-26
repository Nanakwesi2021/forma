"""FORMA asset pipeline.

Turns the prototype's studio photographs into layered web assets:
  models/   transparent cut-outs on one shared canvas, plus two pre-blurred depth layers
  products/ transparent cut-outs, digital colour previews and on-model crops
  campaign/ eyewear hero crops

Needs Pillow, numpy and scipy:  python3 scripts/assets/build_assets.py
Originals in reference/prototype/images are never modified.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "reference/prototype/images"
OUT = ROOT / "public/images"
CANVAS = (620, 1330)      # every model shares this canvas, so hotspot percentages stay comparable
BASELINE = 1284           # y of the shoe soles on that canvas

PRODUCTS = ["zip-overshirt", "rib-tank", "box-tee", "wide-leg-jeans", "parachute-cargo", "pleat-trouser",
            "cropped-bomber", "heavyweight-tee", "studio-crew", "loose-fit-denim", "fade-jeans", "drape-trouser",
            "court-low", "terra-trail", "arc-runner", "lug-loafer", "pace-low", "field-runner"]


def shift_max(m, n=1):
    for _ in range(n):
        p = np.pad(m, 1)
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def matte(rgb, shadow_from=1.0):
    """Edge-connected white removal with colour decontamination on the boundary."""
    a = np.asarray(rgb.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    mn, mx = a.min(2), a.max(2)
    white = mn >= 247
    # the soft, neutral floor shadow under the shoes also counts as background
    yy = np.arange(h)[:, None] / h
    white |= (yy > shadow_from) & ((mx - mn) <= 9) & (mn >= 205)

    labels, count = ndimage.label(np.pad(white, 1, constant_values=True))
    size = np.bincount(labels.ravel())
    # enclosed gaps (between legs, inside elbows) are large, pure-white islands
    level = ndimage.median(np.pad(mn, 1, constant_values=255), labels, np.arange(count + 1))
    is_bg = (size >= 14) & (level >= 250)
    is_bg[0], is_bg[labels[0, 0]] = False, True
    bg = is_bg[labels][1:-1, 1:-1]

    band = shift_max(bg, 3) & ~bg
    core = ~shift_max(bg, 3)
    colour, known = a * core[..., None], core.astype(np.float32)
    for _ in range(7):
        pc, pk = np.pad(colour, ((1, 1), (1, 1), (0, 0))), np.pad(known, 1)
        sc = sum(np.roll(pc, s, (0, 1)) for s in [(0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)])[1:-1, 1:-1]
        sk = sum(np.roll(pk, s, (0, 1)) for s in [(0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)])[1:-1, 1:-1]
        fill = (known == 0) & (sk > 0)
        colour[fill] = sc[fill] / sk[fill][:, None]
        known[fill] = 1
    f = np.where((known > 0)[..., None], colour, a)
    df, di = 255 - f, 255 - a
    alpha_band = np.clip((di * df).sum(2) / np.maximum((df * df).sum(2), 60), 0, 1)
    alpha = np.where(bg, 0, np.where(band, alpha_band, 1)).astype(np.float32)
    out = np.where(band[..., None], f, a)
    return Image.fromarray(np.dstack([out, alpha * 255]).clip(0, 255).astype(np.uint8), "RGBA")


def save(im, path, q=86):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=q, alpha_quality=90, method=5)


def premul_blur(im, r):
    a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255
    pre = Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3:]]).astype(np.uint8), "RGBA").filter(ImageFilter.GaussianBlur(r))
    b = np.asarray(pre).astype(np.float32); bl = np.maximum(b[..., 3:] / 255, 1e-3)
    return Image.fromarray(np.dstack([(b[..., :3] / bl).clip(0, 255), b[..., 3:]]).astype(np.uint8), "RGBA")


# shoe outlines in source-photograph pixels
WHITE_SHOES = {
    0: [[(89, 1188), (97, 1168), (122, 1157), (153, 1160), (158, 1180), (158, 1208), (147, 1216), (97, 1217), (87, 1211)],
        [(242, 1193), (249, 1173), (282, 1161), (317, 1168), (334, 1183), (339, 1197), (338, 1213), (322, 1218), (272, 1216), (262, 1206), (242, 1197)]],
    5: [[(80, 1199), (86, 1179), (106, 1151), (136, 1148), (154, 1171), (157, 1216), (146, 1219), (83, 1218)],
        [(211, 1196), (218, 1184), (246, 1154), (278, 1150), (306, 1179), (317, 1199), (317, 1217), (306, 1220), (243, 1219), (238, 1209), (213, 1201)]],
}


def lift_shadow(cut, shoes):
    """Turns the photographed floor shadow into translucent black, leaving the traced shoes alone."""
    a = np.asarray(cut).astype(np.float32).copy(); rgb = a[..., :3]
    keep = Image.new("L", cut.size, 0)
    for poly in shoes: ImageDraw.Draw(keep).polygon(poly, fill=255)
    yy = np.arange(a.shape[0])[:, None] / a.shape[0]
    v = rgb.mean(2)
    chroma = rgb.max(2) - rgb.min(2)
    floor = (yy > .93) & (chroma <= np.where(v >= 215, 14, 5)) & (v >= 120) & (np.asarray(keep) == 0) & (a[..., 3] > 0)
    a[floor, 3] *= np.clip((250 - v[floor]) / 250, 0, 1)
    a[floor, :3] = 12
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def model(i):
    # white shoes are too close to the floor shadow to separate by colour, so looks 1 and 6 use traced outlines
    cut = matte(Image.open(SRC / f"m{i}.jpg"), shadow_from=1.0 if i in WHITE_SHOES else .955)
    if i in WHITE_SHOES:
        cut = lift_shadow(cut, WHITE_SHOES[i])
    al = np.asarray(cut)[..., 3] > 200
    ys = np.nonzero(al.any(1))[0]; feet = np.nonzero(al[int(al.shape[0] * .9):].any(0))[0]
    cx = (feet[0] + feet[-1]) / 2
    ox, oy = round(CANVAS[0] / 2 - cx), BASELINE - int(ys[-1])
    canvas = Image.new("RGBA", CANVAS, (255, 255, 255, 0)); canvas.paste(cut, (ox, oy))
    save(canvas, OUT / f"models/look-{i+1}.webp", 88)
    half = canvas.resize((CANVAS[0] // 2, CANVAS[1] // 2), Image.LANCZOS)
    save(premul_blur(half, 1.7), OUT / f"models/look-{i+1}-near.webp", 72)
    save(premul_blur(half, 5.0).resize((CANVAS[0] // 4, CANVAS[1] // 4), Image.LANCZOS), OUT / f"models/look-{i+1}-far.webp", 72)
    return f"look-{i+1} offset=({ox},{oy}) top={ys[0]+oy}"


def recolour(im, fn, mask):
    a = np.asarray(im).astype(np.float32); rgb = a[..., :3] / 255
    lum = (rgb @ np.array([.299, .587, .114], np.float32))[..., None]
    m = mask(rgb, lum[..., 0]).astype(np.float32)
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)[..., None] / 255
    return Image.fromarray(np.dstack([(rgb * (1 - m) + fn(rgb, lum) * m).clip(0, 1) * 255, a[..., 3:]]).astype(np.uint8), "RGBA")


def hexrgb(h): return np.array([int(h[i:i+2], 16) / 255 for i in (1, 3, 5)], np.float32)
def tint(h): c = hexrgb(h); return lambda rgb, lum: rgb * c
def dye(h, gain, gamma=1.0):
    c = hexrgb(h); return lambda rgb, lum: (lum * gain) ** gamma * c / max(c.max(), .01)
def everything(rgb, lum): return np.ones(lum.shape)
def reds(rgb, lum): return (rgb[..., 0] > rgb[..., 1] * 1.32) & (rgb[..., 2] > rgb[..., 1] * 1.02)
def not_metal(rgb, lum): return (rgb.max(2) - rgb.min(2)) > .035

COLOURS = {
    "zip-overshirt": [("forest", dye("#2f5a3f", 1.75), reds), ("midnight", dye("#2c3d66", 1.75), reds)],
    "rib-tank": [("sand", tint("#e3d3b8"), everything)],
    "heavyweight-tee": [("bone", tint("#eadfca"), everything), ("sky", tint("#c3d6e6"), everything)],
    "studio-crew": [("navy", dye("#33456e", 1.35), not_metal), ("clay", dye("#a55a40", 1.75), not_metal)],
    "pleat-trouser": [("slate", tint("#8b959f"), everything)],
    "court-low": [("sage", tint("#c4d1b6"), everything), ("clay", tint("#dfb29a"), everything)],
    "arc-runner": [("ice", tint("#c5dcef"), everything)],
    "pace-low": [("forest", dye("#2e6147", 1.75), reds), ("navy", dye("#2f447c", 1.75), reds)],
    "field-runner": [("mist", tint("#cfd9dc"), everything)],
}


def product(i):
    slug = PRODUCTS[i]
    cut = matte(Image.open(SRC / f"p{i}.jpg"), shadow_from=.72 if i >= 12 else 1.0)
    box = Image.fromarray(np.where(np.asarray(cut)[..., 3] > 20, 255, 0).astype(np.uint8)).getbbox()
    cut = cut.crop(box)
    if i >= 12:   # shoes: common width, soles on a shared line
        canvas = Image.new("RGBA", (720, 460), (255, 255, 255, 0))
        s = 660 / cut.width; cut = cut.resize((660, round(cut.height * s)), Image.LANCZOS)
        canvas.paste(cut, (30, 430 - cut.height))
    else:
        s = 640 / max(cut.size); cut = cut.resize((round(cut.width * s), round(cut.height * s)), Image.LANCZOS)
        canvas = Image.new("RGBA", (720, 720), (255, 255, 255, 0))
        canvas.paste(cut, ((720 - cut.width) // 2, (720 - cut.height) // 2))
    save(canvas, OUT / f"products/{slug}.webp", 88)
    for name, fn, mask in COLOURS.get(slug, []):
        save(recolour(canvas, fn, mask), OUT / f"products/{slug}-{name}.webp", 88)
    return slug


# crops of the look photographs, as fractions: product -> (model, left, top, right, bottom)
WORN = {0: (0, 0, .10, 1, .50), 1: (1, .12, .15, .92, .44), 2: (2, 0, .13, 1, .55), 3: (0, .04, .46, .94, .98),
        4: (1, 0, .40, 1, .98), 5: (2, .06, .49, .94, .98), 6: (3, 0, .15, 1, .53), 7: (4, 0, .12, 1, .51),
        8: (5, 0, .13, 1, .56), 9: (3, .04, .38, .96, .98), 10: (4, .04, .47, .96, .98), 11: (5, .02, .49, .92, .98),
        15: (3, .04, .90, .74, .995)}


def worn(i):
    m, l, t, r, b = WORN[i]
    im = Image.open(SRC / f"m{m}.jpg").convert("RGB"); w, h = im.size
    c = im.crop((round(l*w), round(t*h), round(r*w), round(b*h)))
    k = min(900 / c.width, 1100 / c.height, 2.2)
    c = c.resize((round(c.width*k), round(c.height*k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 60, 2))
    save(c, OUT / f"products/{PRODUCTS[i]}-worn.webp", 84)
    return f"{PRODUCTS[i]}-worn {c.size}"


def campaign(_):
    im = Image.open(SRC / "halo.jpg").convert("RGB")
    save(im, OUT / "campaign/halo.webp", 84)
    save(im.crop((760, 0, 1774, 887)), OUT / "products/halo-wrap.webp", 86)
    save(im.crop((840, 90, 1400, 440)).resize((1120, 700), Image.LANCZOS), OUT / "products/halo-wrap-lens.webp", 84)
    save(im.crop((1250, 90, 1774, 440)).resize((1048, 700), Image.LANCZOS), OUT / "products/halo-wrap-temple.webp", 84)
    return "campaign"


if __name__ == "__main__":
    # optional "k/n" argument runs one shard, so shards can run side by side
    k, n = map(int, (sys.argv[1] if len(sys.argv) > 1 else "0/1").split("/"))
    jobs = [(model, i) for i in range(6)] + [(product, i) for i in range(18)] + [(worn, i) for i in WORN] + [(campaign, 0)]
    for fn, arg in jobs[k::n]:
        print(fn(arg), flush=True)
