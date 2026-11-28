#!/usr/bin/env python3
"""Generates the texture and FX sprites of Cordon in src/Images/:
    grain.png      256x256 tileable smoky charcoal soot & soft atmospheric dust overlay for panel interiors
    rust.png       256x256 tileable weathered dark brushed gunmetal steel with restrained iron-umber oxidation for plates
    scanlines.png  256x256 tileable subtle CRT horizontal scanlines + faint 32px neutral ash reticle ticks for recessed wells
    header.png     256x52 opaque weathered brushed taupe-pewter header-band metal (panel titles, dialog title band)
    mesh.png       16x16 tileable dark-steel diamond chain-link wire mesh (panel foot strips, button edges)
    tab-glow.png   128x24 pure-white alpha mask for the center-hot glowing PDA under-bar lamp on active tabs/toggles
    title-distress.png 512x64 tileable weathered bone-white paint & horizontal fracture brush for game overview titles

Inspired by S.T.A.L.K.E.R. 2: Heart of Chornobyl and S.T.A.L.K.E.R. menus. No game file is used; all images are
procedural with a fixed random seed for bit-reproducible builds.

    python art/textures.py          (from src/themes/Cordon; needs: pip install numpy pillow)
"""
import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "Images"
SIZE = 256
RNG = np.random.default_rng(1986)  # fixed seed: the build is reproducible


def periodic_noise(size, sigma):
    """White noise low-passed with a Gaussian of `sigma` px in the frequency domain (periodic), scaled to 0..1."""
    white = RNG.standard_normal((size, size))
    f = np.fft.fftfreq(size)
    fx, fy = np.meshgrid(f, f)
    kernel = np.exp(-2 * (np.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))
    n = np.real(np.fft.ifft2(np.fft.fft2(white) * kernel))
    n -= n.min()
    return n / n.max()


def fbm(size, sigmas, weights):
    total = sum(w * periodic_noise(size, s) for s, w in zip(sigmas, weights))
    total -= total.min()
    return total / total.max()


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def save(name, rgb, alpha):
    a = np.clip(alpha, 0, 1)
    img = np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img, "RGBA").save(OUT / name, optimize=True)
    print("wrote", OUT / name)


def grain():
    """256x256 tileable smoky charcoal grime & fine dust for dark panel interiors (Character / Inventory / Options):
    soft organic cloudy soot stains and faint pale ash wisps without harsh digital noise."""
    clouds = fbm(SIZE, [46, 20, 8], [0.55, 0.30, 0.15]) - 0.5
    mist = fbm(SIZE, [14, 5], [0.65, 0.35]) - 0.5
    fine = (RNG.random((SIZE, SIZE)) - 0.5) * 0.14
    field = clouds * 0.72 + mist * 0.24 + fine
    # Cool neutral soot darks (#050506) and very faint dusty-ash highlights (#c8c6c2)
    rgb = np.where(field[..., None] < 0, np.array([5.0, 5.0, 6.0]), np.array([204.0, 202.0, 198.0]))
    alpha = np.abs(field) * np.where(field < 0, 0.42, 0.085)
    save("grain.png", rgb, alpha)


