"""Builds the Coinhop Block fonts: chunky all-caps lettering made from Nunito Black (SIL OFL 1.1).

  python src/themes/Coinhop/art/font.py      (Windows; needs fontTools and pwsh)

Block      straight capitals for headings, tabs and Play
Block Back black outline with a dropped side, drawn under the title
Block 1-4  the title letters, tilted; each file holds a quarter of the alphabet and leaves the rest blank, so four
           stacked TextBlocks paint each letter in its own color. All fonts share advance widths, so layouts match.
"""
import json, os, re, subprocess, sys, tempfile
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "../../Rumpus/src/Typography/Nunito-Black.ttf")
OUT = os.path.join(HERE, "../src/Typography")
PAD = 34                                   # extra advance so the outlines of two letters touch, not overlap
TILT = [(-4, 6), (3, -10), (-2, -4), (4, 8), (-3, -8), (2, 4)]
# Letters that often stand next to each other get different colors
LAYERS = {1: "AIRKPYX28", 2: "ESGWJ059Q", 3: "TOHBVZ147", 4: "NLDCUMF36"}

src = TTFont(SRC); cmap = src.getBestCmap()
upper = {c: (ord(chr(c).upper()) if len(chr(c).upper()) == 1 and ord(chr(c).upper()) in cmap else c) for c in cmap}
codes = sorted(set(upper.values()))
base = lambda c: __import__("unicodedata").normalize("NFD", chr(c))[0]
layer = {c: next((k for k, v in LAYERS.items() if base(c) in v), c % 4 + 1) for c in codes}

tmp = tempfile.mkdtemp()
with open(os.path.join(tmp, "c.txt"), "w") as f:
    for c in codes:
        a, d = TILT[ord(base(c)) % len(TILT)] if chr(c).isalnum() else (0, 0)
        f.write(f"{c} {a} {d}\n")
subprocess.run(["pwsh", "-NoProfile", "-STA", "-File", os.path.join(HERE, "font-outline.ps1"), os.path.abspath(SRC),
                os.path.join(tmp, "c.txt"), os.path.join(tmp, "o.json")], check=True)
data = json.load(open(os.path.join(tmp, "o.json"), encoding="utf-8"))
hhea = src["hhea"]; k = 1000 / src["head"].unitsPerEm


def glyph(path):
    pen = TTGlyphPen(None)
    if path:
        fill = re.match(r"F[01]", path)
        parse_path(path[2:] if fill else path, TransformPen(Cu2QuPen(pen, 0.8, reverse_direction=False), (1, 0, 0, -1, PAD / 2, 0)))
    return pen.glyph()


def build(family, file, pick):
    names = [".notdef"] + [f"u{c:04X}" for c in codes if str(c) in data]
    glyphs = {".notdef": TTGlyphPen(None).glyph()}; metrics = {".notdef": (500, 0)}
    for c in codes:
        if str(c) not in data: continue
        g = data[str(c)]; n = f"u{c:04X}"
        glyphs[n] = glyph(pick(c, g)); metrics[n] = (round(g["adv"] + (PAD if g["flat"] else 0)), 0)
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(names)
    fb.setupCharacterMap({c: f"u{u:04X}" for c, u in upper.items() if str(u) in data})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (w, getattr(fb.font["glyf"][n], "xMin", 0) or 0) for n, (w, _) in metrics.items()})
    asc, desc = round(hhea.ascent * k), round(hhea.descent * k)
    fb.setupHorizontalHeader(ascent=asc, descent=desc)
    fb.setupNameTable({"familyName": family, "styleName": "Regular", "fullName": family, "psName": family.replace(" ", ""),
                       "copyright": "Coinhop Block, derived from Nunito. Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito)",
                       "licenseDescription": "This Font Software is licensed under the SIL Open Font License, Version 1.1."})
    fb.setupOS2(sTypoAscender=asc, sTypoDescender=desc, usWinAscent=asc, usWinDescent=-desc, usWeightClass=400)
    fb.setupPost()
    fb.save(os.path.join(OUT, file)); print(file, os.path.getsize(os.path.join(OUT, file)))


build("Coinhop Block", "CoinhopBlock.ttf", lambda c, g: g["flat"])
build("Coinhop Block Back", "CoinhopBlock-Back.ttf", lambda c, g: g["back"])
for i in LAYERS:
    build(f"Coinhop Block {i}", f"CoinhopBlock-{i}.ttf", lambda c, g, i=i: g["tum"] if layer[c] == i else "")
