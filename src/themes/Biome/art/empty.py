"""Draws src/Images/empty/*.png: the sprites of the empty game page's floating island, plus art/empty-sheet.png.

Original pixel art (nothing from the game's files), full colour, one PNG pixel per art pixel. The XAML
(LocalBiomeEmptyTemplate in Common.xaml) shows every sprite at 3x with NearestNeighbor scaling, so a sprite's Width and
Height there must be exactly three times its size here. Deterministic: fixed seeds.
Run from anywhere: python art/empty.py (Pillow, numpy)
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "src" / "Images" / "empty"
SHEET = Path(__file__).resolve().parent / "empty-sheet.png"


def hexc(s, a=255):
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def blank(w, h):
    return np.zeros((h, w, 4), dtype=np.uint8)


def put(px, x, y, c):
    h, w = px.shape[:2]
    if 0 <= x < w and 0 <= y < h:
        px[y, x] = c


def art(rows, pal):
    """A sprite from text rows; '.' is transparent."""
    w = max(len(r) for r in rows)
    px = blank(w, len(rows))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                px[y, x] = pal[ch]
    return px


def outline(px, c):
    """Recolour every solid pixel that touches transparency (4-neighbourhood, image edge included)."""
    solid = px[..., 3] > 0
    pad = np.pad(solid, 1)
    inner = pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
    px[solid & ~inner] = c
    return px


# ---------------------------------------------------------------- island

ISLAND_W, ISLAND_H = 144, 46
SURFACE = 4          # row of the flat grass top; tufts and flowers live above it


def island():
    rng = np.random.default_rng(7)
    px = blank(ISLAND_W, ISLAND_H)
    left, right = 8, ISLAND_W - 9
    mid = (left + right) / 2
    # Underside: a blocky inverted hill, stepped in 4px columns like mined tiles.
    depth = {}
    for bx in range(left // 4, right // 4 + 1):
        cx = bx * 4 + 2
        t = max(0.0, 1 - abs(cx - mid) / ((right - left) / 2 + 3))
        d = int(5 + 27 * t ** 0.8 + rng.integers(-3, 5))
        depth[bx] = max(4, d // 2 * 2)
    dirt = [hexc("8a6248"), hexc("97694c"), hexc("7a553f")]
    for x in range(left, right + 1):
        edge = min(x - left, right - x)          # the two ends round off in steps
        top = SURFACE + (6 if edge < 2 else 4 if edge < 4 else 2 if edge < 7 else 1 if edge < 11 else 0)
        bottom = min(ISLAND_H - 4, SURFACE + depth[x // 4], top + 2 + edge)
        for y in range(top, bottom):
            px[y, x] = dirt[int(rng.choice(3, p=[0.55, 0.25, 0.2]))]

    def blob(cx, cy, r, cols):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r - 1, cx + r + 2):
                if 0 <= x < ISLAND_W and 0 <= y < ISLAND_H and px[y, x, 3]:
                    if ((x - cx) / (r + 0.6)) ** 2 + ((y - cy) / (r - 0.2)) ** 2 <= 1:
                        px[y, x] = cols[0] if y < cy else cols[1]
                        if x == cx - 1 and y == cy - 1:
                            px[y, x] = cols[2]

    stone = (hexc("80808c"), hexc("5f5f6e"), hexc("b4b4c2"))
    copper = (hexc("d2742e"), hexc("96461a"), hexc("ffc078"))
    gold = (hexc("f0c83c"), hexc("b07c18"), hexc("fff4b0"))
    for cx, cy, r in ((26, 15, 3), (52, 24, 4), (88, 17, 3), (109, 22, 3), (70, 32, 3), (39, 17, 2), (122, 11, 2)):
        blob(cx, cy, r, stone)
    # Ore veins: loose pixel clusters with one bright glint each.
    vein = ((0, 0), (1, 0), (0, 1), (1, 1), (3, -1), (4, -1), (4, 0), (2, 3), (3, 3), (3, 4), (-2, 2))
    for ox, oy, cols in ((36, 21, copper), (95, 26, copper), (75, 21, gold), (57, 31, gold)):
        for dx, dy in vein:
            if 0 <= oy + dy < ISLAND_H and px[oy + dy, ox + dx, 3]:
                px[oy + dy, ox + dx] = cols[1] if dy > 1 or dx > 3 else cols[0]
        for dx, dy in ((0, 0), (3, -1)):
            if px[oy + dy, ox + dx, 3]:
                px[oy + dy, ox + dx] = cols[2]

    # Dirt outline first, grass over it.
    outline(px, hexc("3c2a24"))
    grass = (hexc("8cf06a"), hexc("3ecb4e"), hexc("1f8a45"), hexc("145a36"))
    for x in range(left, right + 1):
        ys = np.nonzero(px[:, x, 3])[0]
        if not len(ys):
            continue
        t = ys[0]
        drip = 2 + int(rng.integers(0, 3))
        for i in range(drip + 1):
            put(px, x, t + i, grass[0] if i == 0 else grass[1] if i < drip - 1 else grass[2] if i < drip else grass[3])
        if rng.random() < 0.34:
            put(px, x, t - 1, grass[1])
            if rng.random() < 0.4:
                put(px, x, t - 2, grass[0])
    # Flowers.
    for x, c in ((20, "ffe266"), (47, "ff9ad0"), (51, "ffffff"), (131, "ffe266"), (101, "ff9ad0")):
        put(px, x, SURFACE - 1, grass[2])
        put(px, x, SURFACE - 2, hexc(c))
        put(px, x - 1, SURFACE - 2, hexc(c, 200))
        put(px, x + 1, SURFACE - 2, hexc(c, 200))
        put(px, x, SURFACE - 3, hexc(c, 200))
    # Hanging vines.
    for x, length in ((19, 9), (30, 6), (46, 11), (92, 8), (116, 12), (127, 6)):
        ys = np.nonzero(px[:, x, 3])[0]
        y = ys[-1] + 1 if len(ys) else SURFACE + 6
        for i in range(length):
            xx = x + (1 if (i // 2) % 2 else 0)
            put(px, xx, y + i, grass[2])
            if i % 4 == 2:
                put(px, xx + (-1 if i % 8 == 2 else 1), y + i, grass[1])
    # Crumbs that break off the edges, fainter the further out: no hard silhouette.
    for x, y, s, a in ((2, 11, 3, 190), (0, 20, 2, 110), (13, 27, 3, 170), (138, 13, 4, 180), (142, 25, 2, 100),
                       (126, 31, 3, 150), (40, 41, 3, 130), (94, 40, 2, 150), (111, 37, 2, 90)):
        for dy in range(s):
            for dx in range(s):
                edge = dx in (0, s - 1) or dy in (0, s - 1)
                put(px, x + dx, y + dy, hexc("3c2a24" if edge and s > 2 else "8a6248", a))
    return px


# ---------------------------------------------------------------- tree

def tree():
    rng = np.random.default_rng(3)
    w, h = 36, 52
    trunk = blank(w, h)
    for y in range(18, h):
        flare = 1 if y > h - 4 else 0
        for x in range(15 - flare, 21 + flare):
            trunk[y, x] = hexc("96704a") if x < 18 else hexc("765538")
    for y in (25, 31, 37, 44):
        for x in range(16, 19):
            put(trunk, x + (y % 3) - 1, y, hexc("5a4030"))
    for x, y, d in ((14, 35, -1), (21, 41, 1)):
        for i in range(7):
            put(trunk, x + d * i, y - i // 2, hexc("765538"))
            put(trunk, x + d * i, y + 1 - i // 2, hexc("5a4030"))
    outline(trunk, hexc("33231c"))
    leaves = blank(w, h)
    for cx, cy, r in ((18, 11, 11), (9, 18, 8), (27, 18, 8), (18, 21, 9), (7, 31, 4), (28, 37, 4)):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if 0 <= x < w and 0 <= y < h and (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 1:
                    light = (x - cx) * -0.5 + (y - cy) * -1 + rng.integers(-3, 4)
                    leaves[y, x] = hexc("58c85a") if light > 4 else hexc("2f9a4c") if light > -3 else hexc("1f6e44")
    outline(leaves, hexc("0f3a2e"))
    mask = leaves[..., 3] > 0
    trunk[mask] = leaves[mask]
    return trunk


# ---------------------------------------------------------------- props

CHEST_PAL = {"k": hexc("2a1a14"), "w": hexc("a8703c"), "d": hexc("7a4c2a"), "l": hexc("cc9656"),
             "g": hexc("f4cc48"), "o": hexc("a87818"), "y": hexc("fff6b8"), "i": hexc("40261a")}

CHEST_CLOSED = [
    "..................",
    "..................",
    "..................",
    "..................",
    "..................",
    "...kkkkkkkkkkkk...",
    ".kkgllllllllllgkk.",
    ".kgwwwwwwwwwwwwgk.",
    "kogwwwwwwwwwwwwgok",
    "kogddddggggddddgok",
    "kkkkkkkgyygkkkkkkk",
    "kogwwwwgokgwwwwgok",
    "kogllllggggllllgok",
    "kogwwwwwwwwwwwwgok",
    "kogddddddddddddgok",
    "kkkkkkkkkkkkkkkkkk",
]

CHEST_OPEN = [
    "...kkkkkkkkkkkk...",
    ".kkgddddddddddgkk.",
    ".kgiiiiiiiiiiiigk.",
    "kogiiiiiiiiiiiigok",
    "kogwwwwwwwwwwwwgok",
    "kkkkkkkkkkkkkkkkkk",
    "..yy.ygy.yy.ygy...",
    ".ygyygygygygygygy.",
    "kyggogggyggogggyok",
    "kogoggoggggoggogok",
    "kkkkkkkgyygkkkkkkk",
    "kogwwwwgokgwwwwgok",
    "kogllllggggllllgok",
    "kogwwwwwwwwwwwwgok",
    "kogddddddddddddgok",
    "kkkkkkkkkkkkkkkkkk",
]

SLIME_PAL = {"k": hexc("14522e"), "b": hexc("5ad060", 235), "d": hexc("35a04c", 235), "c": hexc("23784c", 245),
             "l": hexc("a8f490", 245), "w": hexc("f0ffe8")}

SLIME_TALL = [
    "....................",
    ".......kkkkkk.......",
    ".....kkllllllkk.....",
    "....kllwwbbbbbbk....",
    "...klwwbbbbbbbbbk...",
    "..klwbbbbbbbbbbbbk..",
    "..klbbbbbccccbbbbk..",
    ".klbbbbbccccccbbbdk.",
    ".kbbbbbbccccccbbbdk.",
    ".kbbbbbbbccccbbbddk.",
    ".kdbbbbbbbbbbbbdddk.",
    "..kddddddddddddddk..",
    "...kkkkkkkkkkkkkk...",
]

SLIME_FLAT = [
    "....................",
    "....................",
    "....................",
    "......kkkkkkkk......",
    "....kkllllllllkk....",
    "..kkllwwwbbbbbbbkk..",
    ".kllwwbbbbbbbbbbbbk.",
    ".klwbbbbbccccbbbbbk.",
    "klbbbbbbccccccbbbbdk",
    "kbbbbbbbccccccbbbddk",
    "kdbbbbbbbccccbbbdddk",
    ".kddddddddddddddddk.",
    "..kkkkkkkkkkkkkkkk..",
]

TORCH_PAL = {"k": hexc("33231c"), "w": hexc("a8743e"), "d": hexc("6e4a28"),
             "r": hexc("e8481c"), "o": hexc("ff9c20"), "y": hexc("ffe266"), "f": hexc("fffbe0")}

TORCH_STICK = [".kwwdk.", "..kwdk.", "..kwdk.", "..kwdk.", "..kwdk.", "..kwdk.", "..kkkk."]

TORCH_FLAMES = [
    ["...r...", "..ro...", "..roor.", ".royor.", ".oyyyo.", "royffor", ".oyffy.", "..oyyo."],
    ["....r..", "...or..", ".roor..", ".royor.", ".oyyyo.", "rofffyr", ".yffyo.", "..oyyo."],
    [".......", "...r...", "..ror..", ".rooyr.", "rooyyor", ".oyfyor", ".oyffo.", "..oyyo."],
]

HEART = art([
    ".kk...kk.",
    "krrk.krrk",
    "kwrrkrrrk",
    "krrrrrrdk",
    ".krrrrdk.",
    "..krrdk..",
    "...kdk...",
    "....k....",
], {"k": hexc("3a0a14"), "r": hexc("f0364c"), "d": hexc("a81834"), "w": hexc("ffc0c8")})

COIN = art([
    ".kkk.",
    "kyygk",
    "kygok",
    "kgook",
    ".kkk.",
], {"k": hexc("4a3008"), "y": hexc("fff6b8"), "g": hexc("f4cc48"), "o": hexc("c08c1c")})

FALLEN_STAR = art([
    "......k......",
    ".....kyk.....",
    ".....kyk.....",
    "....kyfyk....",
    "kkkkkyfykkkkk",
    ".kyyyfffyyyk.",
    "..kyyfffyyk..",
    "...kyfffyk...",
    "...kyyyyyk...",
    "..kyyokoyyk..",
    "..kyok.koyk..",
    "..kkk...kkk..",
], {"k": hexc("8a5a10"), "y": hexc("ffe266"), "f": hexc("fffbe0"), "o": hexc("e0a820")})


def torch(frame):
    px = blank(7, 15)
    f = art(TORCH_FLAMES[frame], TORCH_PAL)
    s = art(TORCH_STICK, TORCH_PAL)
    px[:8, :7] = f
    px[8:15, :7] = s
    return px


def trail():
    """The fallen star's streak, rising up and to the right of it."""
    n = 22
    px = blank(n, n)
    for i in range(n):
        a = int(230 * (1 - i / n))
        x, y = i, n - 1 - i
        put(px, x, y, hexc("fff0a0", a))
        put(px, x + 1, y, hexc("ffd75a", a * 2 // 3))
        put(px, x, y - 1, hexc("ffd75a", a * 2 // 3))
    return px


def moon():
    s = 20
    px = blank(s, s)
    c = (s - 1) / 2
    for y in range(s):
        for x in range(s):
            if (x - c) ** 2 + (y - c) ** 2 <= (c + 0.3) ** 2:
                lit = (x - c) + (y - c)
                px[y, x] = hexc("eef2ff") if lit < -3 else hexc("cdd6f4") if lit < 7 else hexc("9aa6d4")
    for cx, cy, r in ((6, 11, 2), (12, 6, 2), (13, 14, 1), (8, 4, 1)):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    px[y, x] = hexc("a6b0da")
    return px


def eye():
    """The thing that watches: a great eye looking down, trailing stalks above it."""
    rng = np.random.default_rng(13)
    w, h = 44, 56
    px = blank(w, h)
    # Stalks.
    for x0, sway, length in ((11, -1, 17), (17, -1, 22), (22, 1, 15), (27, 1, 23), (32, 1, 16)):
        x = x0
        for i in range(length):
            y = 26 - i
            if i % 4 == 3:
                x += sway if (i // 8) % 2 == 0 else -sway
            thick = 3 if i < length * 0.45 else 2 if i < length * 0.8 else 1
            a = 255 if i < length * 0.7 else 170
            for t in range(thick):
                put(px, x + t, y, hexc("c8324a" if t == 0 else "7e1c34", a))
    ball = blank(w, h)
    cx, cy, r = 21.5, 36.0, 18.5
    for y in range(h):
        for x in range(w):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                lit = (x - cx) * 0.7 + (y - cy)
                ball[y, x] = hexc("f6eee6") if lit < -6 else hexc("e0d2d0") if lit < 12 else hexc("b09aa8")
    # Veins creep in from the rim.
    for k in range(13):
        ang = k / 13 * 2 * np.pi + rng.random() * 0.25
        x, y = cx + np.cos(ang) * (r - 1), cy + np.sin(ang) * (r - 1)
        for i in range(int(rng.integers(5, 11))):
            xi, yi = int(round(x)), int(round(y))
            if 0 <= xi < w and 0 <= yi < h and ball[yi, xi, 3]:
                ball[yi, xi] = hexc("c8324a" if i < 5 else "e07886")
            x += -np.cos(ang) + rng.normal(0, 0.55)
            y += -np.sin(ang) + rng.normal(0, 0.55)
    # Iris, low on the ball: it looks down at the island.
    ix, iy = 21.5, 44.0
    for y in range(h):
        for x in range(w):
            if not ball[y, x, 3]:
                continue
            d = ((x - ix) / 9.5) ** 2 + ((y - iy) / 8.5) ** 2
            if d <= 1:
                ball[y, x] = hexc("12285a") if d > 0.72 else hexc("3a86d0") if d > 0.45 else hexc("62c0ec")
            if ((x - ix) / 4.2) ** 2 + ((y - iy - 0.5) / 4.6) ** 2 <= 1:
                ball[y, x] = hexc("07040c")
    for x, y in ((17, 40), (18, 40), (17, 41)):
        ball[y, x] = hexc("ffffff")
    outline(ball, hexc("3a0c1c"))
    mask = ball[..., 3] > 0
    px[mask] = ball[mask]
    return px


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    made = {
        "island": island(),
        "tree": tree(),
        "chest-closed": art(CHEST_CLOSED, CHEST_PAL),
        "chest-open": art(CHEST_OPEN, CHEST_PAL),
        "slime-tall": art(SLIME_TALL, SLIME_PAL),
        "slime-flat": art(SLIME_FLAT, SLIME_PAL),
        "torch-1": torch(0),
        "torch-2": torch(1),
        "torch-3": torch(2),
        "heart": HEART,
        "coin": COIN,
        "star": FALLEN_STAR,
        "trail": trail(),
        "moon": moon(),
        "eye": eye(),
    }
    for name, px in made.items():
        Image.fromarray(px, "RGBA").save(OUT / f"{name}.png", optimize=True)
        print(name, px.shape[1], "x", px.shape[0])
    # Review sheet at 4x on the horizon blue.
    sheet = Image.new("RGBA", (1240, 760), (33, 43, 79, 255))
    x = y = 16
    row = 0
    for px in made.values():
        im = Image.fromarray(px, "RGBA")
        im = im.resize((im.width * 4, im.height * 4), Image.NEAREST)
        if x + im.width > sheet.width - 16:
            x, y, row = 16, y + row + 16, 0
        sheet.alpha_composite(im, (x, y))
        x += im.width + 16
        row = max(row, im.height)
    sheet.convert("RGB").save(SHEET, optimize=True)


if __name__ == "__main__":
    main()
