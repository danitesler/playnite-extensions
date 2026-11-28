"""Relay effect sprites: white masks with the effect in alpha, colored in XAML through brush-filled OpacityMasks.

glow-frame.png (128x128, 9-slice 44/40/44): rim bloom of the lit Mass Effect 2 panels. The plate edge sits 28px
inside the sprite (hosts use Margin -28). Outside the edge alpha falls as a Gaussian (sigma 9px, peak 0.55 at the
rim), measured by eye from the codex panel captures where the amber bloom fades out over about 25px at 1080p.
Inside the edge a short 3px falloff lights the rim only, so the plate stays readable.

Usage: python -I src/themes/Relay/art/sprites.py   (writes src/themes/Relay/src/Images/fx/, deterministic)
"""
import math
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "src", "Images", "fx")


def glow_frame(size=128, inset=28, sigma=9.0, peak=0.55, inner=3.0):
    img = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    px = img.load()
    lo, hi = inset, size - inset
    for y in range(size):
        for x in range(size):
            cx, cy = x + 0.5, y + 0.5
            dx = max(lo - cx, 0.0, cx - hi)
            dy = max(lo - cy, 0.0, cy - hi)
            if dx > 0 or dy > 0:
                d = math.hypot(dx, dy)
                a = peak * math.exp(-(d * d) / (2 * sigma * sigma))
            else:
                din = min(cx - lo, hi - cx, cy - lo, hi - cy)
                a = peak * math.exp(-(din * din) / (2 * inner * inner))
            px[x, y] = (255, 255, 255, int(round(a * 255)))
    return img


def hex_circuit(w=384, h=240, ss=4):
    """hex-circuit.png (384x240, tiles seamlessly): a faint hex lattice (pointy-top, 24px wide, 20px row step) with a few lit
    cells and short circuit traces ending in nodes, as a white mask (alpha only). Drawn supersampled and wrapped so the tile joins."""
    import random
    from PIL import ImageDraw
    rnd = random.Random(7)
    big = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(big)
    cw, rs, r = 24, 20, 40 / 3
    cols, rows = w // cw, h // rs
    cells = []
    for row in range(-1, rows + 1):
        for col in range(-1, cols + 1):
            cells.append((col * cw + (cw / 2 if row % 2 else 0), row * rs, col % cols, row % rows))

    def verts(cx, cy):
        return [(cx, cy - r), (cx + cw / 2, cy - r / 2), (cx + cw / 2, cy + r / 2), (cx, cy + r), (cx - cw / 2, cy + r / 2), (cx - cw / 2, cy - r / 2)]

    lit = {(c, rw) for c in range(cols) for rw in range(rows) if rnd.random() < 0.045}
    for cx, cy, c, rw in cells:
        pts = [(x * ss, y * ss) for x, y in verts(cx, cy)]
        if (c, rw) in lit:
            d.polygon(pts, fill=34)
        d.line(pts + [pts[0]], fill=46, width=ss)
    # traces: along hex edges, brighter, from a lit cell outward, ending in a node
    for cx, cy, c, rw in cells:
        if (c, rw) not in lit:
            continue
        v = verts(cx, cy)
        i = rnd.randrange(6)
        a, b = v[i], v[(i + 1) % 6]
        pts = [(a[0] * ss, a[1] * ss), (b[0] * ss, b[1] * ss)]
        d.line(pts, fill=150, width=ss)
        for x, y in pts:
            d.ellipse((x - 1.6 * ss, y - 1.6 * ss, x + 1.6 * ss, y + 1.6 * ss), fill=190)
    small = big.resize((w, h), Image.LANCZOS)
    out = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    out.putalpha(small)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    glow_frame().save(os.path.join(OUT, "glow-frame.png"), optimize=True)
    hex_circuit().save(os.path.join(OUT, "hex-circuit.png"), optimize=True)
    print("wrote", os.path.join(OUT, "glow-frame.png"))


if __name__ == "__main__":
    main()