def rust():
    """256x256 tileable weathered dark brushed gunmetal steel for frames, rail, top bar and button plates:
    fine horizontal metallic brushing, subtle desaturated iron-umber oxidation, dark grime and fine scratches."""
    fx, fy = np.meshgrid(np.fft.fftfreq(SIZE), np.fft.fftfreq(SIZE))

    def aniso(sx, sy):
        w = RNG.standard_normal((SIZE, SIZE))
        k = np.exp(-2 * (np.pi ** 2) * ((sx * fx) ** 2 + (sy * fy) ** 2))
        a = np.real(np.fft.ifft2(np.fft.fft2(w) * k))
        return (a - a.min()) / (a.max() - a.min())

    # Fine horizontal brushed gunmetal grain (primary tactile read on plates and frames)
    brush_long = aniso(34.0, 1.1)
    brush_fine = aniso(12.0, 0.7)
    sheen = brush_long * 0.65 + brush_fine * 0.35
    light_brush = smoothstep(0.54, 0.94, sheen) * 0.16
    dark_brush = smoothstep(0.54, 0.94, 1.0 - sheen) * 0.24

    rgb = np.where(light_brush[..., None] >= dark_brush[..., None],
                   np.array([188.0, 182.0, 174.0]),
                   np.array([14.0, 13.0, 13.0]))
    alpha = np.maximum(light_brush, dark_brush)

    # Restrained desaturated umber-iron oxidation patina (subtle weathered smudges, never loud orange)
    patches = fbm(SIZE, [32, 12, 4], [0.55, 0.30, 0.15])
    detail = fbm(SIZE, [3, 1.2], [0.6, 0.4])
    patina = smoothstep(0.58, 0.86, patches * 0.82 + detail * 0.18) * 0.26
    ox_light = np.array([104.0, 78.0, 58.0])
    ox_dark = np.array([48.0, 36.0, 28.0])
    ox_depth = smoothstep(0.62, 0.96, patches)[..., None]
    ox_rgb = ox_light * (1.0 - ox_depth) + ox_dark * ox_depth
    use_ox = patina > alpha
    rgb = np.where(use_ox[..., None], ox_rgb, rgb)
    alpha = np.maximum(alpha, patina)

    # Subtle dark oily grime mottling
    grime = fbm(SIZE, [22, 7], [0.68, 0.32])
    g = smoothstep(0.52, 0.90, grime) * 0.24
    use_g = (g > alpha) & (~use_ox)
    rgb = np.where(use_g[..., None], np.array([10.0, 10.0, 11.0]), rgb)
    alpha = np.maximum(alpha, g)

    # Pitting: fine dark iron pores
    pits = (RNG.random((SIZE, SIZE)) > 0.9965 - patina * 0.015).astype(float)
    rgb = np.where(pits[..., None] > 0, np.array([12.0, 11.0, 11.0]), rgb)
    alpha = np.maximum(alpha, pits * 0.45)

    # Fine horizontal brushed scuffs & micro-scratches
    scratch = np.zeros((SIZE, SIZE))
    for _ in range(36):
        x, y = RNG.random(2) * SIZE
        angle = RNG.normal(0.0, 0.08) + (RNG.normal(0.0, 0.45) if RNG.random() < 0.18 else 0.0)
        length = RNG.uniform(10, 48)
        strength = RNG.uniform(0.25, 0.62)
        for t in np.linspace(0, length, int(length * 2)):
            px = int(x + np.cos(angle) * t) % SIZE
            py = int(y + np.sin(angle) * t) % SIZE
            scratch[py, px] = max(scratch[py, px], strength)
    s = scratch > 0
    rgb = np.where(s[..., None], np.array([204.0, 198.0, 190.0]), rgb)
    alpha = np.where(s, np.maximum(alpha * 0.5, scratch * 0.20), alpha)
    save("rust.png", rgb, alpha)


def scanlines():
    """Recessed equipment & PDA well overlay: subtle 2px horizontal scanlines + faint 32px cool-ash reticle ticks."""
    yy, xx = np.mgrid[0:SIZE, 0:SIZE]
    is_dark_line = (yy % 2 == 0)
    rgb = np.zeros((SIZE, SIZE, 3), float)
    alpha = np.where(is_dark_line, 0.18, 0.0)

    grid_line = ((xx % 32 == 0) | (yy % 32 == 0))
    cross_tick = (((xx % 32 <= 2) | (xx % 32 >= 30)) & (yy % 32 == 0)) | (
        ((yy % 32 <= 2) | (yy % 32 >= 30)) & (xx % 32 == 0)
    )
    rgb = np.where(grid_line[..., None], np.array([170.0, 168.0, 162.0]), rgb)
    alpha = np.where(grid_line, 0.015, alpha)
    alpha = np.where(cross_tick, 0.055, alpha)
    save("scanlines.png", rgb, alpha)


