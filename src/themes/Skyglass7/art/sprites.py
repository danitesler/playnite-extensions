"""Generate deterministic pure-white RGBA alpha-mask glass & aurora FX sprites for Skyglass 7.

Outputs pure white (255, 255, 255) RGBA PNG masks under src/Images/fx/ so both WPF
OpacityMask (tinted via theme brushes) and HTML previews (-webkit-mask) render the
exact same Windows Vista / Windows 7 Aero Glass reflection craft.

Usage:
    python art/sprites.py [--sheet <path-in-scratch>]
"""
from __future__ import annotations

import argparse
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "src" / "Images" / "fx"


def save_white_mask(alpha: np.ndarray, path: Path) -> None:
    """Save a 2D float [0..1] alpha array as a pure-white (255,255,255,A) RGBA PNG."""
    h, w = alpha.shape
    a = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., 0] = 255
    rgba[..., 1] = 255
    rgba[..., 2] = 255
    rgba[..., 3] = a
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, mode="RGBA").save(path, optimize=True)


def make_glass_streaks_h(w: int = 960, h: int = 120) -> np.ndarray:
    """Windows 7 DWM 54-degree diagonal frosted glass reflection stripes."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # 54 deg diagonal coordinate normalized across width
    u = (xx + yy * 0.7265) / float(w)

    # Multi-band authentic DWM glass reflection pattern (wide soft panes + crisp narrow streaks)
    bands = [
        (0.06, 0.032, 0.42),
        (0.115, 0.012, 0.65),
        (0.23, 0.048, 0.34),
        (0.285, 0.009, 0.72),
        (0.39, 0.022, 0.45),
        (0.51, 0.065, 0.38),
        (0.575, 0.011, 0.76),
        (0.605, 0.006, 0.55),
        (0.73, 0.042, 0.35),
        (0.84, 0.015, 0.62),
        (0.93, 0.036, 0.30),
    ]
    alpha = np.zeros((h, w), dtype=np.float32)
    for center, width, strength in bands:
        # Sharp-ish glass reflection edge using super-Gaussian
        d = np.abs(u - center) / width
        alpha += strength * np.exp(-(d ** 3.2))

    # Add upper-half Aero glass meniscus gleam (brighter in upper 48%, crisp horizon drop)
    yn = yy / float(h)
    top_meniscus = np.where(yn < 0.48, 0.34 * (1.0 - yn / 0.48) + 0.14, 0.04 * (1.0 - yn))
    # Subtle lower reflection bounce
    bot_bounce = 0.10 * np.exp(-((yn - 0.92) / 0.10) ** 2)

    total = np.clip(alpha * 0.62 + top_meniscus + bot_bounce, 0.0, 0.88)
    # Keep right caption zone clean without harsh clipping
    return total


def make_aurora_rail(w: int = 88, h: int = 720) -> np.ndarray:
    """Windows Vista / 7 vertical Aurora light curtains + diagonal glass glints for the 44px rail."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xn = xx / float(w)
    yn = yy / float(h)

    # Flowing overlapping aurora wave curtains sweeping diagonally down the taskbar rail
    w1 = 0.52 + 0.34 * np.sin(yn * 4.8 + 0.5)
    c1 = np.exp(-((xn - w1) / 0.30) ** 2) * (0.55 + 0.45 * np.sin(yn * 3.1))

    w2 = 0.32 + 0.38 * np.cos(yn * 3.5 - 0.8)
    c2 = np.exp(-((xn - w2) / 0.22) ** 2) * 0.52

    # Crisp glass reflection bands cutting across the rail at 54 deg
    u = (xx * 1.4 + yy * 0.35) / float(h)
    streaks = (
        0.48 * np.exp(-((np.abs(u - 0.18)) / 0.018) ** 3.0)
        + 0.36 * np.exp(-((np.abs(u - 0.46)) / 0.028) ** 3.0)
        + 0.52 * np.exp(-((np.abs(u - 0.72)) / 0.015) ** 3.0)
        + 0.30 * np.exp(-((np.abs(u - 0.89)) / 0.022) ** 3.0)
    )

    # Vertical specular glass rim gleam near left edge
    edge_gleam = 0.35 * np.exp(-((xn - 0.12) / 0.10) ** 2)

    alpha = np.clip(0.45 * c1 + 0.38 * c2 + 0.55 * streaks + edge_gleam, 0.0, 0.85)
    # Soft fade at very top (behind Start orb) and bottom
    env = np.clip(yn / 0.06, 0.25, 1.0) * np.clip((1.0 - yn) / 0.06, 0.35, 1.0)
    return alpha * env


