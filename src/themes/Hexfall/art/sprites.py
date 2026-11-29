#!/usr/bin/env python3
"""Hexfall effect sprites and procedural textures. Deterministic (fixed seed). White masks, effect in alpha.
    python3 src/themes/Hexfall/art/sprites.py
Writes src/Images/fx/*.png and the contact sheet to art/fx-sheet.png (or --sheet <path>).
XAML fills a Rectangle with a theme brush and uses a sprite as OpacityMask, so ThemeModifier recolors every one.

Sprites:
    glow            96x96 soft rounded-rect bloom behind plates, lamps and neon accents
    hexgrid         32x55 seamless pointy-top hexagon lattice with subtle vertex nodes
    dotmatrix       24x24 seamless Imperial Archives holographic dot-grid + faint crosshair
    bronze-rib      64x16 seamless weathered fluted bronze-brass metallic grain for cap bars
    astrolabe       768x768 Star Union orbital star-chart rings, dashed arcs, degree ticks & equalizer telemetry
    radar           512x512 Star Union targeting astrolabe for the empty game page
    blueprint-city  260x320 subtle geometric Star Union colony skyline & star-field watermark
    sheen           128x64 diagonal holographic light sweep for buttons and hover accents
"""
import argparse
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'src', 'Images', 'fx')
os.makedirs(OUT, exist_ok=True)


def save(name, alpha):
    a = np.clip(alpha, 0.0, 1.0)
    rgba = np.zeros(a.shape + (4,), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = np.round(a * 255).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, name + '.png'))
    return rgba


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def glow():
    n = 96
    y, x = np.mgrid[0:n, 0:n].astype(float)
    cx = cy = (n - 1) / 2.0
    hx = hy = n / 2.0 - 30.0
    qx = np.abs(x - cx) - hx
    qy = np.abs(y - cy) - hy
    d = np.hypot(np.maximum(qx, 0.0), np.maximum(qy, 0.0)) + np.minimum(np.maximum(qx, qy), 0.0)
    a = np.exp(-(np.maximum(d, 0.0) / 15.0) ** 2) * 0.92
    a *= smooth(n / 2.0, n / 2.0 - 6.0, np.maximum(np.abs(x - cx), np.abs(y - cy)))
    return save('glow', a)


def hexgrid():
    w, h = 32, 55
    ss = 6
    ys, xs = np.mgrid[0:h * ss, 0:w * ss].astype(float)
    u = (xs + 0.5) / ss * (np.sqrt(3.0) / w)
    v = (ys + 0.5) / ss * (3.0 / h)
    best = np.full(u.shape, 9.0)
    vert_best = np.full(u.shape, 9.0)
    angles = (0.0, np.pi / 3.0, 2.0 * np.pi / 3.0)
    verts = [(np.sin(k * np.pi / 3.0), np.cos(k * np.pi / 3.0)) for k in range(6)]
    for ox, oy in ((0.0, 0.0), (np.sqrt(3.0) / 2.0, 1.5)):
        for kx in (-1, 0, 1, 2):
            for ky in (-1, 0, 1):
                px, py = u - (ox + kx * np.sqrt(3.0)), v - (oy + ky * 3.0)
                m = np.max([np.abs(px * np.cos(t) + py * np.sin(t)) for t in angles], axis=0)
                inside = np.sqrt(3.0) / 2.0 - m
                best = np.where((inside >= 0.0) & (inside < best), inside, best)
                for vx, vy in verts:
                    vd = np.hypot(px - vx, py - vy)
                    vert_best = np.minimum(vert_best, vd)
    px_per_unit = w / np.sqrt(3.0)
    line = 1.0 - smooth(0.32, 0.92, best * px_per_unit)
    node = (1.0 - smooth(0.75, 1.65, vert_best * px_per_unit)) * 0.85
    combined = np.maximum(line * 0.72, node)
    combined = combined.reshape(h, ss, w, ss).mean(axis=(1, 3))
    return save('hexgrid', combined)


def dotmatrix():
    n = 24
    y, x = np.mgrid[0:n, 0:n].astype(float)
    a = np.zeros((n, n))
    # crisp corner intersection dot + faint sub-grid lines like Imperial Archives
    dx = np.minimum(x, n - x)
    dy = np.minimum(y, n - y)
    r = np.hypot(dx, dy)
    dot = 1.0 - smooth(0.55, 1.35, r)
    # faint offset micro-dot at tile center
    rc = np.hypot(x - n / 2.0, y - n / 2.0)
    mid = (1.0 - smooth(0.35, 1.05, rc)) * 0.42
    # ultra-subtle blueprint hairline
    grid = np.where((dx < 0.6) | (dy < 0.6), 0.16, 0.0)
    a = np.maximum(np.maximum(dot * 0.85, mid), grid)
    return save('dotmatrix', a)