def tab_glow():
    """128x24 pure-white RGBA mask: S.T.A.L.K.E.R. 2 PDA center-hot glowing under-bar lamp with soft upward bloom."""
    w, h = 128, 24
    yy, xx = np.mgrid[0:h, 0:w]
    nx = (xx - (w - 1) / 2.0) / ((w - 1) / 2.0)  # -1..1
    dy = (h - 1 - yy) / float(h - 1)  # 0 at bottom, 1 at top

    bloom_x = np.exp(-3.2 * (nx ** 2))
    bloom_y = np.exp(-3.6 * (dy ** 1.35))
    bloom = bloom_x * bloom_y * 0.58

    bar_profile = np.clip(1.0 - np.abs(nx) ** 1.8, 0.0, 1.0)
    bar_core = np.where(yy >= h - 2, bar_profile * 0.98, 0.0)
    bar_lip = np.where(yy == h - 3, np.exp(-4.5 * (nx ** 2)) * 0.72, 0.0)

    scan_mod = np.where(yy % 2 == 0, 0.92, 1.0)
    alpha = np.clip(np.maximum(bar_core, np.maximum(bar_lip, bloom * scan_mod)), 0.0, 1.0)
    rgb = np.full((h, w, 3), 255.0, float)
    save("tab-glow.png", rgb, alpha)


def mesh():
    """16x16 tileable weathered dark-steel diamond chain-link wire mesh (panel foot tray & button rims):
    fine woven metallic strands with subtle bright steel top highlight and deep shadow, antialiased from 8x."""
    tile = 16
    k = 8
    n = tile * k
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    period = 8.0 * k
    wire = 0.85 * k

    def band(v):
        d = np.abs(((v + period / 2) % period) - period / 2)
        return np.clip((wire - d) / (0.65 * k) + 0.5, 0, 1)

    m = np.maximum(band(xx + yy), band(xx - yy))

    def down(a):
        return a.reshape(tile, k, tile, k).mean(axis=(1, 3))

    core = down(m)
    highlight = np.clip(core - np.roll(np.roll(core, 1, axis=0), 1, axis=1) * 0.55, 0, 1)
    shadow = np.roll(np.roll(core, 1, axis=0), 1, axis=1)
    # Subtle metallic grit so wire feels aged, not uniform CAD lines
    grit = 0.86 + 0.24 * RNG.random((tile, tile))
    steel = np.array([124.0, 120.0, 114.0]) * grit[..., None]
    spec = np.array([168.0, 164.0, 156.0])
    wire_rgb = steel * (1.0 - highlight[..., None] * 0.45) + spec * (highlight[..., None] * 0.45)
    rgb = np.where((core > 0.03)[..., None], wire_rgb, np.array([8.0, 8.0, 9.0]))
    alpha = np.maximum(core * 0.78, shadow * 0.52 * (1.0 - core))
    save("mesh.png", rgb, alpha)


