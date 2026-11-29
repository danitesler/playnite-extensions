"""Trinary icons: StarCraft command-card glyphs on a 24-unit grid.

The console's command card draws each order as one bold, flat, hard-edged shape (an arrow inside a ring for Move,
an X inside a ring for Stop, chunky square brackets, the SCV's crossed tools). These icons keep that grammar:
filled shapes, straight cuts, 45-degree chamfers instead of round corners, rings ~2.3 units thick, inner glyphs that
never touch their ring. Every icon is one even-odd geometry; parts never overlap, so holes are only where meant.

Writes the block between the ICONS markers in src/Media.xaml and in art/preview-*.html (an inline <symbol> sheet),
and art/mark.svg (the brand mark: a command ring whose inner edge grows three talons at 120 degrees).

Run:  python src/themes/Trinary/art/icons.py
"""
import math
import re
from pathlib import Path


def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def poly(*pts):
    return "M" + " L".join(f"{f(x)},{f(y)}" for x, y in pts) + " Z"


def rect(x0, y0, x1, y1):
    return poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))


def crect(x0, y0, x1, y1, c=1.2):
    """Rectangle with 45-degree chamfered corners (the Terran plate cut)."""
    return poly((x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c))


def circle(cx, cy, r):
    return (f"M{f(cx - r)},{f(cy)} A{f(r)},{f(r)} 0 1 1 {f(cx + r)},{f(cy)} "
            f"A{f(r)},{f(r)} 0 1 1 {f(cx - r)},{f(cy)} Z")


def ring(cx=12, cy=12, ro=10.6, ri=8.3):
    return circle(cx, cy, ro) + " " + circle(cx, cy, ri)


def arc_band(cx, cy, ro, ri, a0, a1, n=28):
    """A thick arc from angle a0 to a1 (degrees, clockwise on screen)."""
    pts = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        pts.append((cx + ro * math.cos(a), cy + ro * math.sin(a)))
    for i in range(n, -1, -1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        pts.append((cx + ri * math.cos(a), cy + ri * math.sin(a)))
    return poly(*pts)


def xcross(cx, cy, a, t):
    """A single-outline X: arms reach a from the centre (along x and y), half-thickness t."""
    d = t * math.sqrt(2)
    return poly((cx - a, cy - a + d), (cx - a + d, cy - a), (cx, cy - d), (cx + a - d, cy - a), (cx + a, cy - a + d),
                (cx + d, cy), (cx + a, cy + a - d), (cx + a - d, cy + a), (cx, cy + d), (cx - a + d, cy + a),
                (cx - a, cy + a - d), (cx - d, cy))


def plus(cx, cy, a, t):
    return poly((cx - t, cy - a), (cx + t, cy - a), (cx + t, cy - t), (cx + a, cy - t), (cx + a, cy + t), (cx + t, cy + t),
                (cx + t, cy + a), (cx - t, cy + a), (cx - t, cy + t), (cx - a, cy + t), (cx - a, cy - t), (cx - t, cy - t))


def rot(pts, deg, cx=12, cy=12):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]


def bar_between(p, q, t):
    """A straight bar of half-thickness t from p to q (square ends)."""
    (x0, y0), (x1, y1) = p, q
    dx, dy = x1 - x0, y1 - y0
    ln = math.hypot(dx, dy)
    nx, ny = -dy / ln * t, dx / ln * t
    return poly((x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny))


def tri(*pts):
    return poly(*pts)


def j(*parts):
    return " ".join(parts)


