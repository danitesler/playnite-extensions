#!/usr/bin/env python3
"""Generate deterministic white-mask RGBA FX sprites for Enginecrash (MotorStorm: RC-inspired).

All textures output pure white (255, 255, 255) with variable alpha under src/Images/fx/
so WPF OpacityMask and HTML -webkit-mask tint them dynamically through theme brushes.
Run with --sheet <path> to export a dark-background contact sheet to a scratch path.
"""
import argparse
import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SEED = 792
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.normpath(os.path.join(HERE, "..", "src", "Images", "fx"))


def save_mask(alpha: np.ndarray, name: str) -> Image.Image:
    a = np.clip(alpha, 0, 255).astype(np.uint8)
    h, w = a.shape
    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = 255
    rgba[:, :, 3] = a
    im = Image.fromarray(rgba, mode="RGBA")
    im.save(os.path.join(OUT_DIR, name), optimize=True)
    return im


def make_cutting_mat_grid() -> Image.Image:
    """256x256 tileable cutting-mat drafting grid: 16px minor lines, 64px major lines + '+' ticks."""
    size = 256
    a = np.zeros((size, size), dtype=np.float32)

    # Minor 16px square drafting lines (subtle)
    for i in range(0, size, 16):
        a[i, :] = np.maximum(a[i, :], 52.0)
        a[:, i] = np.maximum(a[:, i], 52.0)

    # Major 64px ruler lines (crisper)
    for i in range(0, size, 64):
        a[i, :] = np.maximum(a[i, :], 118.0)
        a[:, i] = np.maximum(a[:, i], 118.0)

    # Registration '+' cross ticks at major 64px intersections
    for y in range(0, size, 64):
        for x in range(0, size, 64):
            for d in range(-4, 5):
                a[y, (x + d) % size] = 195.0
                a[(y + d) % size, x] = 195.0

    # Subtle weathered wear modulation so grid looks printed on a used hobby cutting mat
    rng = np.random.default_rng(SEED + 1)
    wear = rng.uniform(0.68, 1.0, (size // 4, size // 4)).astype(np.float32)
    wear_im = Image.fromarray((wear * 255).astype(np.uint8), mode="L").resize((size, size), Image.BICUBIC)
    a *= np.array(wear_im, dtype=np.float32) / 255.0

    return save_mask(a, "cutting-mat-grid.png")


def make_mat_scratches() -> Image.Image:
    """512x512 tileable concrete workbench grain, diagonal X-Acto blade gouges & circular scuff arcs."""
    size = 512
    rng = np.random.default_rng(SEED + 2)

    # Concrete / matte-vinyl tooth noise (multi-octave)
    fine = rng.normal(38.0, 20.0, (size, size)).astype(np.float32)
    coarse_small = rng.normal(30.0, 24.0, (size // 8, size // 8)).astype(np.float32)
    coarse = np.array(
        Image.fromarray(np.clip(coarse_small, 0, 255).astype(np.uint8), mode="L")
        .resize((size, size), Image.BICUBIC)
        .filter(ImageFilter.GaussianBlur(2.0)),
        dtype=np.float32,
    )
    base = np.clip(fine * 0.52 + coarse * 0.65, 0, 110)

    im = Image.fromarray(base.astype(np.uint8), mode="L")
    draw = ImageDraw.Draw(im)

    # Diagonal hobby-knife gouges wrapped seamlessly across tile edges
    for _ in range(95):
        x0 = float(rng.uniform(0, size))
        y0 = float(rng.uniform(0, size))
        angle = float(rng.uniform(-math.pi, math.pi))
        length = float(rng.uniform(22, 130))
        x1 = x0 + math.cos(angle) * length
        y1 = y0 + math.sin(angle) * length
        val = int(rng.integers(90, 200))
        w = 1 if rng.random() < 0.8 else 2
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                draw.line((x0 + ox, y0 + oy, x1 + ox, y1 + oy), fill=val, width=w)

    # Faint circular RC tire / compass scuff arcs
    for _ in range(7):
        cx = float(rng.uniform(0, size))
        cy = float(rng.uniform(0, size))
        r = float(rng.uniform(60, 175))
        s_ang = float(rng.uniform(0, 360))
        e_ang = s_ang + float(rng.uniform(45, 140))
        val = int(rng.integers(75, 135))
        for ox in (-size, 0, size):
            for oy in (-size, 0, size):
                draw.arc((cx - r + ox, cy - r + oy, cx + r + ox, cy + r + oy), s_ang, e_ang, fill=val, width=1)

    im = im.filter(ImageFilter.GaussianBlur(0.4))
    return save_mask(np.array(im, dtype=np.float32), "mat-scratches.png")


def _build_splatter_edge(length: int, depth: int, seed_off: int) -> np.ndarray:
    """Horizontal ragged black paint/ink-splatter edge: solid at y=0, jagged & speckled downward."""
    rng = np.random.default_rng(SEED + seed_off)
    xs = np.linspace(0, 2 * math.pi, length, endpoint=False)

    # Seamless multi-harmonic organic boundary profile
    edge = np.full(length, depth * 0.34, dtype=np.float32)
    for freq, amp in [(2, 2.4), (5, 2.0), (11, 1.8), (23, 1.4), (47, 1.1), (89, 0.8)]:
        phase = float(rng.uniform(0, 2 * math.pi))
        edge += np.sin(xs * freq + phase) * amp
    # High-frequency gritty brush jitter
    jitter = rng.normal(0.0, 1.15, length).astype(np.float32)
    edge = np.clip(edge + jitter, 2.0, depth * 0.68)

    yy = np.arange(depth, dtype=np.float32)[:, None]
    alpha = np.clip((edge[None, :] - yy) * 190.0 + 128.0, 0.0, 255.0)

    # Carve tiny dry-brush pinholes near the edge & fling organic splatter droplets below it
    im = Image.fromarray(alpha.astype(np.uint8), mode="L")
    draw = ImageDraw.Draw(im)

    # Dry-brush micro-notches right along the ragged rim
    for _ in range(length // 6):
        x = int(rng.integers(0, length))
        ey = int(edge[x])
        r = float(rng.uniform(0.8, 2.6))
        y = ey - float(rng.uniform(0.5, 4.0))
        if y > 2.5:
            draw.ellipse((x - r, y - r, x + r, y + r), fill=int(rng.integers(0, 80)))

    # Flung ink droplets & micro-specks trailing off into the cutting mat
    for _ in range(length // 4):
        x = float(rng.uniform(0, length))
        ey = float(edge[int(x) % length])
        dist = float(rng.exponential(4.2))
        y = ey + dist
        if y < depth - 1:
            r = float(rng.uniform(0.6, 2.4 if dist < 6 else 1.5))
            val = int(rng.integers(170, 255))
            for ox in (-length, 0, length):
                draw.ellipse((x - r + ox, y - r, x + r + ox, y + r), fill=val)

    return np.array(im, dtype=np.float32)


def make_ink_splatter_h() -> Image.Image:
    """512x24 tileable horizontal ragged ink-splatter trim bleeding downward from top chrome."""
    return save_mask(_build_splatter_edge(512, 24, 10), "ink-splatter-h.png")


def make_ink_splatter_v() -> Image.Image:
    """24x512 tileable vertical ragged ink-splatter trim bleeding right from the left sidebar rail."""
    horiz = _build_splatter_edge(512, 24, 11)
    return save_mask(horiz.T, "ink-splatter-v.png")


def make_ink_splatter_corner() -> Image.Image:
    """320x220 bottom-right MotorStorm: RC ink splatter cluster (seen in captures 01-04, 06-07)."""
    w, h = 320, 220
    rng = np.random.default_rng(SEED + 20)
    im = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(im)

    # Dense dark corner anchor blobs near bottom-right (w-1, h-1)
    for _ in range(28):
        cx = w - float(rng.exponential(34.0))
        cy = h - float(rng.exponential(26.0))
        rx = float(rng.uniform(3.0, 12.0))
        ry = rx * float(rng.uniform(0.65, 1.35))
        draw.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)

    # Organic splatter droplets fanning diagonally up-left across the corner
    for _ in range(185):
        t = float(rng.beta(0.65, 2.0))
        spread_x = w * (0.04 + 0.92 * t)
        spread_y = h * (0.04 + 0.92 * float(rng.beta(0.7, 1.9)))
        cx = w - spread_x
        cy = h - spread_y
        # Keep top-left mostly clear so droplets trail authentically from bottom-right
        if cx + cy < (w + h) * 0.44:
            continue
        r = float(rng.uniform(0.7, 4.4 * (1.0 - 0.55 * t)))
        val = int(rng.integers(190, 255))
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=val)
        # Occasional elongated flick streak toward bottom-right
        if rng.random() < 0.22:
            ang = math.atan2(h - cy, w - cx) + float(rng.uniform(-0.35, 0.35))
            ln = float(rng.uniform(4.0, 13.0))
            draw.line((cx, cy, cx + math.cos(ang) * ln, cy + math.sin(ang) * ln), fill=val, width=max(1, int(r * 0.9)))

    return save_mask(np.array(im, dtype=np.float32), "ink-splatter-corner.png")


def make_checkered_mesh() -> Image.Image:
    """192x48 motorsport checkered-flag / HUD micro-mesh fading smoothly left-to-right."""
    w, h = 192, 48
    cell = 6
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # Subtle motorsport -14deg skew on checkered cells
    skew_x = xx + yy * 0.25
    cx = (np.floor(skew_x / cell).astype(np.int32)) & 1
    cy = (np.floor(yy / cell).astype(np.int32)) & 1
    checker = (cx ^ cy).astype(np.float32)

    # Smooth right-weighted fade (0 on left -> strong on right edge)
    ramp = np.clip((xx / w - 0.12) / 0.88, 0.0, 1.0) ** 1.35
    alpha = checker * ramp * 220.0
    return save_mask(alpha, "checkered-mesh.png")


def make_sprue_sheen() -> Image.Image:
    """256x64 molded injection-plastic diagonal specular highlight sweep for Play CTA & primary plates."""
    w, h = 256, 64
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = xx / w
    ny = yy / h

    # Top molded edge catchlight + crisp diagonal specular band
    top_rim = np.exp(-((ny * 22.0) ** 2)) * 165.0
    diag_dist = np.abs((nx - 0.42) + (ny - 0.5) * 0.32)
    main_band = np.exp(-((diag_dist / 0.11) ** 2)) * 210.0
    twin_band = np.exp(-(((diag_dist - 0.16) / 0.035) ** 2)) * 120.0

    alpha = np.clip(np.maximum(top_rim, main_band + twin_band), 0, 255)
    return save_mask(alpha, "sprue-sheen.png")


def make_workbench_vignette() -> Image.Image:
    """512x512 workbench perimeter shadow vignette (transparent center, opaque edges)."""
    size = 512
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    # Slightly off-center right overhead lamp (matches bright center-right concrete in captures 01-03, 07)
    dx = (xx / size - 0.58) / 0.62
    dy = (yy / size - 0.46) / 0.62
    dist = np.sqrt(dx * dx + dy * dy)
    vig = np.clip((dist - 0.45) / 0.85, 0.0, 1.0) ** 1.65
    return save_mask(vig * 235.0, "workbench-vignette.png")


def _bezier(p0, p1, p2, p3, n: int) -> np.ndarray:
    t = np.linspace(0.0, 1.0, n, dtype=np.float32)[:, None]
    p0, p1, p2, p3 = (np.array(p, dtype=np.float32) for p in (p0, p1, p2, p3))
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * (t ** 2) * p2 + (t ** 3) * p3


def _smooth(x: np.ndarray) -> np.ndarray:
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def _stamp_track(acc: np.ndarray, path: np.ndarray, rng: np.random.Generator, width: float, strength: float,
                 lug_pitch: float, wobble: float, smear: tuple[float, float] | None = None) -> None:
    """Stamp one knobby off-road tyre print along a path into acc (max-blend).

    Chevron centre lugs, solid shoulder blocks, a groove between them, patchy pressure
    (rubber transfers unevenly on concrete) and ragged fades at both ends.
    """
    h, w = acc.shape
    seg = np.diff(path, axis=0)
    seg_len = np.hypot(seg[:, 0], seg[:, 1])
    s = np.concatenate([[0.0], np.cumsum(seg_len)]).astype(np.float32)
    total = float(s[-1])
    tang = np.vstack([seg, seg[-1:]]) / np.maximum(np.concatenate([seg_len, seg_len[-1:]]), 1e-6)[:, None]
    norm = np.stack([-tang[:, 1], tang[:, 0]], axis=1)

    # Patchy transfer along the track: low-frequency noise, thresholded so some stretches drop out.
    ctrl = rng.uniform(0.0, 1.0, int(total / 38) + 4).astype(np.float32)
    patch = np.interp(s, np.linspace(0.0, total, ctrl.size), ctrl)
    patch = _smooth((patch - 0.10) / 0.45)
    # Per-lug pressure (some lugs bite harder than others) and a slow phase drift so the pitch is never even
    lug_gain = rng.uniform(0.35, 1.0, 4096).astype(np.float32)
    jit_ctrl = rng.normal(0.0, 1.0, int(total / 60) + 4).astype(np.float32)
    jitter = np.interp(s, np.linspace(0.0, total, jit_ctrl.size), jit_ctrl) * 3.2
    streak = rng.uniform(0.55, 1.0, 64).astype(np.float32)
    # Wandering width + lateral wobble (the tyre never tracks perfectly straight)
    wob_ctrl = rng.normal(0.0, 1.0, int(total / 90) + 4).astype(np.float32)
    wob = np.interp(s, np.linspace(0.0, total, wob_ctrl.size), wob_ctrl) * wobble
    ends = _smooth(s / (total * 0.22)) * _smooth((total - s) / (total * 0.30))

    half = width / 2.0
    us = np.arange(-half, half + 0.5, 0.5, dtype=np.float32)
    for i in range(0, len(path)):
        for_u = us
        p = path[i] + norm[i] * (for_u[:, None] + wob[i])
        au = np.abs(for_u)
        rel = au / half
        # Chevron lugs: phase leans with |u| so the lugs form a V that points the way the tyre rolls
        pos = s[i] + au * 0.85 + jitter[i]
        phase = np.mod(pos, lug_pitch) / lug_pitch
        gain = lug_gain[np.floor(pos / lug_pitch).astype(np.int32) % 4096]
        lug = _smooth((0.62 - phase) / 0.12) * _smooth(phase / 0.08)
        shoulder = _smooth((rel - 0.80) / 0.06) * (0.55 + 0.45 * (np.mod(s[i], lug_pitch * 1.6) / (lug_pitch * 1.6) < 0.7))
        groove = 1.0 - _smooth(1.0 - np.abs(rel) / 0.07) * 0.9
        a = np.maximum(lug * gain * (1 - _smooth((rel - 0.86) / 0.1)), shoulder) * groove
        if smear is not None:
            f = s[i] / total
            sm = _smooth((f - smear[0]) / 0.04) * _smooth((smear[1] - f) / 0.04)
            if sm > 0:
                # Locked wheel: tread blurs into a dragged rubber streak with torn edges
                strk = streak[np.floor((for_u + half) / 4.0).astype(np.int32) % 64] * (1 - _smooth((rel - 0.82) / 0.16))
                a = a * (1 - sm) + strk * 0.9 * sm
        a = a * (1.0 - _smooth((rel - 0.96) / 0.04))
        a = a * strength * ends[i] * (0.42 + 0.58 * patch[i])
        xs = np.clip(np.rint(p[:, 0]).astype(np.int32), 0, w - 1)
        ys = np.clip(np.rint(p[:, 1]).astype(np.int32), 0, h - 1)
        ok = (p[:, 0] >= 0) & (p[:, 0] < w) & (p[:, 1] >= 0) & (p[:, 1] < h)
        np.maximum.at(acc, (ys[ok], xs[ok]), a[ok])


def make_tyre_tracks() -> Image.Image:
    """1040x480 abstract off-road tyre prints: two knobby buggy tracks swinging through a corner, a fainter
    older pass crossing them, rubber grit and flung dirt flecks. White mask, tinted dark in XAML."""
    w, h = 1040, 480
    rng = np.random.default_rng(SEED + 7)
    acc = np.zeros((h, w), dtype=np.float32)

    # Main pass: S-bend, left and right tyre (track width ~108px, tyre print ~46px)
    main = _bezier((10, 396), (360, 486), (520, 40), (1030, 112), 2400)
    nrm = np.diff(main, axis=0)
    nrm = np.vstack([nrm, nrm[-1:]])
    nrm = np.stack([-nrm[:, 1], nrm[:, 0]], axis=1)
    nrm /= np.maximum(np.hypot(nrm[:, 0], nrm[:, 1]), 1e-6)[:, None]
    # Inside tyre of a corner prints heavier, the outside tyre skips and smears a little
    _stamp_track(acc, main - nrm * 54, rng, 46.0, 1.0, 17.0, 3.0, smear=(0.42, 0.56))
    _stamp_track(acc, main + nrm * 54, rng, 46.0, 0.92, 17.0, 3.5)

    # Older, fainter pass crossing at a different angle
    old = _bezier((250, -20), (330, 190), (700, 300), (1040, 450), 2000)
    onrm = np.diff(old, axis=0)
    onrm = np.vstack([onrm, onrm[-1:]])
    onrm = np.stack([-onrm[:, 1], onrm[:, 0]], axis=1)
    onrm /= np.maximum(np.hypot(onrm[:, 0], onrm[:, 1]), 1e-6)[:, None]
    _stamp_track(acc, old - onrm * 54, rng, 46.0, 0.26, 17.0, 4.0)
    _stamp_track(acc, old + onrm * 54, rng, 46.0, 0.22, 17.0, 4.0)

    # Grain: break the clean print up so it reads as rubber dragged over rough concrete
    grit = rng.uniform(0.0, 1.0, (h, w)).astype(np.float32)
    coarse = np.array(Image.fromarray((rng.uniform(0, 255, (h // 6, w // 6))).astype(np.uint8), "L")
                      .resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0
    acc *= np.clip(0.55 + 0.9 * coarse, 0.0, 1.0) * (0.62 + 0.38 * (grit > 0.22))
    im = Image.fromarray(np.clip(acc * 255, 0, 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.7))
    acc = np.array(im, dtype=np.float32)
    # Dust drag: a soft low halo around every print, as if the tyre kicked fines onto the concrete
    halo = np.array(Image.fromarray(np.clip(acc, 0, 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(9)),
                    dtype=np.float32) * 0.16 * (0.5 + 0.8 * coarse)
    acc = np.maximum(acc, halo)

    # Flung dirt: a spray of tiny flecks thrown off the outside of the bend, thinning with distance
    for _ in range(190):
        t = rng.uniform(0.22, 0.78)
        idx = int(t * (len(main) - 1))
        side = 1.0 if rng.uniform() > 0.5 else -1.0
        dist = abs(rng.normal(0.0, 1.0)) * 70.0 + 62.0
        px, py = main[idx] + nrm[idx] * side * dist + rng.normal(0.0, 9.0, 2)
        r = rng.uniform(0.7, 2.4)
        yy, xx = np.ogrid[:h, :w]
        x0, x1 = int(max(px - 4, 0)), int(min(px + 5, w))
        y0, y1 = int(max(py - 4, 0)), int(min(py + 5, h))
        if x1 <= x0 or y1 <= y0:
            continue
        d = np.hypot(xx[:, x0:x1] - px, yy[y0:y1, :] - py)
        fleck = np.clip(1.0 - d / r, 0.0, 1.0) * rng.uniform(90.0, 190.0)
        acc[y0:y1, x0:x1] = np.maximum(acc[y0:y1, x0:x1], fleck)

    # Lift the mid-tones so thin rubber still reads against mid-grey concrete at 1:2 display scale
    acc = 255.0 * np.clip(acc / 255.0, 0.0, 1.0) ** 0.62
    return save_mask(acc, "tyre-tracks.png")


def write_sheet(sprites: list[tuple[str, Image.Image]], sheet_path: str) -> None:
    cols = 4
    rows = math.ceil(len(sprites) / cols)
    cell_w, cell_h = 260, 180
    pad = 16
    sheet = Image.new("RGB", (cols * cell_w + pad * (cols + 1), rows * cell_h + pad * (rows + 1)), (42, 45, 44))
    draw = ImageDraw.Draw(sheet)

    for idx, (label, im) in enumerate(sprites):
        r, c = divmod(idx, cols)
        x0 = pad + c * (cell_w + pad)
        y0 = pad + r * (cell_h + pad)
        # Checkerboard backing inside each cell
        draw.rectangle((x0, y0, x0 + cell_w, y0 + cell_h - 22), fill=(26, 28, 28), outline=(92, 96, 98))
        preview = im.copy()
        preview.thumbnail((cell_w - 16, cell_h - 38), Image.LANCZOS)
        # Tint amber/white for clear visual inspection
        tint = Image.new("RGBA", preview.size, (242, 180, 24, 255) if "sheen" in label or "checkered" in label else (240, 244, 246, 255))
        tint.putalpha(preview.split()[3])
        px = x0 + (cell_w - preview.width) // 2
        py = y0 + (cell_h - 22 - preview.height) // 2
        sheet.paste(tint, (px, py), tint)
        draw.text((x0 + 6, y0 + cell_h - 18), f"{label} ({im.width}x{im.height})", fill=(235, 238, 240))

    os.makedirs(os.path.dirname(sheet_path), exist_ok=True)
    sheet.save(sheet_path)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet", help="Optional scratch path for a visual contact sheet PNG")
    args = ap.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    built = [
        ("cutting-mat-grid.png", make_cutting_mat_grid()),
        ("mat-scratches.png", make_mat_scratches()),
        ("ink-splatter-h.png", make_ink_splatter_h()),
        ("ink-splatter-v.png", make_ink_splatter_v()),
        ("ink-splatter-corner.png", make_ink_splatter_corner()),
        ("checkered-mesh.png", make_checkered_mesh()),
        ("sprue-sheen.png", make_sprue_sheen()),
        ("workbench-vignette.png", make_workbench_vignette()),
        ("tyre-tracks.png", make_tyre_tracks()),
    ]
    for name, im in built:
        print(f"wrote {os.path.join(OUT_DIR, name)} ({im.width}x{im.height})")
    if args.sheet:
        write_sheet(built, args.sheet)
        print(f"wrote sheet {args.sheet}")


if __name__ == "__main__":
    main()
