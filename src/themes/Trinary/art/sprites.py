#!/usr/bin/env python3
"""Trinary sprite generator. Deterministic (fixed seed).

Writes white-mask RGBA PNGs (RGB 255, the effect in alpha) to src/Images/fx/ at 2 px per DIP (192 dpi).
XAML fills rectangles with theme brushes masked by these images (OpacityMask + ImageBrush) and the HTML
previews use them as -webkit-mask, so both draw the same surface and ThemeModifier recolours them.

  metal-grain.png      128x128 DIP tile  fine brushed scratches and pits for Terran gunmetal plates
  tendril-body.png      24x96 DIP tile   Zerg ribbed tube bundled with a thin tube, veins on the body (tiles vertically)
  tendril-mid.png       24x96 DIP tile   mid-tone shading of each rib
  tendril-lit.png       24x96 DIP tile   the lit crown of each rib
  tendril-h-*.png       96x24 DIP tile   the same tube along x (tiles horizontally)
  creep-body.png       320x220 DIP       a ring of ribbed tendrils for the empty page (with -mid / -lit)
  plate-seams(-lit).png      256 DIP tile  Terran panel cut lines (dark groove + lit chamfer) and bolts
  plate-grime-dark/-lit.png  256 DIP tile  mottled grime, scratches and paint flecks on gunmetal
  grille-dark/-lit.png       48x8 DIP tile horizontal vent slats
  enamel-scan / -cloud.png   256 DIP tile  Protoss enamel: fine scan lines with speckle / a soft cloudy sheen
  enamel-grooves(-lit).png   256 DIP tile  carved Protoss tech grooves (pills, rounded runs) and their lit edges
  flesh-veins / flesh-wet    256 DIP tile  Zerg skin: veins, folds and pores / wet highlights
  flesh-mottle / -sinew(-lit) 256 DIP tile Zerg deck: dark patches, sinew ridges and their lit edge
  ridge-body / -mid / -lit   256x48 DIP    thorned Zerg tendril ridge along x (caps the banner on the game page)

Run:  python src/themes/Trinary/art/sprites.py [--sheet <png>]
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
THEME = os.path.dirname(HERE)
OUT = os.path.join(THEME, "src", "Images", "fx")
os.makedirs(OUT, exist_ok=True)
PX = 2
DPI = 96 * PX
RNG = np.random.default_rng(1998)


def save(name, a, blur=0.0):
    a = np.clip(a, 0.0, 1.0)
    img = Image.fromarray((a * 255 + 0.5).astype(np.uint8), "L")
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur))
    al = np.asarray(img)
    rgba = np.dstack([np.full_like(al, 255)] * 3 + [al])
    path = os.path.join(OUT, name + ".png")
    Image.fromarray(rgba, "RGBA").save(path, dpi=(DPI, DPI), optimize=True)
    return path


# --- metal-grain: horizontal brushing, a few long scratches, sparse pits -----------------------
def metal_grain():
    s = 128 * PX
    a = np.zeros((s, s))
    # brushing: per-row noise smoothed along x, wrapped so it tiles
    rows = RNG.random((s, s))
    k = 24
    brush = sum(np.roll(rows, i, axis=1) for i in range(k)) / k
    brush = (brush - brush.mean()) * 3.2
    a += np.clip(brush, 0, 1) * 0.35
    # long scratches (wrap in x)
    for _ in range(22):
        y = RNG.integers(0, s)
        x0 = RNG.integers(0, s)
        ln = RNG.integers(s // 6, s // 2)
        slope = RNG.uniform(-0.04, 0.04)
        alpha = RNG.uniform(0.35, 0.8)
        for t in range(ln):
            xx = (x0 + t) % s
            yy = int(round(y + slope * t)) % s
            a[yy, xx] = max(a[yy, xx], alpha * (1 - abs(t / ln - 0.5) * 1.6))
    # pits
    for _ in range(90):
        y, x = RNG.integers(0, s, 2)
        a[y, x] = max(a[y, x], RNG.uniform(0.4, 0.9))
    return save("metal-grain", a)


# --- tendril: a ribbed tube along y, period P (DIP) --------------------------------------------
def rib_profile(n_ribs, period_px, seed):
    r = np.random.default_rng(seed)
    sizes = r.uniform(0.85, 1.15, n_ribs)
    sizes = sizes / sizes.sum() * period_px
    edges = np.concatenate([[0], np.cumsum(sizes)])
    return edges


def value_noise(h, w, cell, rng):
    """Smooth tileable value noise in 0..1 (cell = lattice spacing in px)."""
    gh, gw = max(1, h // cell), max(1, w // cell)
    g = rng.random((gh, gw))
    y = np.arange(h) / cell
    x = np.arange(w) / cell
    y0 = np.floor(y).astype(int)
    x0 = np.floor(x).astype(int)
    fy = y - y0
    fx = x - x0
    fy = fy * fy * (3 - 2 * fy)
    fx = fx * fx * (3 - 2 * fx)
    y0 %= gh
    x0 %= gw
    y1 = (y0 + 1) % gh
    x1 = (x0 + 1) % gw
    a = g[y0][:, x0]
    b = g[y0][:, x1]
    c = g[y1][:, x0]
    d = g[y1][:, x1]
    top = a + (b - a) * fx[None, :]
    bot = c + (d - c) * fx[None, :]
    return top + (bot - top) * fy[:, None]


def fbm(h, w, cells, rng):
    out = np.zeros((h, w))
    amp, tot = 1.0, 0.0
    for c in cells:
        out += value_noise(h, w, c, rng) * amp
        tot += amp
        amp *= 0.55
    return out / tot


def tendril_masks(width_dip=24, period_dip=96, ribs=7, seed=7):
    """A main ribbed tube with uneven ribs and a thinner strand twining over it, veins on the body."""
    rng = np.random.default_rng(seed)
    w, h = width_dip * PX, period_dip * PX
    yy, xx = np.mgrid[0:h, 0:w].astype(float)

    def tube(cx, radius, ribs_n, seed_r):
        edges = rib_profile(ribs_n, h, seed_r)
        idx = np.clip(np.searchsorted(edges, yy[:, 0], side="right") - 1, 0, ribs_n - 1)
        t = ((yy[:, 0] - edges[idx]) / (edges[idx + 1] - edges[idx]))[:, None] * np.ones((1, w))
        bulge = np.sin(np.pi * t) ** 0.7
        r = radius * (0.86 + 0.14 * bulge)
        d = np.abs(xx - cx) / r
        b = np.clip((1.0 - d) * r / 1.2, 0, 1)
        across = np.sqrt(np.clip(1 - d ** 2, 0, 1)) * np.clip(1.2 - 0.6 * (xx - cx) / r, 0, 1)
        crease = 0.25 + 0.75 * np.clip(np.sin(np.pi * t) * 3.0, 0, 1)
        m = b * across * crease
        crown = np.clip(1 - np.abs(t - 0.3) / 0.2, 0, 1)
        hl = np.clip(1 - np.abs((xx - cx) / r + 0.3) / 0.35, 0, 1)
        lt = b * crown * hl
        return b, m, lt

    sway = np.sin(yy / h * 2 * np.pi) * w * 0.04
    # the main tube, and a thin tube bundled behind it on the right with its own, tighter ribs
    b1, m1, l1 = tube(w * 0.40 + sway, w * 0.34, ribs, seed)
    b2, m2, l2 = tube(w * 0.80 - sway * 0.6, w * 0.15, 11, seed + 3)
    vn = fbm(h, w, [32, 16], rng)
    veins = np.clip(1 - np.abs(vn - 0.5) / 0.025, 0, 1) * (b1 > 0.7)
    m1 = m1 * (1 - 0.4 * veins)
    behind = b1 > 0.2
    body = np.maximum(b1, b2)
    mid = np.where(behind, m1, m2 * 0.75)
    lit = np.where(behind, l1, l2 * 0.6)
    return body, np.clip(mid, 0, 1), np.clip(lit, 0, 1)


def tendril():
    body, mid, lit = tendril_masks()
    save("tendril-body", body)
    save("tendril-mid", mid, 0.4)
    save("tendril-lit", lit, 0.6)
    save("tendril-h-body", np.rot90(body, -1))
    save("tendril-h-mid", np.rot90(mid, -1), 0.4)
    save("tendril-h-lit", np.rot90(lit, -1), 0.6)


# --- Terran plate: panel cut lines with lit chamfers, bolts, grime and scratches (256 DIP tile) ---------------------
def plate_textures():
    from PIL import ImageDraw
    rng = np.random.default_rng(42)
    s = 256 * PX
    img_d = Image.new("L", (s, s), 0)
    img_l = Image.new("L", (s, s), 0)
    dd = ImageDraw.Draw(img_d)
    dl = ImageDraw.Draw(img_l)

    def panel(x0, y0, x1, y1, c, notch):
        pts = [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]
        if notch:
            mx = (x0 + x1) / 2
            pts = [(x0 + c, y0), (mx - 30, y0), (mx - 22, y0 + 8), (mx + 22, y0 + 8), (mx + 30, y0)] + pts[1:]
        P = [(x * PX, y * PX) for x, y in pts]
        P.append(P[0])
        dd.line(P, fill=255, width=3)
        dl.line([(x + PX, y + PX) for x, y in P], fill=255, width=2)

    for x0, y0, x1, y1, c, n in [(8, 10, 120, 96, 8, True), (132, 10, 248, 60, 6, False), (132, 70, 248, 150, 10, False),
                                 (8, 108, 60, 246, 6, False), (70, 108, 120, 180, 6, False), (70, 190, 248, 246, 8, True),
                                 (132, 160, 248, 182, 4, False)]:
        panel(x0, y0, x1, y1, c, n)
    for bx, by in [(16, 18), (112, 18), (16, 88), (112, 88), (140, 18), (240, 18), (240, 142), (78, 198), (240, 238), (16, 238)]:
        r = 2.6 * PX
        dd.ellipse((bx * PX - r, by * PX - r, bx * PX + r, by * PX + r), outline=255, width=2)
        dl.ellipse((bx * PX - r * 0.45, by * PX - r * 0.45, bx * PX + r * 0.1, by * PX + r * 0.1), fill=255)
    dark = np.asarray(img_d, float) / 255
    litm = np.asarray(img_l, float) / 255 * (1 - dark)
    save("plate-seams", dark, 0.4)
    save("plate-seams-lit", litm * 0.9, 0.3)
    g = fbm(s, s, [64, 32, 12, 5], rng)
    grime_dark = np.clip((0.55 - g) * 2.2, 0, 1) ** 1.4
    grime_lit = np.clip((g - 0.55) * 2.0, 0, 1) ** 1.2
    sc = np.zeros((s, s))
    for _ in range(70):
        y, x = rng.integers(0, s, 2)
        ln = int(rng.integers(8, 70)) * PX
        ang = rng.uniform(-0.5, 0.5) + (np.pi / 2 if rng.random() < 0.3 else 0)
        al = rng.uniform(0.3, 0.9)
        for t in range(ln):
            xi = int(x + np.cos(ang) * t) % s
            yi = int(y + np.sin(ang) * t) % s
            sc[yi, xi] = max(sc[yi, xi], al * (1 - t / ln))
    flecks = (fbm(s, s, [6, 3], rng) > 0.74).astype(float) * 0.7
    save("plate-grime-dark", grime_dark)
    save("plate-grime-lit", np.clip(grime_lit * 0.6 + sc * 0.8 + flecks * 0.5, 0, 1))


# --- Grille: horizontal slats (48x8 DIP tile; the slot is dark, its lower lip lit) --------------------------------
def grille():
    w, h = 48 * PX, 8 * PX
    d = np.zeros((h, w))
    lt = np.zeros((h, w))
    d[1 * PX:4 * PX, :] = 1
    lt[4 * PX:4 * PX + 1, :] = 1
    save("grille-dark", d)
    save("grille-lit", lt * 0.8)


# --- Protoss enamel: fine scan lines + speckle, cloudy sheen, carved tech grooves with lit edges (256 DIP tile) -----
def enamel_textures():
    from PIL import ImageDraw
    rng = np.random.default_rng(77)
    s = 256 * PX
    scan = np.zeros((s, s))
    scan[::3, :] = 1.0
    speck = np.clip((fbm(s, s, [4, 2], rng) - 0.5) * 3, 0, 1)
    glow = fbm(s, s, [128, 64], rng)
    save("enamel-scan", np.clip(scan * 0.55 + speck * 0.35, 0, 1))
    save("enamel-cloud", np.clip((glow - 0.35) * 1.8, 0, 1))
    gd = Image.new("L", (s, s), 0)
    gl = Image.new("L", (s, s), 0)
    d1 = ImageDraw.Draw(gd)
    d2 = ImageDraw.Draw(gl)

    def pill(x0, y0, x1, y1):
        r = min(x1 - x0, y1 - y0) / 2 * PX
        box = (x0 * PX, y0 * PX, x1 * PX, y1 * PX)
        d1.rounded_rectangle(box, r, outline=255, width=2 * PX)
        d2.rounded_rectangle((box[0] + PX, box[1] + PX, box[2] - PX, box[3] - PX), max(1, r - PX), outline=255, width=PX)

    def run(points):
        P = [(x * PX, y * PX) for x, y in points]
        d1.line(P, fill=255, width=2 * PX, joint="curve")
        d2.line([(x + PX, y) for x, y in P], fill=255, width=PX, joint="curve")

    pill(14, 20, 24, 92); pill(14, 104, 24, 140); pill(14, 152, 24, 236)
    pill(40, 30, 120, 40); pill(132, 30, 230, 40)
    run([(40, 60), (200, 60), (200, 120), (240, 120)])
    run([(60, 80), (60, 200), (180, 200)])
    pill(90, 96, 100, 176); pill(120, 150, 216, 160); pill(232, 170, 242, 246)
    run([(40, 226), (210, 226)])
    for cx, cy in [(200, 60), (60, 200), (240, 120)]:
        d2.ellipse(((cx - 3) * PX, (cy - 3) * PX, (cx + 3) * PX, (cy + 3) * PX), fill=255)
    save("enamel-grooves", np.asarray(gd, float) / 255, 0.6)
    save("enamel-grooves-lit", np.asarray(gl, float) / 255, 0.8)


# --- Zerg skin: veins, folds and pores for flesh surfaces (256 DIP tile) ------------------------------------------
def flesh_textures():
    rng = np.random.default_rng(13)
    s = 256 * PX
    n1 = fbm(s, s, [64, 32], rng)
    veins = np.clip(1 - np.abs(n1 - 0.5) / 0.018, 0, 1)
    n2 = fbm(s, s, [96, 40], rng)
    folds = np.clip(1 - np.abs(n2 - 0.5) / 0.09, 0, 1) ** 2
    pores = (fbm(s, s, [5, 3], rng) < 0.3).astype(float)
    wet = np.clip((n2 - 0.62) * 4, 0, 1) * np.clip((n1 - 0.45) * 3, 0, 1)
    save("flesh-veins", np.clip(veins * 0.8 + folds * 0.8 + pores * 0.15, 0, 1), 0.8)
    save("flesh-wet", wet, 1.0)


# --- creep ring: tendrils looping around an ellipse ----------------------------------------------
def creep_ring():
    W, H = 320 * PX, 220 * PX
    body = np.zeros((H, W))
    mid = np.zeros((H, W))
    lit = np.zeros((H, W))
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    cx, cy = W / 2, H / 2
    strands = [
        # (rx, ry, thickness DIP, phase, wobble amp, wobble freq, rib period DIP, arc start, arc end)
        (0.40, 0.36, 9.0, 0.0, 0.030, 3, 11, -0.10, 1.10),
        (0.43, 0.39, 6.5, 1.7, 0.040, 4, 9, 0.15, 0.95),
        (0.37, 0.33, 5.0, 3.1, 0.050, 5, 8, 0.55, 1.45),
        (0.45, 0.41, 4.0, 4.4, 0.035, 6, 7, -0.40, 0.35),
    ]
    for rx, ry, th, ph, amp, fq, per, a0, a1 in strands:
        n = 1400
        ang = np.linspace(a0 * np.pi, a1 * np.pi, n) + ph
        wob = 1 + amp * np.sin(ang * fq + ph * 2)
        px = cx + np.cos(ang) * rx * W * wob
        py = cy + np.sin(ang) * ry * H * wob * 1.0
        seg = np.hypot(np.diff(px), np.diff(py))
        s = np.concatenate([[0], np.cumsum(seg)])
        # taper at both ends
        u = np.linspace(0, 1, n)
        taper = np.clip(np.minimum(u, 1 - u) * 6, 0, 1) ** 0.7
        for i in range(0, n, 2):
            ribt = (s[i] / (per * PX)) % 1.0
            r = th * PX * taper[i] * (0.75 + 0.25 * math.sin(math.pi * ribt) ** 0.6)
            if r < 0.8:
                continue
            x0, x1 = int(px[i] - r - 2), int(px[i] + r + 3)
            y0, y1 = int(py[i] - r - 2), int(py[i] + r + 3)
            x0, y0 = max(x0, 0), max(y0, 0)
            sub = (slice(y0, y1), slice(x0, x1))
            d = np.hypot(xx[sub] - px[i], yy[sub] - py[i]) / r
            b = np.clip((1 - d) * r / 1.5, 0, 1)
            body[sub] = np.maximum(body[sub], b)
            m = b * np.sqrt(np.clip(1 - d ** 2, 0, 1)) * min(1, math.sin(math.pi * ribt) * 1.8)
            mid[sub] = np.maximum(mid[sub], m)
            ly = np.clip(1 - np.hypot(xx[sub] - px[i] + r * 0.25, yy[sub] - py[i] + r * 0.35) / (r * 0.55), 0, 1)
            lit[sub] = np.maximum(lit[sub], b * ly * max(0, 1 - abs(ribt - 0.32) / 0.3))
    save("creep-body", body)
    save("creep-mid", mid, 0.5)
    save("creep-lit", lit, 0.8)


# --- Zerg flesh deck mottle: large soft dark patches and folds (256 DIP tile) -------------------------------------
def flesh_mottle():
    rng = np.random.default_rng(31)
    s = 256 * PX
    n = fbm(s, s, [128, 64, 24], rng)
    save("flesh-mottle", np.clip((0.56 - n) * 2.6, 0, 1) ** 1.2)
    # sinew strands: long dark-edged ridges running roughly across, lit on their upper side
    n2 = fbm(s, s, [96, 48], rng)
    ridge = np.clip(1 - np.abs(n2 - 0.5) / 0.05, 0, 1)
    shade = np.roll(ridge, 3 * PX, axis=0)
    save("flesh-sinew", np.clip(shade - ridge * 0.6, 0, 1), 0.6)
    save("flesh-sinew-lit", np.clip(ridge - shade * 0.5, 0, 1), 0.8)


# --- Zerg ridge: a thick ribbed tendril along x with a slow wave and carapace thorns on top (256x48 DIP tile) -------
def zerg_ridge():
    w, h = 256 * PX, 48 * PX
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    cy = h * 0.62 + np.sin(xx / w * 2 * np.pi) * h * 0.08 + np.sin(xx / w * 6 * np.pi + 1.3) * h * 0.03
    r = h * 0.22 * (1 + 0.18 * np.sin(xx / w * 4 * np.pi + 0.4))
    edges = rib_profile(22, w, 5)
    idx = np.clip(np.searchsorted(edges, xx[0], side="right") - 1, 0, 21)
    t = ((xx[0] - edges[idx]) / (edges[idx + 1] - edges[idx]))[None, :] * np.ones((h, 1))
    rr = r * (0.86 + 0.14 * np.sin(np.pi * t) ** 0.7)
    d = np.abs(yy - cy) / rr
    body = np.clip((1 - d) * rr / 1.2, 0, 1)
    across = np.sqrt(np.clip(1 - d ** 2, 0, 1)) * np.clip(1.2 + 0.6 * (yy - cy) / rr, 0, 1)
    crease = 0.25 + 0.75 * np.clip(np.sin(np.pi * t) * 3.0, 0, 1)
    mid = body * across * crease
    lit = body * np.clip(1 - np.abs(t - 0.3) / 0.2, 0, 1) * np.clip(1 - np.abs((yy - cy) / rr + 0.45) / 0.35, 0, 1)
    # thorns: curved spikes rising from the top of the tube, leaning right, every ~64 DIP with jitter
    from PIL import ImageDraw
    th = Image.new("L", (w, h), 0)
    tl = Image.new("L", (w, h), 0)
    d1 = ImageDraw.Draw(th)
    d2 = ImageDraw.Draw(tl)
    r2 = np.random.default_rng(9)
    for k in range(4):
        x0 = (k * 64 + r2.uniform(8, 40)) * PX
        xi = int(x0) % w
        base_y = cy[0, xi] - r[0, xi] * 0.7
        hgt = r2.uniform(20, 26) * PX
        bw = r2.uniform(11, 15) * PX
        lean = r2.uniform(10, 15) * PX
        pts = [(x0 - bw, base_y + 2 * PX), (x0 + lean * 0.4, base_y - hgt * 0.55), (x0 + lean, base_y - hgt),
               (x0 + bw * 0.5, base_y - hgt * 0.45), (x0 + bw, base_y + 2 * PX)]
        for off in (0, -w, w):
            P = [(x + off, y) for x, y in pts]
            d1.polygon(P, fill=255)
            d2.line([P[1], P[2]], fill=255, width=PX)
    thorn = np.asarray(th, float) / 255
    tlit = np.asarray(tl, float) / 255
    body = np.maximum(body, thorn)
    mid = np.maximum(mid, thorn * 0.75)
    lit = np.maximum(lit, tlit * 0.9)
    save("ridge-body", body)
    save("ridge-mid", np.clip(mid, 0, 1), 0.4)
    save("ridge-lit", np.clip(lit, 0, 1), 0.6)


def sheet(path):
    files = ["metal-grain", "tendril-body", "tendril-mid", "tendril-lit", "creep-body", "creep-mid", "creep-lit"]
    ims = [Image.open(os.path.join(OUT, f + ".png")) for f in files]
    W = sum(i.width for i in ims) + 20 * len(ims)
    H = max(i.height for i in ims) + 20
    out = Image.new("RGBA", (W, H), (20, 20, 26, 255))
    x = 10
    for im in ims:
        out.alpha_composite(im, (x, 10))
        x += im.width + 20
    # composite tendril in colour for a sanity look
    out.save(path)


if __name__ == "__main__":
    metal_grain()
    tendril()
    creep_ring()
    plate_textures()
    grille()
    enamel_textures()
    flesh_textures()
    flesh_mottle()
    zerg_ridge()
    if "--sheet" in sys.argv:
        sheet(sys.argv[sys.argv.index("--sheet") + 1])
    print("wrote", OUT)
