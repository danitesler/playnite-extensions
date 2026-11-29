#!/usr/bin/env python3
"""Hearthside procedural white-mask sprite generator. Deterministic (fixed seed).

Generates white-mask RGBA PNGs (RGB 255, effect in alpha) in src/Images/fx/
at 2 px per DIP (192 dpi) so XAML fills rectangles/shapes with DynamicResource
theme brushes via OpacityMask, and HTML previews reuse the exact same files via
CSS -webkit-mask / -webkit-mask-box-image. ThemeModifier recolors every texture
and ornament automatically.

Usage:
    python src/themes/Hearthside/art/sprites.py [--sheet path/to/sheet.png]
"""
import argparse
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
THEME = os.path.dirname(HERE)
OUT = os.path.join(THEME, "src", "Images", "fx")
os.makedirs(OUT, exist_ok=True)

PX = 2
DPI = 96 * PX


def save_mask(name: str, alpha_01: np.ndarray, blur: float = 0.0) -> np.ndarray:
    a = np.clip(alpha_01, 0.0, 1.0)
    img_a = Image.fromarray((a * 255.0 + 0.5).astype(np.uint8), "L")
    if blur > 0:
        img_a = img_a.filter(ImageFilter.GaussianBlur(blur))
    arr_a = np.array(img_a, dtype=np.uint8)
    rgba = np.dstack([
        np.full_like(arr_a, 255),
        np.full_like(arr_a, 255),
        np.full_like(arr_a, 255),
        arr_a,
    ])
    path = os.path.join(OUT, f"{name}.png")
    Image.fromarray(rgba, "RGBA").save(path, optimize=True, dpi=(DPI, DPI))
    return arr_a.astype(np.float32) / 255.0


def value_noise2(h: int, w: int, cy: int, cx: int, seed: int) -> np.ndarray:
    """Periodic 2D smooth value noise (tileable in both axes)."""
    rng = np.random.default_rng(seed)
    g = rng.random((cy, cx), dtype=np.float32)
    ys = np.arange(h, dtype=np.float32) / h * cy
    xs = np.arange(w, dtype=np.float32) / w * cx
    yi = np.floor(ys).astype(int) % cy
    xi = np.floor(xs).astype(int) % cx
    ty = ys - np.floor(ys)
    tx = xs - np.floor(xs)
    ty = ty * ty * (3.0 - 2.0 * ty)
    tx = tx * tx * (3.0 - 2.0 * tx)
    y1 = (yi + 1) % cy
    x1 = (xi + 1) % cx
    a = g[yi][:, xi] * (1.0 - tx) + g[yi][:, x1] * tx
    b = g[y1][:, xi] * (1.0 - tx) + g[y1][:, x1] * tx
    return a * (1.0 - ty[:, None]) + b * ty[:, None]


def gen_wood_grain() -> np.ndarray:
    """Seamless 128x128 DIP (256x256 px) rich carved walnut horizontal timber planks with knot eddies & carved seams."""
    n = 128 * PX
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    warp_lo = value_noise2(n, n, 4, 3, 62801)
    warp_mid = value_noise2(n, n, 10, 5, 62802)
    warp_hi = value_noise2(n, n, 24, 8, 62805)
    # Chunky organic walnut grain waves
    phase = (y / n) * 2.0 * math.pi * 8.0 + warp_lo * 5.6 + warp_mid * 2.1 + warp_hi * 0.65
    rings = np.power(0.5 + 0.5 * np.sin(phase), 1.35)
    # Streaked timber pores stretched horizontally
    pores = value_noise2(n, n, 52, 6, 62803)
    chisel = value_noise2(n, n, 28, 4, 62804)
    # Two carved plank join grooves across the 128-DIP tile
    plank_dist = np.minimum(np.abs(y - n * 0.25), np.abs(y - n * 0.75))
    plank_seam = np.exp(-((plank_dist / 2.2) ** 2)) * 0.58
    plank_band = np.where((y >= n * 0.25) & (y < n * 0.75), 0.14, 0.0)
    alpha = 0.34 * rings + 0.34 * pores + 0.18 * chisel + plank_seam + plank_band
    alpha = (alpha - alpha.min()) / max(1e-5, alpha.max() - alpha.min())
    return save_mask("wood-grain", 0.06 + 0.90 * alpha, blur=0.35)