# ----------------------------------------------------------------------------------------------- the set
def icons():
    I = {}
    # search: a scanner lens on a heavy grip
    I["IconSearch"] = j(ring(10, 10, 7.6, 5.0), bar_between((15.6, 15.6), (21.4, 21.4), 1.9))
    # clear: the Stop X, bare
    I["IconClear"] = xcross(12, 12, 7.5, 1.55)
    # view settings: three fader rails with chunky square caps (rails split around the caps)
    vs = []
    for y, k in ((5.5, 8.0), (12, 15.5), (18.5, 10.5)):
        vs += [rect(3, y - 1, k - 2.4, y + 1), crect(k - 2.4, y - 2.6, k + 2.4, y + 2.6, 0.9), rect(k + 2.4, y - 1, 21, y + 1)]
    I["IconViewSettings"] = j(*vs)
    # filter presets: the funnel plus a stored-slot tab
    I["IconFilterPresets"] = j(poly((2.5, 3.5), (16.5, 3.5), (11, 10.6), (11, 17.2), (8, 19.4), (8, 10.6)),
                               crect(14.5, 13, 21.5, 20.5, 1.2), rect(16.4, 15.4, 19.6, 18.1))
    # group: a bracket holding three rows (the brackets of the command card's "select" glyph)
    I["IconGroup"] = j(poly((3, 4), (8, 4), (8, 6.2), (5.3, 6.2), (5.3, 17.8), (8, 17.8), (8, 20), (3, 20)),
                       rect(10.2, 5, 21, 7.6), rect(10.2, 10.7, 21, 13.3), rect(10.2, 16.4, 21, 19))
    # sort: a down arrow beside stepped bars
    I["IconSort"] = j(rect(4.9, 3, 7.5, 14.6), tri((2, 14.6), (10.4, 14.6), (6.2, 20.6)),
                      rect(12, 4, 21.5, 6.6), rect(12, 9.4, 19, 12), rect(12, 14.8, 16.4, 17.4))
    # details view: square unit tiles with a name line each
    dv = []
    for y in (3.5, 10, 16.5):
        dv += [crect(3, y, 7.6, y + 4.6, 0.8), rect(10, y + 1.1, 21, y + 3.5)]
    I["IconDetailsView"] = j(*dv)
    # grid view: four chamfered tiles
    I["IconGridView"] = j(crect(3, 3, 10.8, 10.8), crect(13.2, 3, 21, 10.8), crect(3, 13.2, 10.8, 21), crect(13.2, 13.2, 21, 21))
    # list view: four console readout lines
    I["IconListView"] = j(rect(3, 4, 21, 6.4), rect(3, 9.2, 21, 11.6), rect(3, 14.4, 21, 16.8), rect(3, 19.6, 15, 22))
    # update: a recycle arc with a hard arrowhead
    I["IconUpdate"] = j(arc_band(12, 12, 9.4, 6.8, -30, 245), tri((14.5, 2.2), (21.4, 3.6), (17.5, 9.6)))
    # explorer: a root tile with two branch tiles
    I["IconExplorer"] = j(crect(3, 2, 10, 9, 1), rect(5.4, 9, 7.6, 19.4), rect(7.6, 11.4, 12.6, 13.6), rect(7.6, 17.2, 12.6, 19.4),
                          crect(12.6, 9.8, 21, 15.2, 1), crect(12.6, 15.8, 21, 21, 1))
    # random: a chamfered die frame with three pips
    I["IconRandom"] = j(crect(3, 3, 21, 21, 2.4), crect(5.3, 5.3, 18.7, 18.7, 1.4),
                        rect(7, 7, 10, 10), rect(10.5, 10.5, 13.5, 13.5), rect(14, 14, 17, 17))
    # view random: a solid die with punched pips
    I["IconViewRandom"] = j(crect(3, 3, 21, 21, 2.4), rect(6.5, 6.5, 9.7, 9.7), rect(14.3, 6.5, 17.5, 9.7),
                            rect(10.4, 10.4, 13.6, 13.6), rect(6.5, 14.3, 9.7, 17.5), rect(14.3, 14.3, 17.5, 17.5))
    # filter: the funnel
    I["IconFilter"] = poly((3, 4), (21, 4), (14, 12.4), (14, 19.2), (10, 21.4), (10, 12.4))
    # notifications: the console alarm lamp on its housing
    I["IconNotifications"] = j(poly((7, 15), (7, 9.4), (9.4, 5), (14.6, 5), (17, 9.4), (17, 15)), rect(4, 16.4, 20, 19.2),
                               rect(10.6, 1.6, 13.4, 3.6), rect(9.5, 20.4, 14.5, 22.4))
    # main menu: the minimap tab's three peaks
    I["IconMainMenu"] = poly((2, 18), (6, 9), (9.2, 14.2), (12, 6), (14.8, 14.2), (18, 9), (22, 18))
    # library: three cartridges racked, the last one tipped
    I["IconLibrary"] = j(crect(2.5, 4, 7, 21, 0.8), crect(8.6, 6.5, 13.1, 21, 0.8),
                         poly(*rot([(15, 6.6), (19.5, 6.6), (19.5, 21), (15, 21)], 14, 17.2, 21)))
    # statistics: bars over a ground line, with a gap
    I["IconStatistics"] = j(rect(3, 12, 7, 18.4), rect(9, 6, 13, 18.4), rect(15, 9, 19, 18.4), rect(2, 20, 22, 22))
    I["IconWindowMinimize"] = rect(5, 16.6, 19, 19.2)
    I["IconWindowMaximize"] = j(crect(5, 5, 19, 19, 1.2), rect(7.2, 9, 16.8, 16.8))
    I["IconWindowRestore"] = j(crect(4, 8, 16, 20, 1), rect(6.2, 11.6, 13.8, 17.8),
                               poly((8, 4), (20, 4), (20, 16), (17.6, 16), (17.6, 6.4), (8, 6.4)))
    I["IconWindowClose"] = xcross(12, 12, 7, 1.45)
    I["IconDropDown"] = tri((4.5, 8.5), (19.5, 8.5), (12, 17))
    I["IconSubmenu"] = tri((8.5, 4.5), (17, 12), (8.5, 19.5))
    I["IconCheck"] = poly((2.8, 12.6), (5.4, 10), (9.4, 14), (18.6, 4.8), (21.2, 7.4), (9.4, 19.2))
    I["IconAdd"] = plus(12, 12, 8.5, 1.5)
    # edit: the SCV's repair tool, a chamfered stylus with a split tip
    stylus = rot([(4, 10.6), (16.2, 10.6), (16.2, 13.4), (4, 13.4)], -45)
    tip = rot([(17.4, 10.6), (21.6, 12), (17.4, 13.4)], -45)
    cap = rot([(1.2, 10.6), (2.8, 10.6), (2.8, 13.4), (1.2, 13.4)], -45)
    I["IconEdit"] = j(poly(*stylus), poly(*tip), poly(*cap), rect(3, 20, 12, 22))
    I["IconRemove"] = j(ring(12, 12, 10.2, 7.9), rect(7, 10.7, 17, 13.3))
    # options: the three command cells
    I["IconOptions"] = j(crect(2, 9.2, 7.6, 14.8, 0.9), crect(9.2, 9.2, 14.8, 14.8, 0.9), crect(16.4, 9.2, 22, 14.8, 0.9))
    # play: the Move ring with a wedge inside
    I["IconPlay"] = j(ring(), tri((9.4, 7.2), (17.4, 12), (9.4, 16.8)))
    I["IconInfo"] = j(ring(), rect(10.7, 6.2, 13.3, 8.8), rect(10.7, 10.4, 13.3, 17.8))
    I["IconDownload"] = j(rect(10.6, 2.5, 13.4, 11.5), tri((5.6, 11.5), (18.4, 11.5), (12, 17.6)), rect(3.5, 19.4, 20.5, 22))
    return I