def bronze_rib():
    w, h = 64, 16
    rng = np.random.default_rng(40519)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    # Fine vertical industrial fluting (every 4px) + horizontal brushed metal streak
    flute = 0.5 + 0.5 * np.cos(2.0 * np.pi * x / 4.0)
    flute = 0.25 + 0.55 * (flute ** 1.6)
    # Horizontal brushed metallic grain (periodic in x)
    row_noise = rng.uniform(0.0, 1.0, (h, 1))
    fine_grain = rng.uniform(-0.10, 0.10, (h, w))
    # Bevel highlight near top (y=1..3) and recessed groove near bottom (y=12..14)
    bevel = np.exp(-((y - 2.0) / 2.2) ** 2) * 0.45 + np.exp(-((y - 13.5) / 2.0) ** 2) * 0.25
    # Periodic rivet notches every 16px along mid-band
    rx = np.abs(((x + 8.0) % 16.0) - 8.0)
    ry = np.abs(y - (h - 1) / 2.0)
    groove = np.where((rx < 1.2) & (ry < 4.5), 0.28, 0.0)
    a = np.clip(flute * 0.55 + row_noise * 0.18 + bevel + groove + fine_grain, 0.08, 0.96)
    return save('bronze-rib', a)


def astrolabe():
    n = 768
    y, x = np.mgrid[0:n, 0:n].astype(float)
    cx = cy = (n - 1) / 2.0
    dx, dy = x - cx, y - cy
    r = np.hypot(dx, dy)
    ang = np.arctan2(dy, dx)
    a = np.zeros((n, n))

    # Concentric orbital tracks (Star Union galaxy & Options backdrop)
    rings = [
        (110.0, 0.50, 1.0),
        (178.0, 0.35, 0.9),
        (238.0, 0.65, 1.2),
        (246.0, 0.28, 0.8),
        (314.0, 0.72, 1.4),
        (324.0, 0.45, 1.0),
        (366.0, 0.58, 1.1),
    ]
    for rad, strength, width in rings:
        a = np.maximum(a, (1.0 - smooth(width * 0.35, width * 1.15, np.abs(r - rad))) * strength)

    # Thick segmented orbital arcs on outer track (like screenshot 4 galaxy rings)
    arc_band = (r >= 315.0) & (r <= 323.0)
    arc_mask = (
        ((ang > -2.65) & (ang < -1.85)) |
        ((ang > -0.55) & (ang < 0.35)) |
        ((ang > 1.10) & (ang < 1.95)) |
        ((ang > 2.35) & (ang < 2.95))
    )
    a = np.maximum(a, np.where(arc_band & arc_mask, 0.48, 0.0))

    # Dashed telemetry track at r=278
    dash_ring = 1.0 - smooth(0.4, 1.1, np.abs(r - 278.0))
    dash_pat = (np.sin(ang * 36.0) > 0.15).astype(float)
    a = np.maximum(a, dash_ring * dash_pat * 0.48)

    # 5-degree fine ticks and 30-degree major ticks on outer scale (r=346..366)
    step5 = np.pi / 36.0
    t5 = np.abs(((ang + step5 / 2.0) % step5) - step5 / 2.0) * r
    step30 = np.pi / 6.0
    t30 = np.abs(((ang + step30 / 2.0) % step30) - step30 / 2.0) * r
    a = np.maximum(a, np.where((r > 356.0) & (r < 366.0) & (t5 < 0.75), 0.55, 0.0))
    a = np.maximum(a, np.where((r > 344.0) & (r < 366.0) & (t30 < 1.15), 0.82, 0.0))

    # Subtle diagonal orbital crosshairs with center clearing
    for theta in (0.0, np.pi / 2.0, np.pi / 4.0, 3.0 * np.pi / 4.0):
        perp = np.abs(dx * np.sin(theta) - dy * np.cos(theta))
        strength = 0.36 if theta in (0.0, np.pi / 2.0) else 0.18
        a = np.maximum(a, np.where((perp < 0.75) & (r > 72.0) & (r < 366.0), strength, 0.0))

    # Orbital satellite nodes on rings
    nodes = [
        (238.0, -0.78, 5.5),
        (314.0, 2.35, 6.5),
        (178.0, 0.62, 4.5),
        (366.0, -2.12, 5.0),
    ]
    for nrad, nang, nr in nodes:
        nx, ny = cx + nrad * np.cos(nang), cy + nrad * np.sin(nang)
        nd = np.hypot(x - nx, y - ny)
        ring_node = 1.0 - smooth(0.4, 1.3, np.abs(nd - nr))
        core_node = 1.0 - smooth(1.2, 2.3, nd)
        a = np.maximum(a, np.maximum(ring_node * 0.85, core_node * 0.75))

    # Left-side vertical telemetry equalizer bars (directly inspired by screenshot 4 galaxy screen!)
    bar_heights = [14, 24, 34, 18, 42, 28, 16, 36, 22, 12]
    bx0 = cx - 352.0
    by_base = cy + 28.0
    for idx, bh in enumerate(bar_heights):
        bx = bx0 + idx * 5.0
        bar = (x >= bx) & (x <= bx + 2.5) & (y >= by_base - bh) & (y <= by_base)
        a = np.maximum(a, np.where(bar, 0.58, 0.0))

    # Right-side horizontal micro telemetry ticks (matching screenshot 4 right coordinate block)
    for row in range(6):
        ty = cy - 20.0 + row * 7.0
        tw = 36.0 if row % 2 == 0 else 22.0
        tick = (x >= cx + 318.0) & (x <= cx + 318.0 + tw) & (np.abs(y - ty) < 0.9)
        a = np.maximum(a, np.where(tick, 0.48, 0.0))

    # Outer soft circular mask
    a *= (1.0 - smooth(370.0, 382.0, r))
    return save('astrolabe', a)