def make_glass_sheen(w: int = 320, h: int = 80) -> np.ndarray:
    """Curved Aero specular glass meniscus + diagonal catchlight sweep for buttons & covers."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xn = xx / float(w)
    yn = yy / float(h)

    # Curved 48% glass reflection horizon (gently bowed upward like a real glass lens)
    horizon = 0.50 - 0.06 * np.sin(xn * np.pi)
    meniscus = np.where(
        yn < horizon,
        0.58 * (1.0 - (yn / np.maximum(horizon, 1e-4)) * 0.55),
        0.0,
    )
    # Smooth 2px anti-aliasing along horizon
    edge_soft = 0.5 * (1.0 - np.tanh((yn - horizon) * 32.0))
    meniscus = edge_soft * (0.62 - 0.34 * yn)

    # Swept diagonal specular flare across button center-left
    diag = (xn - 0.36) + (yn - 0.5) * 0.38
    flare = 0.42 * np.exp(-(diag / 0.14) ** 2) * (0.4 + 0.6 * (1.0 - yn))

    # Subtle bottom aqua bounce reflection
    bounce = 0.22 * np.exp(-((yn - 0.94) / 0.08) ** 2) * np.sin(xn * np.pi)

    return np.clip(meniscus + flare + bounce, 0.0, 0.92)


def make_pane_glow(w: int = 420, h: int = 300) -> np.ndarray:
    """Subtle top-right frosted caustic & airy horizontal glass haze for light Explorer panes."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xn = xx / float(w)
    yn = yy / float(h)

    # Soft aurora-like radial bloom from upper-right corner
    dist = np.sqrt(((xn - 0.88) * 1.1) ** 2 + ((yn - 0.08) * 1.3) ** 2)
    corner_bloom = 0.55 * np.exp(-(dist / 0.62) ** 2)

    # Delicate sweeping glass curve across the pane (echoes Vista/7 Explorer Details pane sheen)
    curve = 0.24 + 0.18 * np.sin(xn * 2.6 + 0.4)
    ribbon = 0.26 * np.exp(-((yn - curve) / 0.18) ** 2) * (1.0 - 0.35 * xn)

    # Subtle diagonal refraction
    diag = (xn * 0.85 + yn * 0.45) - 0.65
    refract = 0.20 * np.exp(-(diag / 0.12) ** 2)

    alpha = np.clip(corner_bloom + ribbon + refract, 0.0, 0.72)
    return alpha


def build_contact_sheet(paths: list[Path], out_path: Path) -> None:
    """Render all white masks tinted on Aero Sky-Blue glass into a scratch inspection sheet."""
    sheet = Image.new("RGB", (1020, 620), (24, 62, 102))
    draw = ImageDraw.Draw(sheet)
    placements = [
        (paths[0], (20, 30, 960, 120), "glass-streaks-h.png (DWM 54deg streaks)"),
        (paths[2], (20, 185, 320, 80), "glass-sheen.png (curved glass specular)"),
        (paths[3], (370, 185, 420, 300), "pane-glow.png (Explorer caustic glow)"),
        (paths[1], (840, 185, 88, 410), "aurora-rail.png (rail)"),
    ]
    for p, (x, y, rw, rh), label in placements:
        im = Image.open(p).convert("RGBA").resize((rw, rh), Image.Resampling.LANCZOS)
        # Composite on Aero Sky-Blue swatch
        bg = Image.new("RGBA", (rw, rh), (54, 115, 179, 255))
        comp = Image.alpha_composite(bg, im).convert("RGB")
        sheet.paste(comp, (x, y))
        draw.rectangle([x - 1, y - 1, x + rw, y + rh], outline=(187, 221, 247))
        draw.text((x, y - 15), label, fill=(235, 246, 255))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet", type=Path, default=None, help="Optional contact sheet output path (scratch)")
    args = ap.parse_args()

    outputs = [
        (OUT_DIR / "glass-streaks-h.png", make_glass_streaks_h()),
        (OUT_DIR / "aurora-rail.png", make_aurora_rail()),
        (OUT_DIR / "glass-sheen.png", make_glass_sheen()),
        (OUT_DIR / "pane-glow.png", make_pane_glow()),
    ]
    for path, alpha in outputs:
        save_white_mask(alpha, path)
        print(f"wrote {path.relative_to(ROOT)} ({alpha.shape[1]}x{alpha.shape[0]})")

    if args.sheet:
        build_contact_sheet([p for p, _ in outputs], args.sheet)
        print(f"wrote sheet {args.sheet}")


if __name__ == "__main__":
    main()
