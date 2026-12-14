"""Promix LC logo, redrawn in the Promix Precast style.

Usage: python3 tools/make-logo.py public/assets/img path/to/montserrat-latin-800-normal.woff2
(needs fontTools + brotli; the font is @fontsource/montserrat on npm).

Mark: the Promix gear split by a diagonal laser cut. Upper-left half dark
(translucent on the green header panel), lower-right half white, a thin
tapered beam running through the kerf and out of the gear on both sides.
Wordmark: "PROMIX" over "LASER CUTTING", Montserrat ExtraBold converted to
outlines so the SVG renders the same everywhere without the web font.
"""
import math, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

OUT = sys.argv[1]
FONT = sys.argv[2]          # montserrat-latin-800-normal.woff2

CX = CY = 50.0
RO, RR, RH = 44.0, 33.0, 13.5
N = 8
HALF_ROOT, HALF_TIP = math.radians(15.5), math.radians(10.0)
CUT_DEG = 52.0
KERF = 4.2


def pt(r, a):
    return (CX + r * math.cos(a), CY - r * math.sin(a))


def f(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def gear_path():
    step = 2 * math.pi / N
    d = []
    for i in range(N):
        a = math.pi / 2 - i * step + step / 2   # flat top like the Precast gear
        p_root_l = pt(RR, a + HALF_ROOT)
        p_tip_l = pt(RO, a + HALF_TIP)
        p_tip_r = pt(RO, a - HALF_TIP)
        p_root_r = pt(RR, a - HALF_ROOT)
        if i == 0:
            d.append(f"M{f(p_root_l[0])} {f(p_root_l[1])}")
        else:
            d.append(f"A{f(RR)} {f(RR)} 0 0 1 {f(p_root_l[0])} {f(p_root_l[1])}")
        d.append(f"L{f(p_tip_l[0])} {f(p_tip_l[1])}")
        d.append(f"A{f(RO)} {f(RO)} 0 0 1 {f(p_tip_r[0])} {f(p_tip_r[1])}")
        d.append(f"L{f(p_root_r[0])} {f(p_root_r[1])}")
    first = pt(RR, math.pi / 2 + step / 2 + HALF_ROOT)
    d.append(f"A{f(RR)} {f(RR)} 0 0 1 {f(first[0])} {f(first[1])}Z")
    d.append(f"M{f(CX + RH)} {f(CY)}A{f(RH)} {f(RH)} 0 1 0 {f(CX - RH)} {f(CY)}A{f(RH)} {f(RH)} 0 1 0 {f(CX + RH)} {f(CY)}Z")
    return "".join(d)


def axes():
    t = math.radians(CUT_DEG)
    ux, uy = math.cos(t), -math.sin(t)     # along the cut, svg coords (towards top-right)
    nx, ny = -uy, ux                        # normal
    return ux, uy, nx, ny


def half_plane(side):
    ux, uy, nx, ny = axes()
    if side < 0:
        nx, ny = -nx, -ny
    o, L = KERF / 2, 200
    ax, ay = CX + nx * o - ux * L, CY + ny * o - uy * L
    bx, by = CX + nx * o + ux * L, CY + ny * o + uy * L
    return f"M{f(ax)} {f(ay)}L{f(bx)} {f(by)}L{f(bx + nx * L)} {f(by + ny * L)}L{f(ax + nx * L)} {f(ay + ny * L)}Z"


def beam():
    """Thin tapered beam: widest at the gear's top-right edge, needle tips out."""
    ux, uy, nx, ny = axes()
    top = (CX + ux * 60, CY + uy * 60)
    mid = (CX + ux * 30, CY + uy * 30)
    bot = (CX - ux * 62, CY - uy * 62)
    w = KERF * 0.30
    return (f"M{f(top[0])} {f(top[1])}"
            f"L{f(mid[0] + nx * w)} {f(mid[1] + ny * w)}"
            f"L{f(bot[0])} {f(bot[1])}"
            f"L{f(mid[0] - nx * w)} {f(mid[1] - ny * w)}Z")


class Text:
    def __init__(self, path):
        self.font = TTFont(path)
        self.gs = self.font.getGlyphSet()
        self.cmap = self.font.getBestCmap()
        self.upm = self.font["head"].unitsPerEm
        self.hmtx = self.font["hmtx"]
        self.cap = self.font["OS/2"].sCapHeight / self.upm

    def width(self, text, size, tracking):
        w = sum(self.hmtx[self.cmap[ord(c)]][0] for c in text) * size / self.upm
        return w + tracking * (len(text) - 1)

    def path(self, text, x, y, size, tracking=0.0):
        scale = size / self.upm
        out, pen_x = [], x
        for ch in text:
            g = self.cmap[ord(ch)]
            pen = SVGPathPen(self.gs)
            self.gs[g].draw(TransformPen(pen, (scale, 0, 0, -scale, pen_x, y)))
            out.append(pen.getCommands())
            pen_x += self.hmtx[g][0] * scale + tracking
        return " ".join(out)

    def ink(self, text, x, y, size, tracking=0.0):
        """Real ink bounds (left/right side bearings matter for alignment)."""
        scale = size / self.upm
        pen_x, xs = x, []
        for ch in text:
            g = self.cmap[ord(ch)]
            bp = BoundsPen(self.gs)
            self.gs[g].draw(bp)
            if bp.bounds:
                xs += [pen_x + bp.bounds[0] * scale, pen_x + bp.bounds[2] * scale]
            pen_x += self.hmtx[g][0] * scale + tracking
        return min(xs), max(xs)


T = Text(FONT)
S1 = 50.0                         # PROMIX size
TR1 = 0.4
X0 = 112.0
w1 = T.width("PROMIX", S1, TR1)
l1, r1 = T.ink("PROMIX", X0, 0, S1, TR1)
# LASER CUTTING: same ink width as PROMIX
TR2 = 1.6
lo, hi = 5.0, 40.0
for _ in range(60):
    s = (lo + hi) / 2
    a, b = T.ink("LASER CUTTING", 0, 0, s, TR2)
    if b - a > r1 - l1: hi = s
    else: lo = s
S2 = lo
a2, b2 = T.ink("LASER CUTTING", 0, 0, S2, TR2)
X2 = l1 - a2
cap1, cap2 = T.cap * S1, T.cap * S2
GAP = 7.0
block = cap1 + GAP + cap2
top = CY - block / 2
Y1 = top + cap1
Y2 = Y1 + GAP + cap2
W = r1 + 4

word1 = T.path("PROMIX", X0, Y1, S1, TR1)
word2 = T.path("LASER CUTTING", X2, Y2, S2, TR2)


def mark(dark, dark_op, light, beam_fill, beam_op=1.0, pid="m"):
    g = gear_path()
    op = f' fill-opacity="{dark_op}"' if dark_op < 1 else ""
    bop = f' fill-opacity="{beam_op}"' if beam_op < 1 else ""
    return (f'<defs><clipPath id="{pid}-a"><path d="{half_plane(+1)}"/></clipPath>'
            f'<clipPath id="{pid}-b"><path d="{half_plane(-1)}"/></clipPath></defs>\n'
            f'  <path d="{g}" fill="{dark}"{op} fill-rule="evenodd" clip-path="url(#{pid}-b)"/>\n'
            f'  <path d="{g}" fill="{light}" fill-rule="evenodd" clip-path="url(#{pid}-a)"/>\n'
            f'  <path d="{beam()}" fill="{beam_fill}"{bop}/>')


def write(name, body, vb, label="Promix LC — Laser Cutting"):
    with open(f"{OUT}/{name}", "w") as fh:
        fh.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{label}">\n  {body}\n</svg>\n')


VB = f"-4 -8 {f(W + 8)} 116"

# 1) on the green header panel (Precast: dark-translucent + white on orange)
write("logo-promix-lc.svg",
      mark("#000", 0.5, "#FFFFFF", "#FFFFFF", pid="h") +
      f'\n  <path d="{word1}" fill="#FFFFFF"/>\n  <path d="{word2}" fill="#000" fill-opacity="0.5"/>', VB)

# 2) on the anthracite footer / dark hero
write("logo-promix-lc-dark.svg",
      mark("#2DB872", 1, "#FFFFFF", "#FFFFFF", pid="d") +
      f'\n  <path d="{word1}" fill="#FFFFFF"/>\n  <path d="{word2}" fill="#2DB872"/>', VB)

# 3) on white (documents, e-mails, 404)
write("logo-promix-lc-light.svg",
      mark("#13683F", 1, "#1F1F1F", "#2DB872", pid="l") +
      f'\n  <path d="{word1}" fill="#1F1F1F"/>\n  <path d="{word2}" fill="#13683F"/>', VB)

# 4) mark alone + favicon (green tile, like the header panel)
write("logo-mark.svg", mark("#13683F", 1, "#1F1F1F", "#2DB872", pid="k"), "-8 -8 116 116", "Promix LC")
write("favicon.svg",
      '<rect x="-8" y="-8" width="116" height="116" rx="24" fill="#13683F"/>\n  ' +
      mark("#000", 0.45, "#FFFFFF", "#FFFFFF", pid="f"), "-8 -8 116 116", "Promix LC")
print("ok", f(W), "S2", round(S2, 2), "Y1", round(Y1, 1), "Y2", round(Y2, 1))