def radar():
    n = 512
    y, x = np.mgrid[0:n, 0:n].astype(float)
    cx = cy = (n - 1) / 2.0
    dx, dy = x - cx, y - cy
    r = np.hypot(dx, dy)
    ang = np.arctan2(dy, dx)
    a = np.zeros((n, n))
    for rad, strength in ((88, 0.58), (156, 0.42), (214, 0.35), (248, 0.76)):
        a = np.maximum(a, (1.0 - smooth(0.4, 1.3, np.abs(r - rad))) * strength)
    step = np.pi / 18.0
    t = np.abs(((ang + step / 2.0) % step) - step / 2.0) * r
    long_tick = np.abs(((ang + step * 1.5) % (step * 3.0)) - step * 1.5) * r
    a = np.maximum(a, np.where((r > 238) & (r < 248) & (t < 0.8), 0.70, 0.0))
    a = np.maximum(a, np.where((r > 228) & (r < 248) & (long_tick < 1.1), 0.86, 0.0))
    # Segmented accent arc
    arc_mask = ((ang > -1.2) & (ang < -0.3)) | ((ang > 1.9) & (ang < 2.8))
    a = np.maximum(a, np.where((r > 209) & (r < 217) & arc_mask, 0.55, 0.0))
    cross = ((np.abs(dx) < 0.75) | (np.abs(dy) < 0.75)) & (r > 32) & (r < 248)
    a = np.maximum(a, np.where(cross, 0.45, 0.0))
    a = np.where(r > 252, 0.0, a)
    return save('radar', a)


