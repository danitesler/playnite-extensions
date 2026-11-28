"""
Tumbleweed page sprites, drawn from the game's own menus (original art, no Rockstar assets). Replaces the earlier warm
leather / stitching set, which went the wrong way: the Red Dead menus are black first. What the captures actually show:

  * a black page with film dust, hairline scratches and a few red specks, nothing warm and nothing woven
  * rules that are chalk lines drawn by hand: tapered at both ends, a little wobbly, broken in places
  * rows and fields as dark-grey plates whose top edge is ragged, as if stamped with dry ink
  * the selected row outlined in hand-inked crimson, not filled
  * red ink spatter, dry-brush stipple, thrown in from the corner of the page

Writes to src/Images/fx/ (rendered at 3x, drawn with Stretch="Fill"):

  rdr-dust.png      384 x 384   tile    film dust, scratches, red specks on the page (very faint, neutral grey)
  rdr-rule.png      512 x 4     stretch tapered chalk rule (top bar, title band)
  rdr-edge.png      256 x 6     tile    ragged dry-ink top edge of a plate, black bites on the plate colour
  rdr-plate.png     128 x 34    tile    faint grain on a field plate
  rdr-ink-h.png     256 x 5     tile    hand-inked crimson line, horizontal (the focus outline's top and bottom)
  rdr-ink-v.png       5 x 128   tile    the same, vertical
  rdr-spatter.png   220 x 200   once    red dry-brush stipple thrown in from the top-left corner
  rdr-title.png     256 x 128   tile    dark wear printed over the white game title (grain, pitted bites, scratches)

Run:  python art/rdr-sprites.py          (needs Pillow and numpy; reuses the helpers of art/play-sprites.py)
      python art/rdr-sprites.py --preview out.png
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("play_sprites", HERE / "play-sprites.py")
ps = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ps)
over, to_rgba8, periodic_noise, smooth, OUT, S = ps.over, ps.to_rgba8, ps.periodic_noise, ps.smooth, ps.OUT, ps.S

CHALK = (0.66, 0.66, 0.64)
CRIMSON = (0.78, 0.06, 0.08)
DUST = (0.80, 0.80, 0.78)


def noise1d(n, sigma, seed):
    """Periodic 1D noise of unit std (FFT-filtered), so a strip tiles exactly."""
    rng = np.random.default_rng(seed)
    f = np.fft.rfft(rng.standard_normal(n))
    k = np.fft.rfftfreq(n)
    f *= np.exp(-2 * np.pi ** 2 * (sigma * k) ** 2)
    v = np.fft.irfft(f, n)
    return (v - v.mean()) / (v.std() + 1e-9)


# ----------------------------------------------------------------- page dust
def dust():
    w = h = 384 * S
    out = np.zeros((h, w, 4), np.float32)
    # slow blotches: the page is not one flat black
    out = over(out, DUST, np.clip(smooth(0.2, 2.2, periodic_noise(w, h, 90, 90, 401)) * 0.030, 0, 1))
    # fine film grain
    gr = periodic_noise(w, h, 0.7, 0.7, 402)
    out = over(out, DUST, np.clip(smooth(0.6, 2.8, gr) * 0.045, 0, 1))
    # hairline scratches: shallow diagonals mostly, some broken into dashes; wrapped so the tile repeats
    rng = np.random.default_rng(403)
    f = 2
    sc = Image.new("L", (w * f, h * f), 0)
    d = ImageDraw.Draw(sc)
    for _ in range(26):
        x0, y0 = rng.uniform(0, w), rng.uniform(0, h)
        ang = np.radians(rng.choice([rng.uniform(-14, 14), rng.uniform(-14, 14), rng.uniform(70, 110)]))
        length = rng.uniform(0.12, 0.55) * w
        val = int(rng.uniform(40, 120))
        steps = max(2, int(length / 22))
        x, y = x0, y0
        for i in range(steps):
            seg = length / steps * rng.uniform(0.5, 1.2)
            nx, ny = x + np.cos(ang) * seg + rng.normal(0, 0.6), y + np.sin(ang) * seg + rng.normal(0, 0.6)
            if rng.random() > 0.22:
                for ox in (-w, 0, w):
                    for oy in (-h, 0, h):
                        d.line([((x + ox) * f, (y + oy) * f), ((nx + ox) * f, (ny + oy) * f)], fill=val, width=1)
            x, y = nx, ny
    a = np.asarray(sc.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255
    out = over(out, DUST, np.clip(a * 0.9, 0, 1))
    # specks: pale dust, and the odd red fleck the captures show
    sp = Image.new("L", (w * f, h * f), 0)
    spr = Image.new("L", (w * f, h * f), 0)
    ds, dr = ImageDraw.Draw(sp), ImageDraw.Draw(spr)
    for _ in range(170):
        x, y, r = rng.uniform(0, w), rng.uniform(0, h), rng.choice([0.7, 0.9, 1.2, 1.8]) * f / 2
        ds.ellipse([x * f - r, y * f - r, x * f + r, y * f + r], fill=int(rng.uniform(70, 200)))
    for _ in range(26):
        x, y, r = rng.uniform(0, w), rng.uniform(0, h), rng.choice([0.8, 1.1, 1.6]) * f / 2
        dr.ellipse([x * f - r, y * f - r, x * f + r, y * f + r], fill=int(rng.uniform(120, 230)))
    out = over(out, DUST, np.asarray(sp.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255 * 0.55)
    out = over(out, (0.70, 0.07, 0.08), np.asarray(spr.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255 * 0.55)
    return out


# ----------------------------------------------------------------- chalk rule
def rule():
    w, h = 512 * S, 4 * S
    xs = np.arange(w, dtype=np.float32)
    t = xs / (w - 1)
    taper = smooth(0.0, 0.10, t) * smooth(1.0, 0.90, t)                 # thin to nothing at both ends
    taper = 0.12 + 0.88 * taper ** 0.8
    wob = noise1d(w, 120, 411) * 0.55 + noise1d(w, 18, 412) * 0.25      # the hand shakes a little
    thick = (1.15 + 0.30 * noise1d(w, 60, 413)) * S * 0.62 * taper      # half-thickness in output px
    cy = h / 2 + wob
    yy = np.arange(h, dtype=np.float32)[:, None]
    a = np.clip(thick[None, :] - np.abs(yy - cy[None, :]) + 0.5, 0, 1)
    rough = periodic_noise(w, h, 0.9, 0.9, 414)
    a = a * np.clip(1.0 - smooth(1.2, 2.4, rough) * 0.6, 0, 1)           # chalk breaks up
    a = a * (0.80 + 0.20 * smooth(-1, 1, periodic_noise(w, h, 14, 1.2, 415)))
    out = np.zeros((h, w, 4), np.float32)
    return over(out, CHALK, np.clip(a * 0.95, 0, 1))


# ----------------------------------------------------------------- ragged plate edge
def edge():
    w, h = 256 * S, 6 * S
    depth = (1.4 + 1.5 * np.abs(noise1d(w, 3.0, 421)) + 0.9 * noise1d(w, 0.8, 422).clip(-1, 2)) * S * 0.55
    depth += 1.2 * S * 0.55 * smooth(0.8, 2.2, noise1d(w, 14, 423))      # an occasional deep bite
    yy = np.arange(h, dtype=np.float32)[:, None]
    a = np.clip(depth[None, :] - yy + 0.5, 0, 1)
    grit = periodic_noise(w, h, 0.8, 0.8, 424)
    a = np.clip(a + smooth(1.6, 2.6, grit) * 0.35 * smooth(depth.max() + 5 * S * 0.55, 0, yy), 0, 1)  # loose flecks just below
    out = np.zeros((h, w, 4), np.float32)
    return over(out, (0, 0, 0), a)


# ----------------------------------------------------------------- plate grain
def plate():
    w, h = 128 * S, 34 * S
    out = np.zeros((h, w, 4), np.float32)
    out = over(out, DUST, np.clip(smooth(0.8, 2.8, periodic_noise(w, h, 0.8, 0.8, 431)) * 0.05, 0, 1))
    streak = periodic_noise(w, h, 40, 1.0, 432)
    out = over(out, DUST, np.clip(smooth(0.8, 2.4, streak) * 0.035, 0, 1))
    out = over(out, (0, 0, 0), np.clip(smooth(0.6, 2.4, -streak) * 0.10, 0, 1))
    return out


# ----------------------------------------------------------------- hand-inked crimson line
def ink(vertical, seed):
    L = (128 if vertical else 256) * S
    T = 5 * S
    wob = noise1d(L, 26, seed) * 0.55 * S * 0.5 + noise1d(L, 6, seed + 1) * 0.18 * S * 0.5
    thick = (1.45 + 0.30 * noise1d(L, 20, seed + 2)) * S * 0.62          # half-thickness in output px
    pos = np.arange(T, dtype=np.float32)[:, None]
    a = np.clip(thick[None, :] - np.abs(pos - (T / 2 + wob[None, :])) + 0.5, 0, 1)
    rough = periodic_noise(L, T, 0.9, 0.9, seed + 3) if True else None
    a = a * np.clip(1.0 - smooth(1.5, 2.6, rough) * 0.5, 0, 1)
    a = a * (0.82 + 0.18 * smooth(-1, 1, noise1d(L, 30, seed + 4))[None, :])
    out = np.zeros((T, L, 4), np.float32)
    out = over(out, CRIMSON, np.clip(a, 0, 1))
    if vertical:
        out = np.ascontiguousarray(out.transpose(1, 0, 2))
    return out


# ----------------------------------------------------------------- spatter
def spatter():
    w, h = 220 * S, 200 * S
    f = 2
    img = Image.new("L", (w * f, h * f), 0)
    d = ImageDraw.Draw(img)
    rng = np.random.default_rng(441)
    cloud = periodic_noise(w // 4, h // 4, 9, 9, 442)                    # clumps: the spray comes in patches
    cloud = np.asarray(Image.fromarray(cloud.astype(np.float32)).resize((w, h), Image.BILINEAR))
    n = 3600
    for _ in range(n):
        u = rng.random()
        r = -46 * S * np.log(1 - u * 0.97)                               # dense near the corner, thinning out
        th = rng.uniform(0, np.pi / 2)
        x, y = r * np.cos(th) * 1.1, r * np.sin(th)
        if x >= w or y >= h:
            continue
        if cloud[int(y), int(x)] < -0.4 and rng.random() < 0.7:
            continue
        size = float(np.clip(rng.lognormal(-0.75, 0.5), 0.3, 3.0)) * S * 0.5 * (1.25 - r / (190 * S))
        size = max(size, 0.5 * S * 0.5)
        val = int(rng.uniform(150, 255))
        ang = rng.uniform(0, np.pi)
        pts = [(x + np.cos(ang + k * 2 * np.pi / 6) * size * rng.uniform(0.7, 1.4), y + np.sin(ang + k * 2 * np.pi / 6) * size * rng.uniform(0.7, 1.4)) for k in range(6)]
        d.polygon([(px * f, py * f) for px, py in pts], fill=val)
    a = np.asarray(img.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255
    out = np.zeros((h, w, 4), np.float32)
    shade = 0.5 + 0.5 * smooth(-1, 1.5, periodic_noise(w, h, 6, 6, 443))
    out = over(out, (0.46, 0.02, 0.03), a * 0.95)
    out = over(out, (0.70, 0.07, 0.08), a * shade * 0.45)
    return out


# ----------------------------------------------------------------- title distress
def title_grain():
    """Dark wear to print over the white game title: fine grain, pitted bites and hairline scratches, in the same hand as the page dust.
    256 x 128, tiles exactly."""
    w, h = 256 * S, 128 * S
    out = np.zeros((h, w, 4), np.float32)
    out = over(out, (0, 0, 0), np.clip(smooth(0.3, 2.4, periodic_noise(w, h, 0.8, 0.8, 471)) * 0.34, 0, 1))
    clump = periodic_noise(w, h, 5, 4, 472)
    fine = periodic_noise(w, h, 0.9, 0.9, 473)
    out = over(out, (0, 0, 0), np.clip(smooth(1.0, 2.2, clump) * smooth(0.4, 1.6, fine) * 0.95, 0, 1))
    streak = periodic_noise(w, h, 60, 1.2, 474)
    out = over(out, (0, 0, 0), np.clip(smooth(0.9, 2.4, streak) * 0.30, 0, 1))
    rng = np.random.default_rng(475)
    f = 2
    sc = Image.new("L", (w * f, h * f), 0)
    d = ImageDraw.Draw(sc)
    for _ in range(14):
        x0, y0 = rng.uniform(0, w), rng.uniform(0, h)
        ang = np.radians(rng.choice([rng.uniform(-16, 16), rng.uniform(70, 110)]))
        length = rng.uniform(0.10, 0.45) * w
        x1, y1 = x0 + np.cos(ang) * length, y0 + np.sin(ang) * length
        for ox in (-w, 0, w):
            for oy in (-h, 0, h):
                d.line([((x0 + ox) * f, (y0 + oy) * f), ((x1 + ox) * f, (y1 + oy) * f)], fill=int(rng.uniform(150, 255)), width=1)
    a = np.asarray(sc.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255
    out = over(out, (0, 0, 0), np.clip(a * 0.85, 0, 1))
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tiles = {
        "rdr-dust.png": dust(),
        "rdr-rule.png": rule(),
        "rdr-edge.png": edge(),
        "rdr-plate.png": plate(),
        "rdr-ink-h.png": ink(False, 451),
        "rdr-ink-v.png": ink(True, 461),
        "rdr-spatter.png": spatter(),
        "rdr-title.png": title_grain(),
    }
    for name, arr in tiles.items():
        to_rgba8(arr).save(OUT / name, optimize=True)
        print("wrote", OUT / name)
    if "--preview" in sys.argv:
        dest = Path(sys.argv[sys.argv.index("--preview") + 1])
        W, Hh = 1500, 900
        bg = Image.new("RGBA", (W, Hh), (0, 0, 0, 255))
        dst = Image.open(OUT / "rdr-dust.png")
        for x in range(0, W, dst.width):
            for y in range(0, Hh, dst.height):
                bg.alpha_composite(dst, (x, y))
        sp = Image.open(OUT / "rdr-spatter.png")
        bg.alpha_composite(sp, (0, 0))
        rl = Image.open(OUT / "rdr-rule.png").resize((1200, 12))
        bg.alpha_composite(rl, (150, 330))
        # a field plate: grey, ragged top, grain, ink outline
        plate_img = Image.new("RGBA", (780, 102), (28, 28, 28, 255))
        pg = Image.open(OUT / "rdr-plate.png")
        for x in range(0, 780, pg.width):
            plate_img.alpha_composite(pg, (x, 0))
        eg = Image.open(OUT / "rdr-edge.png")
        for x in range(0, 780, eg.width):
            plate_img.alpha_composite(eg, (x, 0))
        bg.paste(plate_img, (150, 420))
        ih, iv = Image.open(OUT / "rdr-ink-h.png"), Image.open(OUT / "rdr-ink-v.png")
        for x in range(150, 930, ih.width):
            bg.alpha_composite(ih.crop((0, 0, min(ih.width, 930 - x), ih.height)), (x, 414))
            bg.alpha_composite(ih.crop((0, 0, min(ih.width, 930 - x), ih.height)), (x, 520))
        for y in range(414, 525, iv.height):
            bg.alpha_composite(iv.crop((0, 0, iv.width, min(iv.height, 525 - y))), (146, y))
            bg.alpha_composite(iv.crop((0, 0, iv.width, min(iv.height, 525 - y))), (926, y))
        bg.save(dest)
        print("preview", dest)


if __name__ == "__main__":
    main()
