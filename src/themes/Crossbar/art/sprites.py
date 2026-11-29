"""Crossbar FX masks: the XMB wave ribbon, its sparkle dust and the selection bloom.

Pure white (255, 255, 255) RGBA alpha masks under src/Images/fx/, tinted by theme brushes through WPF OpacityMask
and by -webkit-mask in the HTML previews. Deterministic (fixed seed). Measurements: RESEARCH.md (main / black captures):
a ribbon of thin bright strands that fan out and pinch together, a body barely lighter than the sky, brightest strands
at the ribbon's edges, 1-2px dust densest along the ribbon. Both ribbons tile horizontally so XAML can drift them.

    python art/sprites.py [--sheet <scratch>/crossbar-fx-sheet.png]
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "Images" / "fx"
TAU = np.pi * 2


def save_mask(alpha: np.ndarray, name: str) -> Image.Image:
    a = np.clip(alpha, 0, 1)
    rgba = np.zeros(a.shape + (4,), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = (a * 255 + 0.5).astype(np.uint8)
    img = Image.fromarray(rgba, "RGBA")
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(OUT / name, optimize=True)
    return img


def ribbon(w, h, centre, amps, phases, strands, spread, pinch, edge_gain, body, seed):
    """A tileable strand ribbon. centre/amps in fractions of h; every wave period divides w."""
    rng = np.random.default_rng(seed)
    x = np.arange(w, dtype=np.float32)
    u = x / w
    base = centre * h + amps[0] * h * np.sin(TAU * u + phases[0]) + amps[1] * h * np.sin(TAU * 2 * u + phases[1])
    slope = np.gradient(base)
    # the ribbon twists along x: it fans wide, then the strands cross over at a pinch (main capture, left third).
    # pinch is a whole number of turns per tile so the mask repeats seamlessly.
    yy = np.arange(h, dtype=np.float32)[:, None]
    alpha = np.zeros((h, w), np.float32)
    lo = np.full(w, 1e9, np.float32)
    hi = np.full(w, -1e9, np.float32)
    for i in range(strands):
        t = i / (strands - 1) - 0.5                        # -0.5 .. 0.5 across the ribbon
        jitter = rng.uniform(-0.35, 0.35)
        width = spread * h * np.cos(TAU * pinch * u + phases[2] + jitter * (abs(t) + 0.2))
        width += 0.05 * h * np.sin(TAU * 3 * u + rng.uniform(0, TAU))
        y = base + t * width
        lo = np.minimum(lo, y)
        hi = np.maximum(hi, y)
        thick = rng.uniform(0.6, 1.3)
        d = np.abs(yy - y[None, :]) / np.sqrt(1 + slope[None, :] ** 2)
        strength = (0.16 + edge_gain * (abs(t) * 2) ** 3) * rng.uniform(0.75, 1.0)
        # strands fade in and out along their length, like the capture's crossing filaments
        fade = 0.55 + 0.45 * np.sin(TAU * rng.integers(1, 3) * u + rng.uniform(0, TAU))
        alpha += strength * fade[None, :] * np.exp(-(d / thick) ** 2)
        alpha += 0.25 * strength * fade[None, :] * np.exp(-(d / (thick * 6)) ** 2)   # soft halo
    # translucent body between the outer strands, feathered
    mid = (lo + hi) / 2
    half = np.maximum((hi - lo) / 2, 1)
    r = np.abs(yy - mid[None, :]) / half[None, :]
    alpha += body * np.clip(1 - r ** 2, 0, 1) ** 0.8
    return np.clip(alpha, 0, 1), base


def dust(w, h, base, spread, count, seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((h, w), np.float32)
    xs = rng.integers(0, w, count)
    off = rng.normal(0, spread * h, count)
    ys = (base[xs] + off).astype(int)
    keep = (ys >= 2) & (ys < h - 2)
    xs, ys = xs[keep], ys[keep]
    a = rng.uniform(0.25, 1.0, xs.size) ** 2
    big = rng.uniform(0, 1, xs.size) < 0.12
    for x, y, v, b in zip(xs, ys, a, big):
        img[y, x] = max(img[y, x], v)
        if b:  # a few 2px sparkles
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                img[y + dy, (x + dx) % w] = max(img[y + dy, (x + dx) % w], v * 0.55)
    # scattered faint stars away from the ribbon (black capture)
    n = count // 3
    sx, sy = rng.integers(0, w, n), rng.integers(0, h, n)
    img[sy, sx] = np.maximum(img[sy, sx], rng.uniform(0.1, 0.45, n))
    pil = Image.fromarray((img * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.45))
    out = np.asarray(pil, np.float32) / 255
    return np.clip(out * 1.8, 0, 1)


def bloom(w=320, h=80):
    """Soft horizontal glow behind selected text and the Play capsule (settings capture)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx - (w - 1) / 2) / (w / 2)
    ny = (yy - (h - 1) / 2) / (h / 2)
    r = np.sqrt((nx * 0.92) ** 2 + ny ** 2)
    return np.clip(np.exp(-(r / 0.48) ** 2) * 1.05, 0, 1)


def sheet(images, path):
    pad = 12
    width = max(i.width for i in images) // 2 + pad * 2
    height = sum(i.height // 2 + pad for i in images) + pad
    board = Image.new("RGBA", (width, height), (61, 47, 90, 255))
    y = pad
    for img in images:
        small = img.resize((img.width // 2, img.height // 2), Image.LANCZOS)
        board.alpha_composite(small, (pad, y))
        y += small.height + pad
    board.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet")
    args = ap.parse_args()
    W, H = 2400, 600
    a, base_a = ribbon(W, H, 0.52, (0.10, 0.05), (0.4, 2.1, 0.9), 16, 0.34, 1, 0.62, 0.10, 7)
    b, _ = ribbon(W, H, 0.50, (0.13, 0.04), (2.6, 0.3, 4.0), 9, 0.22, 2, 0.45, 0.06, 19)
    s = dust(W, H, base_a, 0.11, 2600, 31)
    imgs = [save_mask(a, "wave-a.png"), save_mask(b, "wave-b.png"), save_mask(s, "sparkle.png"),
            save_mask(bloom(), "bloom.png")]
    if args.sheet:
        sheet(imgs, args.sheet)
    for f in sorted(OUT.glob("*.png")):
        print(f.name, f.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
