"""Tarnish effect sprites: deterministic white-mask RGBA PNGs colored in XAML via OpacityMask.

Assets written to src/themes/Tarnish/src/Images/fx/:
- glow-frame.png   (128x128, 9-slice 44/40/44): outer bloom of grace around Play and lit plates.
- card-halo.png    (160x160, 9-slice 56/48/56): smoky inner-and-outer mist halo for Grid View covers
                   (inspired by the luminous portrait frame in character selection).
- mist-floor.png   (640x320): layered warm fog rising from the bottom with a subtle reflective water
                   pool and gentle horizontal ripple bands centered along the lower horizon.
- dust-banner.png  (512x64): textured gold-dust gradient strip fading from left to right with organic
                   scattered dust motes for window headers, top bar accent, and popup crowns.
- tarnish-crest.png (360x360): original Tarnish astrolabe / guiding-grace watermark sigil (concentric
                   broken rings, gothic arch filaments, cardinal four-point grace rays) for ultra-low-
                   opacity atmospheric depth behind Settings, Library, and Status panes.

Usage: python -I src/themes/Tarnish/art/sprites.py [--sheet <path>]
"""
import argparse
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "src", "Images", "fx")


def _value_noise_2d(h, w, grid_h, grid_w, rng):
    """Smooth bilinear-interpolated value noise in [0, 1]."""
    grid = rng.random((grid_h + 1, grid_w + 1), dtype=np.float32)
    ys = np.linspace(0, grid_h, h, endpoint=False, dtype=np.float32)
    xs = np.linspace(0, grid_w, w, endpoint=False, dtype=np.float32)
    y0 = np.floor(ys).astype(np.int32)
    x0 = np.floor(xs).astype(np.int32)
    fy = ys - y0
    fx = xs - x0
    # Smoothstep
    fy = fy * fy * (3.0 - 2.0 * fy)
    fx = fx * fx * (3.0 - 2.0 * fx)
    y1 = y0 + 1
    x1 = x0 + 1
    g00 = grid[y0[:, None], x0[None, :]]
    g10 = grid[y0[:, None], x1[None, :]]
    g01 = grid[y1[:, None], x0[None, :]]
    g11 = grid[y1[:, None], x1[None, :]]
    top = g00 * (1.0 - fx[None, :]) + g10 * fx[None, :]
    bot = g01 * (1.0 - fx[None, :]) + g11 * fx[None, :]
    return top * (1.0 - fy[:, None]) + bot * fy[:, None]


def _fbm(h, w, octaves, rng):
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    for gh, gw in octaves:
        acc += amp * _value_noise_2d(h, w, gh, gw, rng)
        norm += amp
        amp *= 0.52
    return acc / norm


def _to_white_mask(alpha_float):
    a = np.clip(np.round(alpha_float * 255.0), 0, 255).astype(np.uint8)
    h, w = a.shape
    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[..., 0] = 255
    rgba[..., 1] = 255
    rgba[..., 2] = 255
    rgba[..., 3] = a
    return Image.fromarray(rgba, mode="RGBA")


def glow_frame(size=128, inset=28, sigma=11.0, peak=0.52, inner=3.2):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) + 0.5
    lo, hi = float(inset), float(size - inset)
    dx = np.maximum(np.maximum(lo - xx, 0.0), xx - hi)
    dy = np.maximum(np.maximum(lo - yy, 0.0), yy - hi)
    outside = (dx > 0) | (dy > 0)
    d_out = np.hypot(dx, dy)
    d_in = np.minimum(np.minimum(xx - lo, hi - xx), np.minimum(yy - lo, hi - yy))
    a_out = peak * np.exp(-(d_out * d_out) / (2.0 * sigma * sigma))
    a_in = peak * np.exp(-(d_in * d_in) / (2.0 * inner * inner))
    a = np.where(outside, a_out, a_in)
    return _to_white_mask(a)