def gen_wood_grain_v() -> np.ndarray:
    """Seamless 128x128 DIP (256x256 px) rich vertical carved walnut timber grain for rail pillars & side panels."""
    n = 128 * PX
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    warp_lo = value_noise2(n, n, 3, 4, 62901)
    warp_mid = value_noise2(n, n, 5, 10, 62902)
    warp_hi = value_noise2(n, n, 8, 24, 62905)
    phase = (x / n) * 2.0 * math.pi * 8.0 + warp_lo * 5.4 + warp_mid * 2.0 + warp_hi * 0.6
    rings = np.power(0.5 + 0.5 * np.sin(phase), 1.35)
    pores = value_noise2(n, n, 6, 52, 62903)
    chisel = value_noise2(n, n, 4, 28, 62904)
    plank_dist = np.minimum(np.abs(x - n * 0.33), np.abs(x - n * 0.78))
    plank_seam = np.exp(-((plank_dist / 2.0) ** 2)) * 0.52
    plank_band = np.where((x >= n * 0.33) & (x < n * 0.78), 0.12, 0.0)
    alpha = 0.35 * rings + 0.34 * pores + 0.18 * chisel + plank_seam + plank_band
    alpha = (alpha - alpha.min()) / max(1e-5, alpha.max() - alpha.min())
    return save_mask("wood-grain-v", 0.06 + 0.90 * alpha, blur=0.35)


def gen_parchment_grain() -> np.ndarray:
    """Seamless 160x160 DIP (320x320 px) tactile aged vellum mottling, laid paper fibers & light foxing tooth."""
    n = 160 * PX
    cloud = value_noise2(n, n, 4, 4, 62811)
    mottle = value_noise2(n, n, 9, 9, 62812)
    blotch = value_noise2(n, n, 16, 16, 62816)
    fiber_h = value_noise2(n, n, 48, 14, 62813)
    fiber_v = value_noise2(n, n, 14, 48, 62814)
    speck = value_noise2(n, n, 80, 80, 62815)
    # Warm organic vellum clouding + fine cross-laid tooth + subtle age speckles
    alpha = (
        0.34 * cloud
        + 0.26 * mottle
        + 0.14 * np.power(blotch, 1.5)
        + 0.11 * fiber_h
        + 0.09 * fiber_v
        + 0.06 * np.power(speck, 2.4)
    )
    alpha = (alpha - alpha.min()) / max(1e-5, alpha.max() - alpha.min())
    return save_mask("parchment-grain", 0.04 + 0.92 * alpha, blur=0.35)


def gen_stone_grain() -> np.ndarray:
    """Seamless 128x128 DIP (256x256 px) chiselled slate/sandstone mineral mottle for iron & stone frames."""
    n = 128 * PX
    lo = value_noise2(n, n, 6, 6, 62841)
    mid = value_noise2(n, n, 16, 16, 62842)
    grit = value_noise2(n, n, 48, 48, 62843)
    # Ridged stone fractures (1 - |2*n - 1|)^3
    vein_src = value_noise2(n, n, 10, 10, 62844)
    vein = np.power(1.0 - np.abs(2.0 * vein_src - 1.0), 4.0) * 0.42
    alpha = 0.34 * lo + 0.28 * mid + 0.22 * grit + vein
    alpha = (alpha - alpha.min()) / max(1e-5, alpha.max() - alpha.min())
    return save_mask("stone-grain", 0.05 + 0.90 * alpha, blur=0.35)


