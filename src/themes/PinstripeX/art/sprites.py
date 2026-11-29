#!/usr/bin/env python3
"""Generate deterministic pure-white RGBA alpha masks for Pinstripe X (Mac OS X Aqua).

Outputs white (255, 255, 255, alpha) PNG masks under src/Images/fx/ so WPF OpacityMask
and HTML -webkit-mask tint them dynamically from theme brushes / CSS tokens.
Fixed seed: 20010324 (Mac OS X 10.0 Cheetah release date).
"""
import argparse
import math
import os
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.normpath(os.path.join(HERE, "..", "src", "Images", "fx"))
os.makedirs(OUT_DIR, exist_ok=True)


def save_mask(alpha: np.ndarray, name: str) -> str:
    h, w = alpha.shape
    a = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)
    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[..., 0] = 255
    rgba[..., 1] = 255
    rgba[..., 2] = 255
    rgba[..., 3] = a
    path = os.path.join(OUT_DIR, name)
    Image.fromarray(rgba, mode="RGBA").save(path, optimize=True)
    return path


def make_pinstripe_h() -> str:
    """64x64 tileable classic 4px horizontal Mac OS X Aqua pinstripes.
    Row 0: 0.00 (pure white crest)
    Row 1: 0.36 (soft upper shoulder)
    Row 2: 0.92 (crisp pinstripe valley)
    Row 3: 0.36 (soft lower shoulder)
    """
    w, h = 64, 64
    pattern = np.array([0.00, 0.34, 0.94, 0.34], dtype=np.float32)
    alpha = np.tile(pattern[:, None], (h // 4, w))
    return save_mask(alpha, "pinstripe-h.png")


def make_aqua_swirl_rail() -> str:
    """44x720 smooth flowing S-curve Aqua Blue desktop silk ribbons for the left Dock rail."""
    w, h = 44, 720
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    # Two overlapping silk wave ridges flowing vertically down the 44px rail
    c1 = 0.52 + 0.38 * np.sin(y * math.pi * 2.1 - 0.5)
    c2 = 0.38 + 0.42 * np.cos(y * math.pi * 1.45 + 0.7)
    r1 = np.exp(-((x - c1) / 0.34) ** 2) * 0.72
    r2 = np.exp(-((x - c2) / 0.24) ** 2) * 0.50
    # Subtle soft diagonal caustic sheen
    sheen = np.exp(-((x - (0.85 - 0.55 * y)) / 0.28) ** 2) * 0.35
    # Gentle edge highlight on left inner bevel
    edge = np.exp(-(x / 0.14) ** 2) * 0.28

    alpha = np.clip(r1 + r2 * (1.0 - 0.3 * r1) + sheen + edge, 0.0, 0.92)
    return save_mask(alpha, "aqua-swirl-rail.png")


def make_aqua_swirl_bg() -> str:
    """640x360 wide flowing Mac OS X Aqua Blue Swirl desktop wave mask (Settings & empty page)."""
    w, h = 640, 360
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    # Sweeping curved silk waves echoing the classic Cheetah/Puma blue swirl wallpaper
    wave1_y = 0.36 + 0.20 * np.sin(x * math.pi * 1.35 - 0.35) + 0.06 * np.cos(x * math.pi * 2.6)
    band1 = np.exp(-((y - wave1_y) / 0.15) ** 2) * 0.78

    wave2_y = 0.64 - 0.18 * np.sin(x * math.pi * 1.15 + 0.65)
    band2 = np.exp(-((y - wave2_y) / 0.19) ** 2) * 0.62

    # Bright narrow caustic crest riding wave1
    crest1 = np.exp(-((y - (wave1_y - 0.035)) / 0.038) ** 2) * 0.55
    # Secondary lower ribbon crest
    crest2 = np.exp(-((y - (wave2_y + 0.045)) / 0.052) ** 2) * 0.40
    # Soft radial light pool at upper-left
    glow = np.exp(-(((x - 0.22) / 0.42) ** 2 + ((y - 0.28) / 0.38) ** 2)) * 0.32

    alpha = np.clip(band1 + band2 * 0.72 + crest1 + crest2 + glow, 0.0, 0.94)
    return save_mask(alpha, "aqua-swirl-bg.png")


def make_gel_sheen() -> str:
    """256x96 iconic Aqua 4-layer gel pill specular bubble (top) + curved lower bounce caustic."""
    w, h = 256, 96
    y = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    x = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :]

    # Pill-contoured stadium distance for the upper white glass bubble (y in 0.05..0.47)
    cap_cy = 0.255
    cap_ry = 0.205
    # Inset horizontal flat segment from x=0.14 to x=0.86, curved elliptical ends outside
    dx_flat = np.maximum(0.0, np.abs(x - 0.5) - 0.36) / 0.115
    dy_cap = (y - cap_cy) / cap_ry
    pill_d = np.sqrt(dx_flat ** 2 + dy_cap ** 2)
    bubble_mask = np.clip((1.0 - pill_d) / 0.14, 0.0, 1.0)
    # Stronger glossy white reflection near the top edge, smoothly fading toward the midline horizon
    top_grad = 0.96 - 0.52 * np.clip((y - 0.06) / 0.39, 0.0, 1.0)
    upper_dome = bubble_mask * top_grad

    # Curved lower internal bounce caustic (y in 0.64..0.95), softly embracing the lower pill arc
    dx_bot = np.maximum(0.0, np.abs(x - 0.5) - 0.35) / 0.135
    dy_bot = (y - 0.855) / 0.125
    bot_d = np.sqrt(dx_bot ** 2 + dy_bot ** 2)
    lower_caustic = np.clip((1.0 - bot_d) / 0.45, 0.0, 1.0) ** 1.35 * 0.68

    alpha = np.clip(upper_dome + lower_caustic, 0.0, 0.96)
    return save_mask(alpha, "gel-sheen.png")


def make_candy_stripes() -> str:
    """64x32 seamlessly tileable 45-degree diagonal Mac OS X Aqua barber-pole candy stripes."""
    w, h = 64, 32
    y = np.arange(h, dtype=np.float32)[:, None]
    x = np.arange(w, dtype=np.float32)[None, :]
    # 16px diagonal period (4 stripes across 64px width, tiles cleanly on both X and Y)
    phase = ((x + y) % 16.0) / 16.0
    # Smooth anti-aliased glossy candy diagonal wave
    stripe = 0.5 + 0.5 * np.cos(phase * 2.0 * math.pi)
    # Sharpen slightly into crisp soft-edged diagonal bands
    alpha = np.clip((stripe ** 1.35) * 0.78, 0.0, 0.80)
    return save_mask(alpha, "candy-stripes.png")


def build_contact_sheet(paths: list[str], out_sheet: str) -> None:
    """Render a dark-sapphire / mid-grey contact sheet in scratch so every mask can be inspected."""
    cell_w, cell_h, pad = 280, 140, 18
    cols = 2
    rows = (len(paths) + 1) // 2
    sheet = Image.new("RGB", (cols * cell_w + (cols + 1) * pad, rows * cell_h + (rows + 1) * pad), (28, 56, 108))
    draw = ImageDraw.Draw(sheet)

    for idx, p in enumerate(paths):
        r, c = divmod(idx, cols)
        x0 = pad + c * (cell_w + pad)
        y0 = pad + r * (cell_h + pad)
        im = Image.open(p).convert("RGBA")
        # Show tiled for tileables, fitted for others
        name = os.path.basename(p)
        preview = Image.new("RGBA", (cell_w, cell_h - 24), (34, 97, 201, 255))
        if name in ("pinstripe-h.png", "candy-stripes.png"):
            for ty in range(0, preview.height, im.height):
                for tx in range(0, preview.width, im.width):
                    preview.alpha_composite(im, (tx, ty))
        else:
            fit = im.resize((preview.width, preview.height), Image.Resampling.LANCZOS)
            preview.alpha_composite(fit, (0, 0))
        sheet.paste(preview.convert("RGB"), (x0, y0))
        draw.rectangle([x0, y0, x0 + cell_w - 1, y0 + cell_h - 25], outline=(164, 228, 255))
        draw.text((x0 + 4, y0 + cell_h - 20), f"{name} ({im.size[0]}x{im.size[1]})", fill=(235, 244, 255))

    os.makedirs(os.path.dirname(out_sheet), exist_ok=True)
    sheet.save(out_sheet)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheet", default="", help="Optional path for contact sheet PNG (place in scratch).")
    args = parser.parse_args()

    paths = [
        make_pinstripe_h(),
        make_aqua_swirl_rail(),
        make_aqua_swirl_bg(),
        make_gel_sheen(),
        make_candy_stripes(),
    ]
    for p in paths:
        print("Wrote", os.path.relpath(p, os.path.join(HERE, "..")))
    if args.sheet:
        build_contact_sheet(paths, args.sheet)
        print("Sheet", args.sheet)


if __name__ == "__main__":
    main()
