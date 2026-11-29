"""Crossbar UI icons: XMB-style white silhouettes (bold, rounded, filled), written into src/Media.xaml between the
ICONS:BEGIN / ICONS:END markers, plus art/mark.svg (the asymmetric cross). 24x24 canvas, nonzero fill (F1) so
overlapping parts merge; holes are cut with explicit even-odd geometry where needed.

    python art/icons.py
"""
from __future__ import annotations

import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "src" / "Media.xaml"


def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return (f"M{f(x + r)},{f(y)} H{f(x + w - r)} A{f(r)},{f(r)} 0 0 1 {f(x + w)},{f(y + r)} V{f(y + h - r)} "
            f"A{f(r)},{f(r)} 0 0 1 {f(x + w - r)},{f(y + h)} H{f(x + r)} A{f(r)},{f(r)} 0 0 1 {f(x)},{f(y + h - r)} "
            f"V{f(y + r)} A{f(r)},{f(r)} 0 0 1 {f(x + r)},{f(y)} Z")


def circle(cx, cy, r, ccw=False):
    sweep = 0 if ccw else 1
    return (f"M{f(cx)},{f(cy - r)} A{f(r)},{f(r)} 0 1 {sweep} {f(cx)},{f(cy + r)} "
            f"A{f(r)},{f(r)} 0 1 {sweep} {f(cx)},{f(cy - r)} Z")


def ring(cx, cy, r_out, r_in):
    # outer clockwise, inner counter-clockwise: a hole under nonzero fill
    return circle(cx, cy, r_out) + " " + circle(cx, cy, r_in, ccw=True)


def poly(*pts):
    return "M" + " L".join(f"{f(x)},{f(y)}" for x, y in pts) + " Z"


def bar(x1, y1, x2, y2, w):
    """A round-capped stroke from (x1,y1) to (x2,y2) as a filled outline."""
    a = math.atan2(y2 - y1, x2 - x1)
    nx, ny = -math.sin(a) * w / 2, math.cos(a) * w / 2
    r = w / 2
    return (f"M{f(x1 + nx)},{f(y1 + ny)} L{f(x2 + nx)},{f(y2 + ny)} A{f(r)},{f(r)} 0 0 0 {f(x2 - nx)},{f(y2 - ny)} "
            f"L{f(x1 - nx)},{f(y1 - ny)} A{f(r)},{f(r)} 0 0 0 {f(x1 + nx)},{f(y1 + ny)} Z")


def hole_rrect(x, y, w, h, r):
    """Counter-clockwise rounded rect: a hole under nonzero fill."""
    r = min(r, w / 2, h / 2)
    return (f"M{f(x + r)},{f(y)} A{f(r)},{f(r)} 0 0 0 {f(x)},{f(y + r)} V{f(y + h - r)} A{f(r)},{f(r)} 0 0 0 {f(x + r)},{f(y + h)} "
            f"H{f(x + w - r)} A{f(r)},{f(r)} 0 0 0 {f(x + w)},{f(y + h - r)} V{f(y + r)} A{f(r)},{f(r)} 0 0 0 {f(x + w - r)},{f(y)} Z")


def j(*parts):
    return "F1 " + " ".join(parts)