def gen_parchment_sheet() -> np.ndarray:
    """9-slice gently deckled parchment folio sheet: 72x72 DIP (144x144 px), slice 20+32+20 DIP.
    Strictly periodic edge roughness across the 32-DIP middle band so stretching has zero seam.
    """
    d = 72 * PX
    tile_w = 32 * PX
    c0 = 20 * PX
    rng = np.random.default_rng(62821)

    def periodic_edge(length: int, period: int, amps=(1.35, 0.7, 0.32)) -> np.ndarray:
        out = np.zeros(length, dtype=np.float32)
        for amp, freq in zip(amps, (1, 2, 4)):
            ph = rng.random() * 2.0 * math.pi
            t = (np.arange(length, dtype=np.float32) - c0) / period
            out += amp * np.sin(2.0 * math.pi * freq * t + ph)
        return out

    n_top = periodic_edge(d, tile_w)
    n_bot = periodic_edge(d, tile_w)
    n_lft = periodic_edge(d, tile_w)
    n_rgt = periodic_edge(d, tile_w)

    y, x = np.mgrid[0:d, 0:d].astype(np.float32)
    margin = 4.5 * PX
    d_top = y - (margin + n_top[x.astype(int)])
    d_bot = (d - 1 - margin + n_bot[x.astype(int)]) - y
    d_lft = x - (margin + n_lft[y.astype(int)])
    d_rgt = (d - 1 - margin + n_rgt[y.astype(int)]) - x

    corner_r = 5.0 * PX
    dx_c = np.maximum(0.0, corner_r - np.minimum(d_lft, d_rgt))
    dy_c = np.maximum(0.0, corner_r - np.minimum(d_top, d_bot))
    sd_box = np.minimum(np.minimum(d_top, d_bot), np.minimum(d_lft, d_rgt))
    sd = np.where((dx_c > 0) & (dy_c > 0), corner_r - np.hypot(dx_c, dy_c), sd_box)

    alpha = np.clip(0.5 + sd / (1.3 * PX), 0.0, 1.0)
    return save_mask("parchment-sheet", alpha, blur=0.3)


def gen_glow_frame() -> np.ndarray:
    """9-slice silky outer arcane / gold / playable aura: 128x128 DIP (256x256 px), slice 44+40+44 DIP."""
    d = 128 * PX
    pad = 22 * PX
    r = 10 * PX
    y, x = np.mgrid[0:d, 0:d].astype(np.float32)
    cx = (d - 1) / 2.0
    cy = (d - 1) / 2.0
    hx = (d / 2.0) - pad - r
    hy = (d / 2.0) - pad - r
    qx = np.abs(x - cx) - hx
    qy = np.abs(y - cy) - hy
    outside = np.hypot(np.maximum(qx, 0.0), np.maximum(qy, 0.0))
    inside = np.minimum(np.maximum(qx, qy), 0.0)
    sd = outside + inside - r

    sd_pos = np.maximum(sd, 0.0)
    outer = np.where(sd >= 0.0, np.exp(-((sd_pos / (7.5 * PX)) ** 1.35)) * 0.94, 0.0)
    wide = np.where(sd >= 0.0, np.exp(-((sd_pos / (14.5 * PX)) ** 1.6)) * 0.45, 0.0)
    inner_rim = np.where(sd < 0.0, np.exp(-((sd / (3.2 * PX)) ** 2.0)) * 0.58, 0.0)
    edge_dist = np.minimum(np.minimum(x, d - 1 - x), np.minimum(y, d - 1 - y))
    edge_fade = np.clip(edge_dist / (5.0 * PX), 0.0, 1.0)
    alpha = np.clip((outer + wide + inner_rim) * edge_fade, 0.0, 1.0)
    return save_mask("glow-frame", alpha, blur=0.8)


