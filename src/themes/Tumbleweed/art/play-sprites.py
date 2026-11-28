"""
Tumbleweed Play button sprites (original art, no Rockstar assets). Writes three seamless horizontal tiles to
src/Images/fx/:

  play-grain.png    176 x 44  dry-brush streaks, flaking paint, worn edges: laid over the maroon slab at rest
  play-grain-grey.png        the same in neutral grey, for the grey keys beside Play (More, Edit)
  play-riders.png   256 x 44  five small rider silhouettes, all in the background rank, eight frames of one gallop stride (play-riders-0..7.png)
  play-fog-far.png  256 x 44  slow drifting mist (behind the riders)
  play-fog-near.png 256 x 44  faster, lower mist

All are rendered at 3x (768 px / 528 px wide) and drawn by the button with Stretch="Fill" in a tiling brush, so they
stay sharp at 125 to 200 percent scaling. The riders and the fog tile exactly: slide the tile one full width and the
picture is where it started (the hover loop in DerivedStyles/PlayButton.xaml).

Run:  python art/play-sprites.py          (needs Pillow and numpy)
      python art/play-sprites.py --preview out.png   also writes a contact sheet to look at
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "src" / "Images" / "fx"
S = 3                  # output pixels per logical pixel
SS = 4                 # supersampling for the silhouettes
H = 44                 # tile height (logical)
TILE = 256             # riders and fog tile width (logical)
GRAIN_W = 176          # grain tile width (logical)


# ----------------------------------------------------------------- helpers
def bez(p0, p1, p2, p3, n=28):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return ((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3).tolist()


def path_pts(cmds):
    """cmds: flat list of ('M',x,y) ('L',x,y) ('C',x1,y1,x2,y2,x,y), absolute, one closed subpath."""
    pts, cur = [], None
    for c in cmds:
        if c[0] in "ML":
            cur = (c[1], c[2])
            pts.append(cur)
        else:
            seg = bez(cur, (c[1], c[2]), (c[3], c[4]), (c[5], c[6]))
            pts.extend(seg[1:])
            cur = (c[5], c[6])
    return pts


def over(dst, color, alpha):
    """Premultiplied 'over'. dst: (h,w,4) float, color: 3-tuple 0..1, alpha: (h,w)."""
    a = alpha[..., None]
    dst[..., :3] = dst[..., :3] * (1 - a) + np.array(color)[None, None, :] * a
    dst[..., 3:4] = dst[..., 3:4] * (1 - a) + a
    return dst


def to_rgba8(pre):
    a = np.clip(pre[..., 3], 1e-6, 1)
    rgb = np.clip(pre[..., :3] / a[..., None], 0, 1)
    out = np.dstack([rgb, np.clip(pre[..., 3], 0, 1)])
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8), "RGBA")


def periodic_noise(w, h, sx, sy, seed):
    """Gaussian-filtered white noise via FFT: periodic in both axes, so the tile repeats with no seam. Unit std."""
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((h, w)))
    fx = np.fft.fftfreq(w)[None, :]
    fy = np.fft.fftfreq(h)[:, None]
    f *= np.exp(-2 * np.pi ** 2 * ((sx * fx) ** 2 + (sy * fy) ** 2))
    n = np.real(np.fft.ifft2(f))
    return (n - n.mean()) / (n.std() + 1e-9)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# ----------------------------------------------------------------- horse + rider (units: "HU", y down)
# A small jointed gallop: every leg swings and folds on its own phase (fore pair ahead of the hind pair), the body bobs once
# per stride, mane, tail and coat flutter. Eight frames make one stride; the button cross-fades between them so the motion
# reads as continuous. Each rider starts at a different point of the stride.
FRAMES = 8
U, L = 15.0, 17.0          # upper and lower leg length
HIPS = {"fore": [(78, 39), (73, 40)], "hind": [(32, 40), (37, 41)]}
LEG_PHASE = {"fore": [0.00, 0.09], "hind": [0.44, 0.53]}   # in strides, relative to the rider's own phase


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


class Pen:
    """Draws in HU with a scale, offset and a vertical bob."""

    def __init__(self, mask, k, ox, ground, bob):
        f = SS * S
        self.d = ImageDraw.Draw(mask)
        self.s, self.x, self.y = k * f, ox * f, (ground - 58 * k) * f + bob * k * f

    def pt(self, x, y):
        return (x * self.s + self.x, y * self.s + self.y)

    def poly(self, cmds):
        self.d.polygon([self.pt(x, y) for x, y in path_pts(cmds)], fill=255)

    def stroke(self, pts, widths):
        P = [self.pt(x, y) for x, y in pts]
        for i in range(len(P) - 1):
            (x0, y0), (x1, y1) = P[i], P[i + 1]
            w0, w1 = widths[i] * self.s, widths[i + 1] * self.s
            dx, dy = x1 - x0, y1 - y0
            n = max((dx * dx + dy * dy) ** 0.5, 1e-6)
            nx, ny = -dy / n, dx / n
            self.d.polygon([(x0 + nx * w0 / 2, y0 + ny * w0 / 2), (x1 + nx * w1 / 2, y1 + ny * w1 / 2),
                            (x1 - nx * w1 / 2, y1 - ny * w1 / 2), (x0 - nx * w0 / 2, y0 - ny * w0 / 2)], fill=255)
        for (cx, cy), w in zip(P, widths):                  # round joints
            r = w * self.s / 2
            self.d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)


def leg(pen, hip, q, hind):
    """One leg at stride phase q (0..1): upper swing, knee fold while it comes forward, a little hoof wedge."""
    th = 2 * np.pi * q
    a1 = 36 * np.sin(th)                                  # + = forward
    fold = 12 + 52 * max(0.0, np.cos(th)) ** 1.2          # folded while swinging forward
    a2 = a1 + 0.55 * fold if hind else a1 - fold
    knee = (hip[0] + U * np.sin(np.radians(a1)), hip[1] + U * np.cos(np.radians(a1)))
    hoof = (knee[0] + L * np.sin(np.radians(a2)), knee[1] + L * np.cos(np.radians(a2)))
    pen.stroke([hip, knee, hoof], [5.6 if hind else 5.0, 3.2, 2.0])
    ux, uy = np.sin(np.radians(a2)), np.cos(np.radians(a2))
    pen.stroke([hoof, (hoof[0] + ux * 1.8 + 1.2, hoof[1] + uy * 1.8)], [2.6, 2.2])  # hoof


def draw_rider(mask, k, ox, ground, p):
    th = 2 * np.pi * p
    bob = 1.6 * np.sin(th + 1.0)
    pen = Pen(mask, k, ox, ground, bob)
    sw = lambda ph, amp: amp * np.sin(th + ph)
    # tail and mane flutter first, so the body sits over their roots
    pen.poly([("M", 26, 33), ("C", 16, 30 + sw(0, 3), 8, 34 + sw(1, 4), -3, 43 + sw(2, 5)),
              ("C", 8, 40 + sw(1.2, 3), 19, 40, 29, 39)])
    for i in range(5):                                    # mane tufts along the crest
        t = 0.08 + i * 0.19
        c = lerp((75, 25.5), (95, 8.5), t)
        tip = (c[0] - 8 + sw(i * 0.7, 2.2), c[1] - 1.5 + sw(i * 0.7 + 1.5, 1.8))
        pen.poly([("M", c[0] + 1.6, c[1] - 1.2), ("L", tip[0], tip[1]), ("L", c[0] - 1.8, c[1] + 2.4)])
    # far legs first, then the body, then the near legs
    for i in (1,):
        leg(pen, HIPS["hind"][i], p + LEG_PHASE["hind"][i], True)
        leg(pen, HIPS["fore"][i], p + LEG_PHASE["fore"][i], False)
    pen.poly([("M", 24, 36), ("C", 24, 28, 34, 26, 44, 27), ("C", 56, 28, 66, 27, 74, 26.5), ("C", 80, 27, 86, 31, 87, 38),
              ("C", 84, 45, 74, 46.5, 62, 45.5), ("C", 50, 46.5, 38, 46.5, 30, 43.5), ("C", 26, 41.5, 24, 39, 24, 36)])
    pen.poly([("M", 72, 27), ("C", 80, 22, 87, 14, 94, 9), ("L", 97.5, 3.2), ("L", 100.5, 9),
              ("C", 106, 11.5, 111, 16, 115, 22), ("L", 113, 26.2), ("L", 107, 25), ("C", 104, 24, 101, 23.2, 98, 23.2),
              ("C", 96, 29, 92, 34, 87, 40), ("L", 80, 34)])
    for i in (0,):
        leg(pen, HIPS["hind"][i], p + LEG_PHASE["hind"][i], True)
        leg(pen, HIPS["fore"][i], p + LEG_PHASE["fore"][i], False)
    # rider: coat tails, thigh and boot, torso, head and hat, arm and reins
    pen.poly([("M", 51, 28), ("L", 35 + sw(0.5, 2), 29 + sw(1.5, 2)), ("L", 38 + sw(1.0, 2), 33 + sw(2.0, 1.5)), ("L", 51, 36)])
    pen.stroke([(51, 31), (60, 37), (57, 46)], [6.6, 4.4, 3.2])
    pen.stroke([(57, 46.2), (62, 47)], [2.6, 2.4])
    lean = sw(0.4, 1.2)
    pen.stroke([(50, 31), (58 + lean, 13)], [8.2, 6.4])
    pen.stroke([(61 + lean, 8), (61.4 + lean, 8)], [7.4, 7.4])
    pen.poly([("M", 52 + lean, 4.8), ("C", 58 + lean, 2.6, 66 + lean, 2.6, 71 + lean, 4.8), ("C", 66 + lean, 6.2, 57 + lean, 6.2, 52 + lean, 4.8)])
    pen.poly([("M", 57 + lean, 4), ("L", 58 + lean, -1.6), ("C", 60 + lean, -2.6, 64 + lean, -2.6, 65.5 + lean, -1.6), ("L", 66 + lean, 4)])
    hand = (74, 23 + sw(0.8, 0.8))
    pen.stroke([(59 + lean, 15), (67, 20.5), hand], [4.0, 3.4, 2.8])
    pen.stroke([hand, (106, 24.5)], [0.9, 0.9])            # reins to the bit


# (left x, scale, hoof line y, phase in strides, rank): the phases differ so no two riders gallop in step
RIDERS = [(8, 0.27, 35.5, 0.00, 1), (60, 0.25, 33.5, 0.37, 1), (113, 0.28, 36.5, 0.62, 1),
          (166, 0.25, 34.0, 0.15, 1), (210, 0.27, 35.5, 0.81, 1)]
# tone on tone with the maroon slab: the front rank a deep shade of it, the back rank a half-way shade
RANK = {0: ((0.24, 0.0, 0.0), 0.88), 1: ((0.30, 0.0, 0.0), 0.75)}


def riders_frame(i):
    f = SS * S
    out = np.zeros((H * S, TILE * S, 4), np.float32)
    for rank in (1, 0):                                  # back rank first
        comp = np.zeros((H * f, TILE * f), np.float32)
        for ox, k, ground, ph, r in RIDERS:
            if r != rank:
                continue
            m = Image.new("L", (TILE * f, H * f), 0)
            draw_rider(m, k, ox, ground, i / FRAMES + ph)
            comp = np.maximum(comp, np.asarray(m, dtype=np.float32) / 255)
        img = Image.fromarray((comp * 255).astype(np.uint8), "L").resize((TILE * S, H * S), Image.LANCZOS)
        color, alpha = RANK[rank]
        over(out, color, np.asarray(img, dtype=np.float32) / 255 * alpha)
    return out


# ----------------------------------------------------------------- fog
def fog(seed, top, height_bias, peak, sx):
    w, h = TILE * S, H * S
    z = 0.62 * periodic_noise(w, h, sx, sx * 0.3, seed) + 0.38 * periodic_noise(w, h, sx * 0.34, sx * 0.12, seed + 7)
    z = (z - z.mean()) / z.std()
    y = np.linspace(0, 1, h)[:, None]
    prof = smooth(top, 1.0, y) ** height_bias               # thicker toward the ground
    dens = smooth(-0.25, 1.5, z) * prof
    out = np.zeros((h, w, 4), np.float32)
    return over(out, (0.80, 0.16, 0.12), np.clip(dens * peak, 0, 1)[..., 0] if dens.ndim == 3 else np.clip(dens * peak, 0, 1))


# ----------------------------------------------------------------- slab grain
def grain(grey=False):
    w, h = GRAIN_W * S, H * S
    out = np.zeros((h, w, 4), np.float32)
    y = np.linspace(0, 1, h)[:, None]
    # grey=True: the same brush work for the neutral grey keys beside Play, with no red in the lit flecks
    lit1, lit2, lit3 = ((0.80, 0.80, 0.80),) * 3 if grey else ((1.0, 0.43, 0.32), (1.0, 0.55, 0.42), (1.0, 0.5, 0.4))
    gain = 0.6 if grey else 1.0
    # dry-brush: long horizontal streaks, dark grooves and a few lit ridges
    st = 0.7 * periodic_noise(w, h, 90, 1.6, 11) + 0.3 * periodic_noise(w, h, 30, 0.9, 12)
    out = over(out, (0.0, 0.0, 0.0), np.clip(smooth(0.4, 2.0, -st) * 0.22, 0, 1))
    out = over(out, lit1, np.clip(smooth(0.9, 2.2, st) * 0.20 * gain, 0, 1))
    # flaking paint: clumps of speckles, a dark pit and a pale scar each
    clump = periodic_noise(w, h, 7, 5, 21)
    fine = periodic_noise(w, h, 0.9, 0.9, 22)
    out = over(out, (0.0, 0.0, 0.0), np.clip(smooth(1.3, 2.4, clump) * smooth(0.5, 1.6, fine) * 0.55, 0, 1))
    out = over(out, lit2, np.clip(smooth(1.6, 2.6, periodic_noise(w, h, 5, 4, 23)) * smooth(0.6, 1.7, -fine) * 0.55 * gain, 0, 1))
    # worn edges: paint chipped off along the top and bottom
    edge = np.maximum(smooth(0.17, 0.0, y), smooth(0.83, 1.0, y))
    ragged = periodic_noise(w, h, 3, 1.2, 31)
    out = over(out, (0.0, 0.0, 0.0), np.clip(edge * smooth(-0.2, 1.4, ragged) * 0.5, 0, 1))
    # a few hairline scratches, kept off the tile edge so it tiles
    img = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(img)
    rng = np.random.default_rng(41)
    for _ in range(9):
        x0 = rng.uniform(0.08, 0.80) * w
        y0 = rng.uniform(0.18, 0.82) * h
        L = rng.uniform(0.04, 0.12) * w
        d.line([(x0, y0), (x0 + L, y0 + rng.uniform(-0.04, 0.04) * h)], fill=int(rng.uniform(80, 150)), width=1)
    sc = np.asarray(img.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255
    out = over(out, lit3, sc * 0.5 * gain)
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tiles = {
        "play-grain.png": grain(),
        "play-grain-grey.png": grain(grey=True),
        **{f"play-riders-{i}.png": riders_frame(i) for i in range(FRAMES)},
        "play-fog-far.png": fog(5, 0.0, 0.7, 0.40, 70),
        "play-fog-near.png": fog(9, 0.25, 1.0, 0.50, 46),
    }
    for name, arr in tiles.items():
        to_rgba8(arr).save(OUT / name, optimize=True)
        print("wrote", OUT / name)

    if "--preview" in sys.argv:
        dest = Path(sys.argv[sys.argv.index("--preview") + 1])
        rows = FRAMES + 1
        bg = Image.new("RGBA", (TILE * S, H * S * rows + 4 * rows), (160, 0, 0, 255))
        fog_far, fog_near = Image.open(OUT / "play-fog-far.png"), Image.open(OUT / "play-fog-near.png")
        for i in range(FRAMES):
            for im in (fog_far, fog_near, Image.open(OUT / f"play-riders-{i}.png")):
                bg.alpha_composite(im, (0, i * (H * S + 4)))
        g = Image.open(OUT / "play-grain.png")
        base = Image.new("RGBA", g.size, (160, 0, 0, 255))
        base.alpha_composite(g)
        bg.paste(base, (0, FRAMES * (H * S + 4)))
        bg.save(dest)
        print("preview", dest)


if __name__ == "__main__":
    main()