ICONS = {
    # toolbar: the XMB's chunky rounded glyphs
    "IconSearch": j(ring(10.2, 10.2, 7.4, 4.6), bar(15.6, 15.6, 20.6, 20.6, 3.0)),
    "IconClear": j(bar(6, 6, 18, 18, 2.8), bar(18, 6, 6, 18, 2.8)),
    "IconViewSettings": j(rrect(3, 5.6, 18, 1.8, .9), rrect(3, 11.1, 18, 1.8, .9), rrect(3, 16.6, 18, 1.8, .9),
                          circle(8, 6.5, 2.6), circle(15.6, 12, 2.6), circle(10.2, 17.5, 2.6)),
    "IconFilterPresets": j(poly((2.5, 4), (17.5, 4), (11.8, 10.6), (11.8, 15.4), (8.2, 17.2), (8.2, 10.6)),
                           rrect(14, 13.4, 7.5, 2, 1), rrect(14, 17.6, 7.5, 2, 1)),
    "IconFilter": j(rrect(2.5, 3.5, 19, 3, 1.5), poly((4, 6), (20, 6), (14, 13), (14, 20), (10, 21.5), (10, 13))),
    "IconGroup": j(rrect(3, 3, 18, 8, 2), rrect(3, 13, 18, 8, 2), hole_rrect(5.4, 15.4, 13.2, 3.2, 1)),
    "IconSort": j(rrect(2.5, 4.4, 10.5, 2.3, 1.15), rrect(2.5, 10, 8, 2.3, 1.15), rrect(2.5, 15.6, 5.5, 2.3, 1.15),
                  rrect(16, 3.5, 2.4, 12, 1.2), poly((12.6, 13.6), (21.8, 13.6), (17.2, 19.8))),
    "IconDetailsView": j(rrect(2.5, 3, 7, 18, 1.6), rrect(11.5, 3.6, 10, 2.6, 1.3), rrect(11.5, 10.7, 10, 2.6, 1.3),
                         rrect(11.5, 17.8, 10, 2.6, 1.3)),
    "IconGridView": j(rrect(2.5, 2.5, 8.6, 8.6, 2), rrect(12.9, 2.5, 8.6, 8.6, 2), rrect(2.5, 12.9, 8.6, 8.6, 2),
                      rrect(12.9, 12.9, 8.6, 8.6, 2)),
    "IconListView": j(circle(4.2, 5.5, 1.7), circle(4.2, 12, 1.7), circle(4.2, 18.5, 1.7),
                      rrect(8, 4.2, 13.5, 2.6, 1.3), rrect(8, 10.7, 13.5, 2.6, 1.3), rrect(8, 17.2, 13.5, 2.6, 1.3)),
    "IconUpdate": j(ring(12, 12, 8.6, 6), poly((12, 0.6), (17.2, 3.4), (12, 6.3))),
    "IconExplorer": j(rrect(2.5, 4, 19, 16, 2.4), hole_rrect(4.8, 6.3, 5.2, 11.4, 1.2), hole_rrect(11.8, 6.3, 7.4, 11.4, 1.2)),
    "IconRandom": j(rrect(3, 3, 18, 18, 4), hole_rrect(5.4, 5.4, 13.2, 13.2, 2.4),
                    circle(8.7, 8.7, 1.7), circle(15.3, 8.7, 1.7), circle(12, 12, 1.7), circle(8.7, 15.3, 1.7), circle(15.3, 15.3, 1.7)),
    "IconViewRandom": j(rrect(3, 3, 18, 18, 4), hole_rrect(5.4, 5.4, 13.2, 13.2, 2.4),
                        circle(8.7, 8.7, 1.7), circle(15.3, 15.3, 1.7), circle(12, 12, 1.7)),
    "IconNotifications": j("M12,2.4 C8.3,2.4 5.6,5.2 5.6,8.9 V13.6 L3.6,16.6 A1,1 0 0 0 4.4,18.2 H19.6 A1,1 0 0 0 20.4,16.6 L18.4,13.6 V8.9 C18.4,5.2 15.7,2.4 12,2.4 Z",
                           "M9.2,19.4 H14.8 A2.8,2.8 0 0 1 9.2,19.4 Z"),
    "IconMainMenu": j(rrect(1, 8.2, 22, 2.2, 1.1), rrect(7.9, 1, 2.2, 22, 1.1), circle(9, 9.3, 3.6), circle(16, 9.3, 1.9),
                      circle(21, 9.3, 1.6), circle(9, 16.4, 1.9), circle(9, 21.2, 1.6)),
    # Library: a pad silhouette, the XMB's Game category
    "IconLibrary": j("M6.4,6.5 H17.6 C20,6.5 21.4,8.2 21.9,10.4 L22.9,15.6 C23.4,18.2 20.8,19.9 18.8,18.2 L16.2,15.9 H7.8 L5.2,18.2 C3.2,19.9 .6,18.2 1.1,15.6 L2.1,10.4 C2.6,8.2 4,6.5 6.4,6.5 Z",
                     hole_rrect(5.4, 8.9, 1.6, 4.8, .5), hole_rrect(3.8, 10.5, 4.8, 1.6, .5),
                     circle(16.6, 10.2, 1.1, ccw=True), circle(18.9, 12.4, 1.1, ccw=True)),
    "IconStatistics": j(rrect(3, 18.6, 18, 2.4, 1.2), rrect(4, 11, 4, 6.4, 1.4), rrect(10, 6, 4, 11.4, 1.4), rrect(16, 2.6, 4, 14.8, 1.4)),
    # window buttons stay thin (the XMB has none; Playnite needs them)
    "IconWindowMinimize": j(rrect(5, 11.2, 14, 1.6, .8)),
    "IconWindowMaximize": j(rrect(5, 5, 14, 14, 2), hole_rrect(6.6, 6.6, 10.8, 10.8, 1)),
    "IconWindowRestore": j(rrect(8, 4.5, 11.5, 11.5, 2), hole_rrect(9.6, 6.1, 8.3, 8.3, 1), rrect(4.5, 8, 11.5, 11.5, 2),
                           hole_rrect(6.1, 9.6, 8.3, 8.3, 1)),
    "IconWindowClose": j(bar(6, 6, 18, 18, 1.7), bar(18, 6, 6, 18, 1.7)),
    "IconDropDown": j("M5.2,8 H18.8 A1,1 0 0 1 19.6,9.6 L12.8,17 A1.1,1.1 0 0 1 11.2,17 L4.4,9.6 A1,1 0 0 1 5.2,8 Z"),
    "IconSubmenu": j("M8,4.6 L17.4,11.2 A1,1 0 0 1 17.4,12.8 L8,19.4 A1,1 0 0 1 6.4,18.6 V5.4 A1,1 0 0 1 8,4.6 Z"),
    "IconCheck": j(bar(4.6, 12.6, 9.6, 17.4, 3), bar(9.6, 17.4, 19.6, 6.8, 3)),
    "IconAdd": j(rrect(10.6, 3, 2.8, 18, 1.4), rrect(3, 10.6, 18, 2.8, 1.4)),
    "IconEdit": j(poly((3.4, 16.4), (14.8, 5), (19, 9.2), (7.6, 20.6), (3, 21)), "M16.2,3.6 L17.4,2.4 A1.4,1.4 0 0 1 19.4,2.4 L21.6,4.6 A1.4,1.4 0 0 1 21.6,6.6 L20.4,7.8 Z"),
    "IconRemove": j(rrect(3.5, 4.8, 17, 2.6, 1.3), rrect(9, 2.4, 6, 3, 1.2), "M5.6,8.8 H18.4 L17.4,20 A1.8,1.8 0 0 1 15.6,21.6 H8.4 A1.8,1.8 0 0 1 6.6,20 Z",
                    hole_rrect(9.2, 11, 1.8, 7.6, .9), hole_rrect(13, 11, 1.8, 7.6, .9)),
    "IconOptions": j(circle(4.5, 12, 2.3), circle(12, 12, 2.3), circle(19.5, 12, 2.3)),
    "IconPlay": j("M7.2,3.6 L20,11 A1.15,1.15 0 0 1 20,13 L7.2,20.4 A1.2,1.2 0 0 1 5.4,19.4 V4.6 A1.2,1.2 0 0 1 7.2,3.6 Z"),
    "IconInfo": j(circle(12, 5.6, 2.1), rrect(10.3, 9.4, 3.4, 11.6, 1.7)),
    "IconDownload": j(rrect(10.6, 2.6, 2.8, 10, 1.4), poly((6.4, 10.4), (17.6, 10.4), (12, 16.6)), rrect(3.5, 18.6, 17, 2.6, 1.3)),
}