def blueprint_city():
    """Subtle Star Union colony skyline + orbital stars inspired by //Imperial Archives right pane."""
    w, h = 260, 320
    y, x = np.mgrid[0:h, 0:w].astype(float)
    a = np.zeros((h, w))

    # Faint enclosing orbital ring centered at (130, 165)
    cx, cy = 130.0, 165.0
    r = np.hypot(x - cx, y - cy)
    a = np.maximum(a, (1.0 - smooth(0.4, 1.3, np.abs(r - 112.0))) * 0.38)
    a = np.maximum(a, (1.0 - smooth(0.4, 1.2, np.abs(r - 96.0))) * 0.22)

    # Geometric stepped colony skyline bars rising from horizon y=218
    horizon = 218.0
    towers = [
        (46, 56, 188),
        (60, 74, 164),
        (78, 92, 178),
        (96, 114, 132),
        (118, 142, 108),  # central Star Union spire
        (127, 133, 84),   # antenna tip
        (146, 164, 146),
        (168, 184, 170),
        (188, 200, 184),
        (204, 214, 198),
    ]
    for x0, x1, ytop in towers:
        in_tower = (x >= x0) & (x <= x1) & (y >= ytop) & (y <= horizon)
        # vertical fade slightly brighter at top edge
        fade = np.clip(0.55 + 0.35 * (1.0 - (y - ytop) / max(1.0, horizon - ytop)), 0.0, 1.0)
        a = np.maximum(a, np.where(in_tower, fade * 0.72, 0.0))

    # Stepped reflection/scanline bands beneath the horizon (just like screenshot 6!)
    for idx, (half_w, thick, strength) in enumerate([
        (96, 3.0, 0.65),
        (82, 2.5, 0.52),
        (66, 2.5, 0.42),
        (50, 2.0, 0.34),
        (36, 2.0, 0.26),
        (22, 1.5, 0.20),
    ]):
        ry = horizon + 6.0 + idx * 8.0
        band = (np.abs(x - cx) <= half_w) & (np.abs(y - ry) <= thick * 0.5)
        a = np.maximum(a, np.where(band, strength, 0.0))

    # Four-point geometric star glints above skyline
    stars = [(72, 102, 7.0), (178, 92, 9.0), (206, 142, 6.0), (54, 148, 5.5), (156, 68, 5.0)]
    for sx, sy, sr in stars:
        adx = np.abs(x - sx)
        ady = np.abs(y - sy)
        star_d = (adx ** 0.55 + ady ** 0.55) ** (1.0 / 0.55)
        a = np.maximum(a, (1.0 - smooth(sr * 0.25, sr, star_d)) * 0.85)

    # Outer edge feather so there is never a hard rectangle border
    edge_x = smooth(0.0, 24.0, np.minimum(x, w - 1.0 - x))
    edge_y = smooth(0.0, 24.0, np.minimum(y, h - 1.0 - y))
    a *= edge_x * edge_y
    return save('blueprint-city', a)


def sheen():
    w, h = 128, 64
    y, x = np.mgrid[0:h, 0:w].astype(float)
    # 28-degree angled diagonal beam centered across tile
    u = (x - w * 0.5) + (y - h * 0.5) * 0.55
    core = np.exp(-((u) / 14.0) ** 2) * 0.90
    sharp = np.exp(-((u + 8.0) / 3.5) ** 2) * 0.65
    a = np.clip(core + sharp, 0.0, 1.0)
    a *= smooth(0.0, 12.0, np.minimum(x, w - 1.0 - x))
    return save('sheen', a)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--sheet', default=os.path.join(HERE, 'fx-sheet.png'))
    args = parser.parse_args()

    sprites = [
        ('glow', glow(), (72, 210, 246)),
        ('hexgrid', hexgrid(), (72, 210, 246)),
        ('dotmatrix', dotmatrix(), (72, 210, 246)),
        ('bronze-rib', bronze_rib(), (178, 144, 73)),
        ('sheen', sheen(), (207, 244, 253)),
        ('blueprint-city', blueprint_city(), (72, 210, 246)),
        ('radar', radar(), (72, 210, 246)),
        ('astrolabe', astrolabe(), (72, 210, 246)),
    ]

    # Contact sheet on void navy for visual inspection
    sheet = Image.new('RGBA', (1680, 920), (6, 19, 30, 255))
    x0, y0 = 20, 20
    row_h = 0
    for name, img, rgb in sprites:
        im = Image.fromarray(img, 'RGBA')
        if name == 'hexgrid':
            big = Image.new('RGBA', (im.width * 6, im.height * 3))
            for i in range(6):
                for j in range(3):
                    big.paste(im, (i * im.width, j * im.height))
            im = big
        elif name == 'dotmatrix':
            big = Image.new('RGBA', (im.width * 8, im.height * 7))
            for i in range(8):
                for j in range(7):
                    big.paste(im, (i * im.width, j * im.height))
            im = big
        elif name == 'bronze-rib':
            big = Image.new('RGBA', (im.width * 4, im.height * 4))
            for i in range(4):
                for j in range(4):
                    big.paste(im, (i * im.width, j * im.height))
            im = big
        elif name in ('radar', 'astrolabe'):
            im = im.resize((380, 380), Image.Resampling.LANCZOS)

        tinted = Image.new('RGBA', im.size, rgb + (255,))
        tinted.putalpha(im.getchannel('A'))
        if x0 + tinted.width + 20 > sheet.width:
            x0 = 20
            y0 += row_h + 24
            row_h = 0
        sheet.alpha_composite(tinted, (x0, y0))
        x0 += tinted.width + 24
        row_h = max(row_h, tinted.height)

    os.makedirs(os.path.dirname(os.path.abspath(args.sheet)), exist_ok=True)
    sheet.convert('RGB').save(args.sheet)
    print(f'wrote {len(sprites)} sprites to {OUT} and sheet to {args.sheet}')


if __name__ == '__main__':
    main()