def header():
    """256x52 opaque weathered brushed taupe-pewter header-band metal, tileable in X: aligned to the Character,
    Inventory and Options header bars of S.T.A.L.K.E.R. Anomaly (#4b4644..#786960). Fine horizontal brushing,
    subtle dark oxidized edge smudging, restrained iron-umber patina, crisp horizontal scratches, lit metallic top."""
    h = 52
    fx_, fy_ = np.meshgrid(np.fft.fftfreq(SIZE), np.fft.fftfreq(SIZE))

    def aniso(sx, sy):
        w = RNG.standard_normal((SIZE, SIZE))
        k = np.exp(-2 * (np.pi ** 2) * ((sx * fx_) ** 2 + (sy * fy_) ** 2))
        a = np.real(np.fft.ifft2(np.fft.fft2(w) * k))
        return (a - a.min()) / (a.max() - a.min())

    brush = aniso(52.0, 0.85)[:h]
    fine = aniso(16.0, 0.55)[:h]
    blot = fbm(SIZE, [26, 9, 3], [0.55, 0.30, 0.15])[:h]
    yy = np.linspace(0, 1, h)[:, None] * np.ones((1, SIZE))

    # Cool desaturated weathered taupe-gunmetal matching sampled Character/Options bars (#786960 -> #574e48 -> #2a2725)
    top = np.array([116.0, 107.0, 100.0])
    mid = np.array([84.0, 77.0, 72.0])
    bot = np.array([42.0, 39.0, 37.0])
    t = yy[..., None]
    base = np.where(t < 0.42, top + (mid - top) * (t / 0.42), mid + (bot - mid) * ((t - 0.42) / 0.58))
    base = base + ((brush - 0.5) * 40.0 + (fine - 0.5) * 18.0)[..., None]
    base = base * (0.82 + 0.28 * blot)[..., None]

    # Subtle weathered patina & dark corroded grime smudges (especially near top & bottom seams)
    edge_wear = np.maximum(smoothstep(0.28, 0.0, yy), smoothstep(0.68, 1.0, yy))
    grime_mask = smoothstep(0.56, 0.88, blot) * (0.35 + 0.45 * edge_wear)
    base = base * (1.0 - grime_mask[..., None] * 0.42)

    # Restrained desaturated umber-iron oxidation undertone (never bright orange)
    ox_noise = fbm(SIZE, [20, 6], [0.65, 0.35])[:h]
    ox_mask = smoothstep(0.62, 0.88, ox_noise) * 0.28
    ox_col = np.array([96.0, 72.0, 54.0])
    base = base * (1.0 - ox_mask[..., None]) + ox_col * ox_mask[..., None]

    # Crisp fine horizontal brushed metallic scratches & dark micro-gouges
    img = base.copy()
    for _ in range(34):
        y0 = RNG.uniform(2, h - 3)
        x0 = RNG.uniform(0, SIZE)
        length = RNG.uniform(24, 140)
        slope = RNG.normal(0, 0.015)
        strength = RNG.uniform(12, 34)
        for dx in range(int(length)):
            x = int(x0 + dx) % SIZE
            y = int(y0 + slope * dx)
            if 0 <= y < h:
                img[y, x] += strength
    for _ in range(14):
        y0 = RNG.uniform(3, h - 4)
        x0 = RNG.uniform(0, SIZE)
        length = RNG.uniform(14, 70)
        slope = RNG.normal(0, 0.02)
        for dx in range(int(length)):
            x = int(x0 + dx) % SIZE
            y = int(y0 + slope * dx)
            if 0 <= y < h:
                img[y, x] *= 0.62

    # Fine dark iron pitting specks
    pits = RNG.random((h, SIZE)) > 0.992
    img = np.where(pits[..., None], img * 0.38, img)

    # Metallic bevel edges: bright pewter specular lip at top, deep seam at bottom
    img[0] += 32
    img[1] += 14
    img[h - 2:] *= 0.40
    rgb = np.clip(img, 0, 255)
    save("header.png", rgb, np.ones((h, SIZE)))