def gen_corner_clasp() -> np.ndarray:
    """40x40 DIP (80x80 px) chunky Hearthstone tavern-box beveled brass/iron corner L-bracket with raised rivet."""
    d = 40 * PX
    ss = 4
    S = PX * ss
    n = d * ss
    img = Image.new("L", (n, n), 0)
    dr = ImageDraw.Draw(img)

    poly = [
        (1.5 * S, 1.5 * S),
        (33.5 * S, 1.5 * S),
        (38.5 * S, 7.0 * S),
        (32.0 * S, 12.5 * S),
        (14.5 * S, 12.5 * S),
        (12.5 * S, 14.5 * S),
        (12.5 * S, 32.0 * S),
        (7.0 * S, 38.5 * S),
        (1.5 * S, 33.5 * S),
    ]
    dr.polygon(poly, fill=220)

    # Bold top-left lantern bevel
    dr.line([(2.5 * S, 2.5 * S), (32.5 * S, 2.5 * S)], fill=255, width=2 * S)
    dr.line([(2.5 * S, 2.5 * S), (2.5 * S, 32.5 * S)], fill=255, width=2 * S)

    # Inner stepped gusset plate
    dr.polygon([(14.0 * S, 14.0 * S), (22.0 * S, 14.0 * S), (14.0 * S, 22.0 * S)], fill=155)

    # Spearhead bracket finials
    dr.polygon([(31.0 * S, 4.5 * S), (37.0 * S, 7.0 * S), (31.0 * S, 9.5 * S)], fill=255)
    dr.polygon([(4.5 * S, 31.0 * S), (7.0 * S, 37.0 * S), (9.5 * S, 31.0 * S)], fill=255)

    # Raised dome rivet at corner junction
    rx, ry = 8.2 * S, 8.2 * S
    r_groove = 4.3 * S
    r_stud = 2.8 * S
    dr.ellipse([rx - r_groove, ry - r_groove, rx + r_groove, ry + r_groove], fill=55)
    dr.ellipse([rx - r_stud, ry - r_stud, rx + r_stud, ry + r_stud], fill=255)

    small = img.resize((d, d), Image.Resampling.LANCZOS)
    arr = np.array(small, dtype=np.float32) / 255.0
    return save_mask("corner-clasp", arr)


def gen_hearth_halo() -> np.ndarray:
    """64x64 DIP (128x128 px) centered radial arcane/lantern bloom with subtle compass rays."""
    n = 64 * PX
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    cx = (n - 1) / 2.0
    dx = (x - cx) / cx
    dy = (y - cx) / cx
    r = np.hypot(dx, dy)
    ang = np.arctan2(dy, dx)
    core = np.exp(-((r / 0.42) ** 2.0)) * 0.88
    halo = np.exp(-((r / 0.72) ** 2.2)) * 0.42
    rays = (0.5 + 0.5 * np.cos(8.0 * ang)) ** 3.0 * np.exp(-((r / 0.68) ** 2.0)) * 0.24
    fade = np.clip((1.0 - r) / 0.15, 0.0, 1.0)
    alpha = np.clip((core + halo + rays) * fade, 0.0, 1.0)
    return save_mask("hearth-halo", alpha, blur=0.6)


def gen_metal_sheen() -> np.ndarray:
    """64x32 DIP (128x64 px) brushed lantern highlight & top-edge specular sheen for metal/gold plates."""
    w, h = 64 * PX, 32 * PX
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u = x / (w - 1)
    v = y / (h - 1)
    vert = np.exp(-((v / 0.38) ** 1.6)) * 0.72
    top_lip = np.exp(-((v / 0.06) ** 2.0)) * 0.95
    horiz = 0.65 + 0.35 * np.sin(u * math.pi)
    brush = 0.86 + 0.14 * value_noise2(h, w, 24, 4, 62831)
    alpha = np.clip((vert + top_lip) * horiz * brush, 0.0, 1.0)
    return save_mask("metal-sheen", alpha, blur=0.4)


def gen_arcane_swirl() -> np.ndarray:
    """96x96 DIP (192x192 px) arcane vortex: three tightening spiral arms, hot core & soft rim fade."""
    n = 96 * PX
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    c = (n - 1) / 2.0
    dx = (x - c) / c
    dy = (y - c) / c
    r = np.hypot(dx, dy)
    ang = np.arctan2(dy, dx)
    arms = 3.0
    phase = arms * ang + 7.5 * np.sqrt(np.maximum(r, 1e-4))
    band = (0.5 + 0.5 * np.cos(phase)) ** 2.4
    fine = (0.5 + 0.5 * np.cos(2.0 * phase + 1.3)) ** 5.5 * 0.38
    streak = 0.82 + 0.18 * value_noise2(n, n, 24, 24, 41729)
    env = np.clip((1.0 - r) / 0.32, 0.0, 1.0) ** 1.4 * np.clip(r / 0.08, 0.0, 1.0)
    core = np.exp(-((r / 0.25) ** 2.0)) * 0.92
    alpha = np.clip((band * 0.88 + fine) * streak * env + core, 0.0, 1.0)
    return save_mask("arcane-swirl", alpha, blur=1.1)