def card_halo(size=160, inset=30, outer_sigma=13.5, inner_sigma=14.0, peak=0.72):
    """Smoky inner-and-outer mist halo for Grid View selected/hovered cards."""
    rng = np.random.default_rng(4207)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) + 0.5
    lo, hi = float(inset), float(size - inset)
    dx = np.maximum(np.maximum(lo - xx, 0.0), xx - hi)
    dy = np.maximum(np.maximum(lo - yy, 0.0), yy - hi)
    outside = (dx > 0) | (dy > 0)
    d_out = np.hypot(dx, dy)
    d_in = np.maximum(0.0, np.minimum(np.minimum(xx - lo, hi - xx), np.minimum(yy - lo, hi - yy)))

    a_out = peak * np.exp(-(d_out * d_out) / (2.0 * outer_sigma * outer_sigma))
    # Soft smoky inward bleed along the card's border so the frame glows into the portrait edge
    a_in = (peak * 0.72) * np.exp(-(d_in * d_in) / (2.0 * inner_sigma * inner_sigma))
    base = np.where(outside, a_out, a_in)

    # Subtle organic fog modulation so it feels misty, not mechanical
    fog = _fbm(size, size, [(4, 4), (9, 9), (18, 18)], rng)
    mod = 0.84 + 0.30 * fog
    return _to_white_mask(np.clip(base * mod, 0.0, 1.0))


def mist_floor(w=640, h=320):
    """Layered atmospheric fog rising from the bottom with a calm reflective water-sheen pool."""
    rng = np.random.default_rng(9137)
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(-1.0, 1.0, w, dtype=np.float32)[None, :]

    # 1. Broad rising fog bank from bottom (y=1) fading smoothly toward top (y=0)
    fog_rise = np.power(np.clip((y - 0.08) / 0.92, 0.0, 1.0), 1.85)
    clouds = _fbm(h, w, [(3, 5), (6, 11), (13, 24), (26, 48)], rng)
    # Soft side vignette so fog gathers softly across the floor
    side_soft = 0.68 + 0.32 * np.exp(-(x * x) / 0.85)
    fog_layer = fog_rise * (0.48 + 0.52 * clouds) * side_soft * 0.62

    # 2. Calm reflective water-sheen pool centered along the lower horizon (y ~ 0.68..1.0)
    water_band = np.exp(-np.power((y - 0.88) / 0.16, 2.0))
    # Central luminous water reflection column (like mist/moonlight reflected on dark still water)
    center_pool = np.exp(-np.power(x / 0.36, 2.0)) * np.exp(-np.power((y - 0.86) / 0.15, 2.0))
    # Secondary wide horizon sheen
    horizon_sheen = np.exp(-np.power((y - 0.78) / 0.09, 2.0)) * np.exp(-np.power(x / 0.78, 2.0))

    # Stretched horizontal water-ripple noise (high vertical frequency, low horizontal frequency)
    ripples = _fbm(h, w, [(22, 4), (48, 9), (86, 18)], rng)
    # Subtle sine ripple shimmer near the bottom edge
    wave = 0.5 + 0.5 * np.sin((y * 46.0 + ripples * 3.2) * math.pi)
    ripple_mod = 0.58 + 0.42 * (0.65 * ripples + 0.35 * wave)

    water_layer = (center_pool * 0.72 + horizon_sheen * 0.28 + water_band * 0.22) * ripple_mod

    # Combine smoothly and guarantee clean 0 alpha at very top edge (no hard seam!)
    top_feather = np.clip(y / 0.16, 0.0, 1.0)
    top_feather = top_feather * top_feather * (3.0 - 2.0 * top_feather)
    alpha = np.clip((fog_layer + water_layer * 0.82) * top_feather, 0.0, 0.94)
    return _to_white_mask(alpha)