def title_distress():
    """512x64 tileable weathered bone-white paint & horizontal fracture brush for the game overview title
    (PART_TextDisplayName), tuned to Bebas Neue Bold's glyph vertical span (cap top ~0.17 to baseline 0.75 of a
    1.2x line box). Emulates the stark distressed bone-white lettering and jagged lower-third horizontal fracture
    breaks of the S.T.A.L.K.E.R. 2 logo without shipping any game asset."""
    w, h = 512, 64
    local_rng = np.random.default_rng(19860426)

    def pnoise(sx, sy):
        white = local_rng.standard_normal((h, w))
        fx, fy = np.meshgrid(np.fft.fftfreq(w), np.fft.fftfreq(h))
        kern = np.exp(-2 * (np.pi ** 2) * ((sx * fx) ** 2 + (sy * fy) ** 2))
        n = np.real(np.fft.ifft2(np.fft.fft2(white) * kern))
        return (n - n.min()) / (n.max() - n.min())

    yy, _ = np.mgrid[0:h, 0:w]
    ny = yy / float(h - 1)  # 0 top .. 1 bottom; Bebas Neue caps occupy ~0.17..0.75

    coarse = pnoise(8.0, 4.5)
    med = pnoise(2.8, 2.0)
    fine = pnoise(1.0, 0.9)
    h_streak = pnoise(22.0, 1.0)
    grit = coarse * 0.35 + med * 0.35 + fine * 0.30

    alpha = np.ones((h, w), float)

    # Rough weathered pitting & chipped concrete-stencil erosion (lighter on top, denser in mid/lower stems).
    glyph_t = np.clip((ny - 0.16) / 0.60, 0.0, 1.0)
    pitting = smoothstep(0.66, 0.89, grit) * (0.20 + 0.28 * glyph_t)
    alpha -= pitting

    # Organic jagged horizontal fractures across the Bebas Neue cap span (0.17..0.75),
    # concentrated in the lower third while keeping the baseline feet (0.71..0.76) solid and legible.
    wobble = (pnoise(14.0, 8.0) - 0.5) * 0.048 + (pnoise(3.5, 2.5) - 0.5) * 0.024
    bands = [
        # (y_center, half_height, max_cut, continuity_bias)
        (0.30, 0.015, 0.42, 0.12),   # faint upper stem crack
        (0.43, 0.018, 0.54, 0.24),   # mid-height horizontal split
        (0.54, 0.025, 0.82, 0.54),   # lower-third fracture 1
        (0.62, 0.028, 0.88, 0.64),   # lower-third fracture 2 (strongest)
        (0.69, 0.021, 0.78, 0.48),   # foot split just above baseline
    ]
    for cy, ht, st, bias in bands:
        gate = smoothstep(0.46 - bias * 0.42, 0.76 - bias * 0.32, pnoise(15.0, 5.0))
        jagged_ht = ht * (0.40 + 1.15 * med)
        dist = np.abs(ny - (cy + wobble))
        # High-frequency chip roughness along crack edges
        edge_chip = (fine - 0.5) * 0.012
        cut = (1.0 - smoothstep(jagged_ht * 0.22, jagged_ht, dist + edge_chip)) * st * gate
        alpha = np.minimum(alpha, 1.0 - cut)

    # Short irregular horizontal scratches across the glyph band.
    for _ in range(44):
        y0 = local_rng.uniform(0.18, 0.73) * h
        x0 = local_rng.uniform(0, w)
        length = local_rng.uniform(8, 46)
        strength = local_rng.uniform(0.28, 0.72)
        for dx in range(int(length)):
            px = int(x0 + dx) % w
            py = int(y0 + local_rng.normal(0, 0.3))
            if 0 <= py < h:
                alpha[py, px] *= (1.0 - strength)

    alpha = np.clip(alpha, 0.0, 1.0)

    # Stark chalky bone-white fill (#F8F6F0) with slightly cool dusty-grey fracture rims.
    rim = smoothstep(0.22, 0.84, alpha)[..., None]
    mottle = smoothstep(0.56, 0.92, 1.0 - grit)[..., None] * 24.0
    col_white = np.array([248.0, 246.0, 240.0])
    col_rim = np.array([154.0, 158.0, 150.0])
    rgb = col_rim + (col_white - col_rim) * rim - mottle - (1.0 - h_streak[..., None]) * 9.0
    save("title-distress.png", rgb, alpha)


if __name__ == "__main__":
    grain()
    rust()
    scanlines()
    tab_glow()
    mesh()
    header()
    title_distress()