def mark_path(cx=12, cy=12, ro=11, ri=8.3, talon=7.4, poly_ring=False):
    """Command ring whose inner edge grows three hooked talons pointing at the centre (one even-odd geometry)."""
    outer = poly(*[(cx + ro * math.cos(2 * math.pi * k / 180), cy + ro * math.sin(2 * math.pi * k / 180)) for k in range(180)]) if poly_ring else circle(cx, cy, ro)
    pts = []
    steps = 720
    centers = [-90, 30, 150]
    half = 14  # degrees of ring each talon takes at its base
    for i in range(steps):
        a = -90 + 360 * i / steps
        hit = None
        for c in centers:
            da = (a - c + 540) % 360 - 180
            if abs(da) <= half:
                hit = (c, da)
        if hit:
            c, da = hit
            u = 1 - abs(da) / half  # 0 at the base edges, 1 at the talon axis
            # hook: the tip is pushed clockwise, so the leading edge is concave
            skew = 0.35 * (da / half + 0.4)
            r = ri - talon * (u ** 2.2) * (1 - 0.25 * skew)
            a = a + 30 * u ** 2.4
        else:
            r = ri
        pts.append((cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))))
    return outer + " " + poly(*pts)


def drop_path():
    """The dropdown cap: the Move ring with a wedge pointing down."""
    return j(ring(), tri((7.2, 9.4), (16.8, 9.4), (12, 17.4)))