def dust_banner(w=512, h=64):
    """Subtle gold-dust header strip fading left-to-right with fine scattered motes."""
    rng = np.random.default_rng(7711)
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    # Compact left-to-right fade so the dust stays modest and never overwhelms wide headers
    horiz = np.power(np.clip(1.0 - x / 0.68, 0.0, 1.0), 2.1)
    # Soft vertical taper at top and bottom edges
    vert = 1.0 - 0.35 * np.power(np.abs(y - 0.5) * 2.0, 2.0)

    # Fine muted grain
    grain = _fbm(h, w, [(4, 16), (10, 40), (22, 96)], rng)
    base = horiz * vert * (0.26 + 0.34 * grain) * 0.55

    # Finer, sparser dust motes trailing softly rightwards
    motes = np.zeros((h, w), dtype=np.float32)
    count = 165
    mx = np.power(rng.random(count), 1.8) * (w * 0.70)
    my = rng.uniform(5, h - 5, count)
    mr = rng.uniform(0.5, 1.25, count)
    mb = rng.uniform(0.25, 0.72, count) * np.clip(1.0 - mx / (w * 0.74), 0.05, 1.0)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for px, py, pr, pb in zip(mx, my, mr, mb):
        x0, x1 = max(0, int(px - pr * 3)), min(w, int(px + pr * 3) + 1)
        y0, y1 = max(0, int(py - pr * 3)), min(h, int(py + pr * 3) + 1)
        d2 = (xx[y0:y1, x0:x1] - px) ** 2 + (yy[y0:y1, x0:x1] - py) ** 2
        motes[y0:y1, x0:x1] += pb * np.exp(-d2 / (2.0 * pr * pr))

    alpha = np.clip(base + motes * 0.65, 0.0, 0.85)
    return _to_white_mask(alpha)


def tarnish_crest(size=360):
    """Original Tarnish Astrolabe / Guiding Grace watermark sigil for subtle background depth."""
    # Draw crisp antialiased geometry at 2x then downsample
    scale = 2
    s = size * scale
    cx, cy = s / 2.0, s / 2.0
    layer = Image.new("L", (s, s), 0)
    draw = ImageDraw.Draw(layer)

    def circle(r, width, val):
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=val, width=width)

    # Outer & inner concentric tarnished astrolabe rings
    circle(s * 0.41, 3, 180)
    circle(s * 0.39, 2, 110)
    circle(s * 0.28, 3, 165)
    circle(s * 0.17, 2, 130)

    # Three intersecting orbital arcs (original geometric balance, not any game rune)
    for deg in (90, 210, 330):
        rad = math.radians(deg)
        ox = cx + math.cos(rad) * (s * 0.115)
        oy = cy + math.sin(rad) * (s * 0.115)
        r = s * 0.21
        draw.ellipse([ox - r, oy - r, ox + r, oy + r], outline=150, width=2)

    # Vertical & horizontal guiding-grace axis spears
    draw.line([cx, s * 0.05, cx, s * 0.95], fill=215, width=3)
    draw.line([s * 0.12, cy, s * 0.88, cy], fill=160, width=2)

    # Cardinal four-point grace star at center
    star_r_outer = s * 0.13
    star_r_inner = s * 0.028
    pts = []
    for i in range(8):
        ang = math.radians(i * 45)
        rr = star_r_outer if i % 2 == 0 else star_r_inner
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    draw.polygon(pts, fill=220)

    # Small cardinal diamonds on the outer ring
    for deg in (0, 90, 180, 270):
        rad = math.radians(deg)
        dx = cx + math.cos(rad) * (s * 0.41)
        dy = cy + math.sin(rad) * (s * 0.41)
        dr = s * 0.018
        draw.polygon([(dx, dy - dr), (dx + dr, dy), (dx, dy + dr), (dx - dr, dy)], fill=200)

    # Subtle gothic arch crescent at top and bottom
    r_arch = s * 0.32
    draw.arc([cx - r_arch, cy - r_arch - s * 0.16, cx + r_arch, cy + r_arch - s * 0.16], 35, 145, fill=140, width=2)
    draw.arc([cx - r_arch, cy - r_arch + s * 0.16, cx + r_arch, cy + r_arch + s * 0.16], 215, 325, fill=140, width=2)

    # Soft glow + crisp core composite
    glow = layer.filter(ImageFilter.GaussianBlur(radius=6))
    arr = np.asarray(layer, dtype=np.float32) / 255.0
    g_arr = np.asarray(glow, dtype=np.float32) / 255.0
    combined = np.clip(arr * 0.75 + g_arr * 0.55, 0.0, 1.0)

    # Soft radial vignette & subtle weathering so edges dissolve into fog
    rng = np.random.default_rng(5519)
    weather = _fbm(s, s, [(5, 5), (12, 12), (24, 24)], rng)
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    dist = np.hypot((xx - cx) / (s * 0.5), (yy - cy) / (s * 0.5))
    falloff = np.clip(1.0 - np.power(dist / 0.96, 2.6), 0.0, 1.0)
    final_2x = Image.fromarray(
        np.clip(np.round(combined * (0.55 + 0.45 * weather) * falloff * 255.0), 0, 255).astype(np.uint8),
        mode="L",
    )
    final_1x = final_2x.resize((size, size), Image.Resampling.LANCZOS)
    return _to_white_mask(np.asarray(final_1x, dtype=np.float32) / 255.0)