def gen_iron_grain() -> np.ndarray:
    """64x64 DIP (128x128 px) seamless hammered-iron mottle for riveted iron plaques & button casings."""
    n = 64 * PX
    mottle = value_noise2(n, n, 8, 8, 53117) * 0.58 + value_noise2(n, n, 32, 32, 53118) * 0.42
    pits = np.clip((value_noise2(n, n, 24, 24, 53119) - 0.68) * 2.5, 0.0, 1.0) * 0.35
    alpha = np.clip((mottle - 0.30) * 1.2 + pits, 0.0, 1.0)
    return save_mask("iron-grain", alpha, blur=0.45)


def gen_parchment_vignette() -> np.ndarray:
    """192x192 DIP (384x384 px) stretched warm aged-book edge & corner vignette with organic tea-stained falloff."""
    n = 192 * PX
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    u = (x / (n - 1)) * 2.0 - 1.0
    v = (y / (n - 1)) * 2.0 - 1.0
    # Superellipse distance (p=2.6) hugs corners & edges while keeping the center clean and bright
    r = np.power(np.abs(u) ** 2.6 + np.abs(v) ** 2.6, 1.0 / 2.6)
    edge = np.clip((r - 0.54) / 0.68, 0.0, 1.0) ** 1.55
    # Subtle organic aging variation along the vignette rim
    stain = 0.82 + 0.18 * value_noise2(n, n, 8, 8, 62877)
    alpha = np.clip(edge * stain, 0.0, 1.0)
    return save_mask("parchment-vignette", alpha, blur=2.2)


def gen_tome_corner() -> np.ndarray:
    """64x64 DIP (128x128 px) delicate Hearthstone illuminated manuscript corner flourish (Collection Manager / Quests)."""
    d = 64 * PX
    ss = 4
    S = PX * ss
    n = d * ss
    img = Image.new("L", (n, n), 0)
    dr = ImageDraw.Draw(img)

    # Outer & inner fine calligraphic rules meeting at the top-left corner
    dr.line([(6 * S, 6 * S), (58 * S, 6 * S)], fill=220, width=int(1.6 * S))
    dr.line([(6 * S, 6 * S), (6 * S, 58 * S)], fill=220, width=int(1.6 * S))
    dr.line([(12 * S, 12 * S), (46 * S, 12 * S)], fill=150, width=int(1.0 * S))
    dr.line([(12 * S, 12 * S), (12 * S, 46 * S)], fill=150, width=int(1.0 * S))

    # Corner diamond medallion
    cx, cy = 8.5 * S, 8.5 * S
    dr.polygon([(cx, cy - 5.2 * S), (cx + 5.2 * S, cy), (cx, cy + 5.2 * S), (cx - 5.2 * S, cy)], fill=245)
    dr.polygon([(cx, cy - 2.2 * S), (cx + 2.2 * S, cy), (cx, cy + 2.2 * S), (cx - 2.2 * S, cy)], fill=70)

    # Calligraphic spiral scroll curls along top & left arms
    dr.arc([16 * S, 14 * S, 32 * S, 30 * S], start=180, end=40, fill=215, width=int(1.4 * S))
    dr.arc([20 * S, 18 * S, 28 * S, 26 * S], start=0, end=250, fill=190, width=int(1.1 * S))
    dr.arc([14 * S, 16 * S, 30 * S, 32 * S], start=90, end=310, fill=185, width=int(1.2 * S))

    # Tapered diamond finials at arm ends
    dr.polygon([(54 * S, 6 * S), (58 * S, 3.5 * S), (62 * S, 6 * S), (58 * S, 8.5 * S)], fill=235)
    dr.polygon([(6 * S, 54 * S), (8.5 * S, 58 * S), (6 * S, 62 * S), (3.5 * S, 58 * S)], fill=235)
    # Small accent dots
    dr.ellipse([44 * S, 10.2 * S, 47.6 * S, 13.8 * S], fill=200)
    dr.ellipse([10.2 * S, 44 * S, 13.8 * S, 47.6 * S], fill=200)

    small = img.resize((d, d), Image.Resampling.LANCZOS)
    arr = np.array(small, dtype=np.float32) / 255.0
    return save_mask("tome-corner", arr)