def xaml_block(I):
    lines = ["    <!-- ICONS:BEGIN (art/icons.py) -->"]
    for k, v in I.items():
        lines.append(f'    <Geometry x:Key="{k}">F0 {v}</Geometry>')
    lines.append(f'    <Geometry x:Key="LocalTrinaryMarkGeometry">F0 {mark_path()}</Geometry>')
    lines.append(f'    <Geometry x:Key="LocalTrinaryDropGeometry">F0 {drop_path()}</Geometry>')
    lines.append("    <!-- ICONS:END -->")
    return "\n".join(lines)


def symbol_block(I):
    lines = ["<!-- ICONS:BEGIN (art/icons.py) -->", '<svg width="0" height="0" style="position:absolute">']
    for k, v in I.items():
        lines.append(f'<symbol id="{k}" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{v}"/></symbol>')
    lines.append(f'<symbol id="LocalTrinaryMark" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{mark_path()}"/></symbol>')
    lines.append(f'<symbol id="LocalTrinaryDrop" viewBox="0 0 24 24"><path fill-rule="evenodd" d="{drop_path()}"/></symbol>')
    lines.append("</svg>")
    lines.append("<!-- ICONS:END -->")
    return "\n".join(lines)


def patch(path, block, pattern):
    if not path.exists():
        return
    text = path.read_text(encoding="utf-8")
    new, n = re.subn(pattern, lambda m: block, text, flags=re.S)
    if n:
        path.write_text(new, encoding="utf-8", newline="\n")
        print("patched", path.name)


def main():
    theme = Path(__file__).resolve().parent.parent
    I = icons()
    patch(theme / "src" / "Media.xaml", xaml_block(I), r"    <!-- ICONS:BEGIN.*?<!-- ICONS:END -->")
    for p in ("preview-details.html", "preview-settings.html"):
        patch(theme / "art" / p, symbol_block(I), r"<!-- ICONS:BEGIN.*?<!-- ICONS:END -->")
    (theme / "art" / "mark.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="512" height="512">'
        f'<path fill="#FF7A1A" fill-rule="evenodd" d="{mark_path(poly_ring=True)}"/></svg>\n', encoding="utf-8")
    import sys
    if len(sys.argv) > 2 and sys.argv[1] == "--sheet":
        cells = []
        for i, (k, v) in enumerate(list(I.items()) + [("Mark", mark_path())]):
            x, y = (i % 9) * 64, (i // 9) * 80
            cells.append(f'<g transform="translate({x + 8},{y + 8}) scale(2)"><rect width="24" height="24" fill="#080808"/>'
                         f'<path fill="#F4F442" fill-rule="evenodd" d="{v}"/></g>'
                         f'<g transform="translate({x + 8},{y + 60})"><rect width="16" height="16" fill="#1D1D25"/>'
                         f'<path transform="scale(0.6667)" fill="#CECEE5" fill-rule="evenodd" d="{v}"/></g>'
                         f'<text x="{x + 28}" y="{y + 72}" font-size="7" fill="#888">{k[4:] if k.startswith("Icon") else k}</text>')
        Path(sys.argv[2]).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="590" height="{80 * 4 + 20}" style="background:#222">'
                                     + "".join(cells) + "</svg>", encoding="utf-8")


if __name__ == "__main__":
    main()