def build_contact_sheet(sprites, sheet_path):
    """Render all sprites tinted with Tarnish tokens over #11100c for visual inspection."""
    bg = (17, 16, 12)
    tints = {
        "glow-frame.png": (244, 203, 76),
        "card-halo.png": (206, 195, 145),
        "mist-floor.png": (110, 108, 92),
        "dust-banner.png": (223, 199, 152),
        "tarnish-crest.png": (206, 195, 145),
    }
    sheet = Image.new("RGB", (980, 620), bg)
    draw = ImageDraw.Draw(sheet)
    positions = {
        "mist-floor.png": (20, 20, 640, 320),
        "tarnish-crest.png": (680, 20, 280, 280),
        "dust-banner.png": (20, 370, 512, 64),
        "glow-frame.png": (560, 360, 128, 128),
        "card-halo.png": (720, 350, 160, 160),
    }
    for name, img in sprites.items():
        x, y, tw, th = positions[name]
        resized = img.resize((tw, th), Image.Resampling.LANCZOS) if img.size != (tw, th) else img
        r, g, b = tints[name]
        tinted = Image.new("RGBA", (tw, th), (r, g, b, 255))
        tinted.putalpha(resized.getchannel("A"))
        tile = Image.new("RGBA", (tw, th), (*bg, 255))
        tile.alpha_composite(tinted)
        sheet.paste(tile.convert("RGB"), (x, y))
        draw.rectangle([x - 1, y - 1, x + tw, y + th], outline=(70, 68, 56))
        draw.text((x + 4, y + th + 4), name, fill=(206, 195, 145))
    os.makedirs(os.path.dirname(sheet_path), exist_ok=True)
    sheet.save(sheet_path, optimize=True)
    print("wrote contact sheet", sheet_path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheet", help="Optional path to write an inspection contact sheet PNG")
    args = parser.parse_args()

    os.makedirs(OUT, exist_ok=True)
    sprites = {
        "glow-frame.png": glow_frame(),
        "card-halo.png": card_halo(),
        "mist-floor.png": mist_floor(),
        "dust-banner.png": dust_banner(),
        "tarnish-crest.png": tarnish_crest(),
    }
    for name, img in sprites.items():
        path = os.path.join(OUT, name)
        img.save(path, optimize=True)
        print("wrote", path)
    if args.sheet:
        build_contact_sheet(sprites, args.sheet)


if __name__ == "__main__":
    main()
