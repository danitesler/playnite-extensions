"""
Coinhop — deterministic pixel masks (Pillow + NumPy), all original artwork.
Pure white RGB with varying alpha, so WPF OpacityMask and CSS -webkit-mask tint them live.
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "src", "Images", "fx")
rng = np.random.default_rng(1985)


def save(a, name, scale=1):
    a = np.clip(a, 0, 255).astype(np.uint8)
    if scale > 1:
        a = a.repeat(scale, 0).repeat(scale, 1)
    rgba = np.full(a.shape + (4,), 255, np.uint8)
    rgba[..., 3] = a
    Image.fromarray(rgba, "RGBA").save(os.path.join(OUT, name))


def brick():
    """Mortar lines of a running-bond brick course: 32x32 tile, 2px pixels."""
    a = np.zeros((16, 16))
    a[7, :] = a[15, :] = 255
    a[0:7, 7] = 255
    a[8:15, 15] = 255
    a[0, :][a[0, :] == 0] = 110          # lit top edge of each brick
    a[8, :][a[8, :] == 0] = 110
    save(a, "brick.png", 2)


def pipe():
    """Vertical highlight stripes of a green pipe, 44 wide."""
    a = np.zeros((8, 44))
    a[:, 4:8] = 210
    a[:, 10:12] = 255
    a[:, 14:16] = 90
    a[:, 36:38] = 60
    save(a, "pipe.png")


def map_dots():
    """Sparse 2px dots of a world-map ground, 64x64 tile."""
    a = np.zeros((32, 32))
    for y in range(1, 32, 4):
        for x in range((y // 4) % 2 * 4 + 1, 32, 8):
            a[y, x] = 255
    save(a, "map-dots.png", 2)


def block():
    """Block face: lit top/left, rivets in the corners (stretched over buttons)."""
    a = np.zeros((16, 48))
    a[1, 1:47] = 255
    a[1:15, 1] = 255
    for y in (3, 12):
        for x in (3, 44):
            a[y:y + 1, x:x + 1] = 255
    save(a, "block-sheen.png", 3)
    b = np.zeros((16, 48))
    b[14, 1:47] = 255
    b[1:15, 46] = 255
    save(b, "block-shade.png", 3)


def sky():
    """Overworld sky, three white masks of 4px pixels: clouds (768x384 tile), hill bodies and hill ink (960x224 strip)."""
    H, W = 96, 192
    body = np.zeros((H, W)); shade = np.zeros((H, W))
    # A cloud is a row of round bumps on a flat base; the lower rim is the lighter shade
    for cx, cy, r in ((26, 22, 1.0), (92, 50, 1.35), (150, 16, .8), (164, 78, 1.05), (44, 82, .75)):
        for dx, dy, rad in ((-13, 1, 5), (-6, -3, 7), (3, -5, 8), (11, 0, 6)):
            for y in range(H):
                for x in range(W):
                    ex = (x - cx - dx * r + W / 2) % W - W / 2; ey = (y - cy - dy * r + H / 2) % H - H / 2
                    if ex * ex + ey * ey <= (rad * r) ** 2 and y - cy <= 4 * r:
                        body[y, x] = 255
    for y in range(H):
        for x in range(W):
            if body[y, x] and (not body[(y + 1) % H, x] or not body[(y + 2) % H, x]):
                shade[y, x] = 255
    save(np.where(shade > 0, 120, body), "cloud.png", 4)

    H, W = 56, 240
    hill = np.zeros((H, W)); ink = np.zeros((H, W))
    # Round-topped hills, back to front: the later one covers the outline of the earlier one
    for cx, top, half in ((40, 22, 34), (196, 30, 30), (104, 8, 40), (150, 32, 24), (6, 36, 22)):
        for x in range(W):
            d = abs((x - cx + W / 2) % W - W / 2)
            if d > half: continue
            cap = half * .55
            y0 = top + (cap - (max(0, cap * cap - d * d)) ** .5 if d < cap else cap + (d - cap) * 2.1)
            y0 = int(round(y0 / 1.0))
            if y0 >= H: continue
            hill[y0:, x] = 255; ink[y0:, x] = 0
            nxt = d + 1
            y1 = top + (cap - (max(0, cap * cap - nxt * nxt)) ** .5 if nxt < cap else cap + (nxt - cap) * 2.1)
            ink[y0:max(y0 + 1, min(H, int(round(y1)))), x] = 255
        for ox, oy, h in ((-7, 12, 7), (5, 9, 9), (0, 26, 6)):                 # tall spots
            for y in range(top + oy, min(H, top + oy + h)):
                w = 1 if y in (top + oy, top + oy + h - 1) else 2
                for x in range(cx + ox - w // 2, cx + ox + w + 1 - w // 2):
                    if hill[y, x % W]: ink[y, x % W] = 150
    save(hill, "hills.png", 4)
    save(ink, "hills-ink.png", 4)


def soften(a, sigma=2.8):
    """The 4px-pixel mask at full size with a gaussian blur that wraps, so the tile stays seamless."""
    a = np.kron(a, np.ones((4, 4)))
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.fftfreq(a.shape[1])[None]
    return np.clip(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * sigma) ** 2 * (fy**2 + fx**2))).real, 0, 255)


def wall():
    """Seamless underground wall, 768x512 tile of 4px pixels: 64px stones in half-step courses.

    wall-shade.png holds mortar, cracks and darker stones; wall-lit.png the lit top/left edges and paler
    stones. Contrast stays low on purpose: covers and text sit straight on it. The rare details are stones
    split into small bricks, cracked stones and unlit coin blocks. The wall-soft-* pair is the same wall out
    of focus, for dialog pages full of text and controls.
    """
    r = np.random.default_rng(12)
    S, cols, rows = 16, 12, 8
    h, w = rows * S, cols * S
    shade, lit = np.zeros((h, w)), np.zeros((h, w))

    def put(layer, y, x, v):
        layer[y % h, x % w] = v

    kinds = np.full((rows, cols), "", dtype=object)
    for kind, spots in {
        "bricks": [(0, 3), (0, 4), (1, 3), (3, 9), (4, 9), (4, 10), (6, 1), (7, 6)],
        "crack": [(2, 1), (5, 6), (6, 11)],
        "coin": [(2, 7), (6, 4)],
    }.items():
        for spot in spots:
            kinds[spot] = kind
    crack = [(2, 8), (3, 8), (4, 7), (5, 7), (6, 8), (7, 9), (8, 9), (9, 8), (10, 7), (7, 10), (6, 11), (5, 11)]
    ring = ["..####..", ".#....#.", ".#.##.#.", ".#.##.#.", ".#.##.#.", ".#.##.#.", ".#....#.", "..####.."]
    for ry in range(rows):
        for cx in range(cols):
            y0, x0 = ry * S, cx * S + (ry % 2) * S // 2
            kind = kinds[ry, cx]
            tone = int(r.integers(-2, 3))
            for y in range(S):
                for x in range(S):
                    yy, xx = y0 + y, x0 + x
                    if y == S - 1 or x == S - 1:
                        put(shade, yy, xx, 92)
                        continue
                    if tone < 0:
                        put(shade, yy, xx, -tone * 13)
                    elif tone > 0:
                        put(lit, yy, xx, tone * 3)
                    if y == 0 or x == 0:
                        put(shade, yy, xx, 0)
                        put(lit, yy, xx, 17)
                    elif y == S - 2 or x == S - 2:
                        put(shade, yy, xx, 44)
                        put(lit, yy, xx, 0)
            if kind == "bricks":
                for y in range(1, S - 1):
                    for x in range(1, S - 1):
                        course = y // 4
                        if y % 4 == 3 or (x + (course % 2) * 4) % 8 == 7:
                            put(shade, y0 + y, x0 + x, 78)
                            put(lit, y0 + y, x0 + x, 0)
                        elif y % 4 == 0:
                            put(lit, y0 + y, x0 + x, 12)
            elif kind == "crack":
                for y, x in crack:
                    put(shade, y0 + y, x0 + x, 100)
                    put(lit, y0 + y, x0 + x + 1, 16)
            elif kind == "coin":
                for y, x in ((2, 2), (2, 12), (12, 2), (12, 12)):
                    put(shade, y0 + y, x0 + x, 100)
                for y, line in enumerate(ring):
                    for x, ch in enumerate(line):
                        if ch == "#":
                            put(lit, y0 + 3 + y, x0 + 3 + x, 30)
                            put(shade, y0 + 3 + y, x0 + 3 + x, 0)
    save(shade, "wall-shade.png", 4)
    save(lit, "wall-lit.png", 4)
    save(soften(shade), "wall-soft-shade.png")
    save(soften(np.where(lit > 17, 0, lit)), "wall-soft-lit.png")  # no coin blocks: blurred, they read as smudges


def dissolve():
    """Bottom edge of the stone shelf under the banner: 8px cells that thin out in six alpha steps, like a pixelated blur."""
    H, W = 18, 96
    n = np.random.default_rng(64).random((H, W))
    n = (n + np.roll(n, 1, 1) + np.roll(n, 1, 0) + np.roll(n, (1, 1), (0, 1))) / 4      # neighbours agree a little
    a = np.zeros((H, W))
    for y in range(H):
        t = (y - 5) / (H - 6)
        a[y] = np.clip(1 - t + (n[y] - .5) * 1.1 * min(1, max(0, t * 4)), 0, 1) if t > 0 else 1
        if t > .75: a[y] *= (1 - t) / .25
    save(np.round(a * 6) / 6 * 255, "dissolve.png", 8)


def ledge():
    """Grass ledge: a scalloped lip (grass.png) over dotted dirt (dirt.png), 64 wide tiles."""
    g = np.zeros((8, 32))
    g[0:4, :] = 255
    for x in range(32):
        d = [1, 2, 3, 3, 3, 2, 1, 0][x % 8]
        g[4:4 + d, x] = 255
    save(g, "grass.png", 2)
    a = np.zeros((16, 32))
    for y, x in ((3, 4), (3, 20), (8, 12), (8, 28), (13, 2), (13, 18)):
        a[y:y + 2, x:x + 2] = 255
    save(a, "dirt.png", 2)


def stars():
    """Night-sky twinkle used by the running indicator."""
    a = np.zeros((16, 64))
    for _ in range(18):
        y, x = int(rng.integers(2, 13)), int(rng.integers(2, 61))
        a[y, x - 1:x + 2] = 220
        a[y - 1:y + 2, x] = 220
    save(a, "stars.png", 2)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for f in (brick, map_dots, block, sky, wall, dissolve, ledge, stars):
        f()
