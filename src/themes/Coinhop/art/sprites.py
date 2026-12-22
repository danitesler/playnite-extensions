"""
Coinhop — deterministic pixel masks (Pillow + NumPy), all original artwork.
Pure white RGB with varying alpha, so WPF OpacityMask and CSS -webkit-mask tint them live.
"""
import os
import numpy as np
from PIL import Image, ImageDraw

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


def cloud(name, humps, w, h):
    im = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(im)
    for cx, cy, r in humps:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    a = np.array(im, float)
    a[h - 3:] = 0
    save(a, name, 4)


def clouds():
    cloud("cloud.png", [(9, 13, 6), (19, 9, 8), (30, 12, 7), (14, 15, 5), (25, 15, 6)], 40, 22)


def hills():
    """Two rounded far hills with dot shading; bottom-aligned, 640x160."""
    w, h = 160, 40
    y, x = np.mgrid[0:h, 0:w]
    a = np.zeros((h, w))
    for cx, rx, ry in ((34, 30, 30), (112, 44, 22), (156, 20, 16)):
        inside = ((x - cx) / rx) ** 2 + ((y - h) / ry) ** 2 <= 1
        a[inside] = 255
    a[(a > 0) & (x % 6 == 2) & (y % 6 == 2)] = 140
    save(a, "hills.png", 4)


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
    for f in (brick, pipe, map_dots, block, clouds, hills, ledge, stars):
        f()