def mark_svg():
    """The asymmetric cross on a 64 canvas (filled only: the tile rasterizer ignores strokes)."""
    s = 64 / 26
    parts = [
        rrect(1 * s, 8.7 * s, 24 * s, 1.6 * s, .8 * s), rrect(8.2 * s, 1 * s, 1.6 * s, 24 * s, .8 * s),
        circle(16.5 * s, 9.5 * s, 1.9 * s), circle(22.5 * s, 9.5 * s, 1.6 * s),
        circle(9 * s, 17 * s, 1.9 * s), circle(9 * s, 22.6 * s, 1.6 * s), circle(9 * s, 9.5 * s, 3.9 * s),
    ]
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n'
            f'  <path fill="#FFFFFF" fill-rule="nonzero" d="{" ".join(parts)}"/>\n</svg>\n')


def main():
    xaml = MEDIA.read_text(encoding="utf-8")
    lines = [f'    <Geometry x:Key="{k}">{v}</Geometry>' for k, v in ICONS.items()]
    block = "    <!-- ICONS:BEGIN (art/icons.py) -->\n" + "\n".join(lines) + "\n    <!-- ICONS:END -->"
    xaml, n = re.subn(r"    <!-- ICONS:BEGIN.*?ICONS:END -->", lambda m: block, xaml, flags=re.S)
    if n != 1:
        raise SystemExit("ICONS markers not found in Media.xaml")
    MEDIA.write_text(xaml, encoding="utf-8")
    (ROOT / "art" / "mark.svg").write_text(mark_svg(), encoding="utf-8")
    print(f"{len(ICONS)} icons written; art/mark.svg written")


if __name__ == "__main__":
    main()