def gen_card_shadow() -> np.ndarray:
    """128x128 DIP (256x256 px) 9-slice (44+40+44) silky-soft solid-center Gaussian drop shadow mask."""
    n = 128 * PX
    img = Image.new("L", (n, n), 0)
    dr = ImageDraw.Draw(img)
    pad = 28 * PX
    rad = 10 * PX
    dr.rounded_rectangle([pad, pad, n - 1 - pad, n - 1 - pad], radius=rad, fill=255)
    img = img.filter(ImageFilter.GaussianBlur(radius=11.0 * PX))
    arr = np.array(img, dtype=np.float32) / 255.0
    # Smoothly fade the outermost 4px to 0 so the 9-slice border never clips visibly
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    edge_d = np.minimum(np.minimum(x, n - 1 - x), np.minimum(y, n - 1 - y))
    arr *= np.clip(edge_d / (6.0 * PX), 0.0, 1.0)
    return save_mask("card-shadow", arr)


def build_contact_sheet(masks: dict, out_path: str):
    """Save a dark-backed visual contact sheet so every sprite can be inspected at 1:1."""
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    cols = 4
    cell = 280
    rows = math.ceil(len(masks) / cols)
    sheet = Image.new("RGB", (cols * cell, rows * cell), (36, 22, 12))
    dr = ImageDraw.Draw(sheet)
    tint_map = {
        "wood-grain": (165, 118, 66),
        "wood-grain-v": (165, 118, 66),
        "parchment-grain": (231, 211, 165),
        "parchment-sheet": (231, 211, 165),
        "stone-grain": (138, 129, 116),
        "glow-frame": (30, 200, 255),
        "corner-clasp": (234, 185, 56),
        "hearth-halo": (47, 150, 235),
        "metal-sheen": (255, 234, 133),
        "arcane-swirl": (143, 224, 255),
        "iron-grain": (115, 110, 105),
    }
    for idx, (name, alpha) in enumerate(masks.items()):
        r, c = divmod(idx, cols)
        ox, oy = c * cell, r * cell
        dr.rectangle([ox + 8, oy + 8, ox + cell - 9, oy + cell - 9], outline=(124, 86, 30))
        rgb = tint_map.get(name, (240, 210, 150))
        h, w = alpha.shape
        scale = min((cell - 56) / w, (cell - 72) / h, 2.0)
        nw, nh = max(1, int(w * scale)), max(1, int(h * scale))
        rgba = np.dstack([
            np.full((h, w), rgb[0], dtype=np.uint8),
            np.full((h, w), rgb[1], dtype=np.uint8),
            np.full((h, w), rgb[2], dtype=np.uint8),
            (np.clip(alpha, 0, 1) * 255).astype(np.uint8),
        ])
        im = Image.fromarray(rgba, "RGBA").resize((nw, nh), Image.Resampling.LANCZOS)
        px = ox + (cell - nw) // 2
        py = oy + 36 + (cell - 56 - nh) // 2
        sheet.paste(im, (px, py), im)
        dr.text((ox + 16, oy + 14), f"{name} ({w//PX}x{h//PX} DIP)", fill=(250, 240, 215))
    sheet.save(out_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet", default="", help="Optional path for visual verification contact sheet")
    args = ap.parse_args()

    masks = {
        "wood-grain": gen_wood_grain(),
        "wood-grain-v": gen_wood_grain_v(),
        "parchment-grain": gen_parchment_grain(),
        "parchment-sheet": gen_parchment_sheet(),
        "parchment-vignette": gen_parchment_vignette(),
        "tome-corner": gen_tome_corner(),
        "stone-grain": gen_stone_grain(),
        "glow-frame": gen_glow_frame(),
        "card-shadow": gen_card_shadow(),
        "corner-clasp": gen_corner_clasp(),
        "hearth-halo": gen_hearth_halo(),
        "metal-sheen": gen_metal_sheen(),
        "arcane-swirl": gen_arcane_swirl(),
        "iron-grain": gen_iron_grain(),
    }
    print(f"Generated {len(masks)} white-mask sprites in {OUT}")
    if args.sheet:
        build_contact_sheet(masks, args.sheet)
        print(f"Wrote contact sheet: {args.sheet}")


if __name__ == "__main__":
    main()
