"""Draws the final Epilog logo files. Colours and name come from brand.json only.
Usage: python3 build_artwork.py"""
import json, math, pathlib
HERE = pathlib.Path(__file__).resolve().parent
BRAND = json.loads((HERE / "brand.json").read_text())
C, NAME = BRAND["colors"], BRAND["name"]

BASE, XH, ASC, DESC = 170, 100, 148, 46          # baseline, x-height, ascender, descender
TOP, MID, R = BASE - XH, BASE - XH/2, XH/2 + 1.5  # round letters overshoot by 1.5
CELL = 106                                       # width of every monospace letter
f = lambda n: f"{n:.2f}".rstrip("0").rstrip(".") if "." in f"{n:.2f}" else f"{n:.2f}"

class Pen:
    """Writes path data at its final size and position, so files need no transforms."""
    def __init__(self, k=1, dx=0, dy=0): self.k, self.dx, self.dy = k, dx, dy
    def X(self, x): return f(x*self.k + self.dx)
    def Y(self, y): return f(y*self.k + self.dy)
    def P(self, x, y): return f"{self.X(x)} {self.Y(y)}"
    def A(self, rx, ry, big, sweep, x, y): return f"A{f(rx*self.k)} {f(ry*self.k)} 0 {big} {sweep} {self.P(x, y)}"
    def circ(self, cx, cy, r):
        return f"M{self.P(cx-r, cy)}{self.A(r, r, 1, 1, cx+r, cy)}{self.A(r, r, 1, 1, cx-r, cy)}Z"
    def rect(self, x, y, w, h): return f"M{self.P(x, y)}H{self.X(x+w)}V{self.Y(y+h)}H{self.X(x)}Z"
    def rrect(self, x, y, w, h, r):
        return (f"M{self.P(x+r, y)}H{self.X(x+w-r)}{self.A(r, r, 0, 1, x+w, y+r)}V{self.Y(y+h-r)}"
                f"{self.A(r, r, 0, 1, x+w-r, y+h)}H{self.X(x+r)}{self.A(r, r, 0, 1, x, y+h-r)}"
                f"V{self.Y(y+r)}{self.A(r, r, 0, 1, x+r, y)}Z")

# ---- one path per letter
def e(p, x, t):
    cx, h, ri = x + R, t*.88, R - t
    d = math.sqrt(.5)                            # exact 45 degree tail cut
    xo, xi = math.sqrt(R*R - h*h/4), math.sqrt(ri*ri - h*h/4)
    return (f"M{p.P(cx+xo, MID+h/2)}H{p.X(cx-xi)}{p.A(ri, ri, 0, 0, cx+ri*d, MID+ri*d)}"
            f"L{p.P(cx+R*d, MID+R*d)}{p.A(R, R, 1, 1, cx+xo, MID+h/2)}Z"
            f"M{p.P(cx-xi, MID-h/2)}{p.A(ri, ri, 0, 1, cx+xi, MID-h/2)}Z")

def p_(p, x, t):
    cx = x + 1 + R
    dy = math.sqrt(R*R - (cx - x - t)**2)        # where the bowl meets the stem
    return (f"M{p.P(x, TOP)}H{p.X(x+t)}V{p.Y(MID-dy)}{p.A(R, R, 1, 1, x+t, MID+dy)}"
            f"V{p.Y(BASE+DESC)}H{p.X(x)}Z" + p.circ(cx, MID, R-t))

def i(p, x, t): return p.rect(x, TOP, t, XH) + p.circ(x+t/2, TOP-27, t*.64)

def l(p, x, t):                                  # x = left edge of the foot
    h, w = t*.92, CELL - 16
    s = x + (w-t)/2
    return (f"M{p.P(x+4, BASE-ASC)}H{p.X(s+t)}V{p.Y(BASE-h)}H{p.X(x+w)}V{p.Y(BASE)}H{p.X(x)}"
            f"V{p.Y(BASE-h)}H{p.X(s)}V{p.Y(BASE-ASC+h)}H{p.X(x+4)}Z")

BW, BR = CELL - 20, 43
def counter(p, x, t):
    h = t*.92
    return p.rrect(x+t, TOP-1.5+h, BW-2*t, XH+3-2*h, BR-t)
def o(p, x, t): return p.rrect(x, TOP-1.5, BW, XH+3, BR) + counter(p, x, t)

def g(p, x, t):
    h, xr, hr, y = t*.92, x + BW, 38, BASE + 8
    up, lo = TOP - 1.5 + BR, BASE + 1.5 - BR     # centres of the bowl's round ends
    dy = math.sqrt(BR*BR - (BW - t - BR)**2)
    return (f"M{p.P(xr, TOP)}V{p.Y(y)}{p.A(hr, hr, 0, 1, xr-hr, y+hr)}H{p.X(x+10)}V{p.Y(y+hr-h)}"
            f"H{p.X(xr-hr)}{p.A(hr-t, hr-h, 0, 0, xr-t, y)}V{p.Y(lo+dy)}{p.A(BR, BR, 0, 1, x, lo)}"
            f"V{p.Y(up)}{p.A(BR, BR, 0, 1, xr-t, up-dy)}V{p.Y(TOP)}Z" + counter(p, x, t))

# ---- layouts: list of (letter, x, role)
def word_layout(t=20):
    xp = 2*R + 24; xi = xp + 2*R + 23; xl = xi + 20 + 20 + 8   # positions stay fixed if t is thinned
    xo = xl - 8 + CELL + 10
    items = [(e, 0, "epi"), (p_, xp, "epi"), (i, xi, "epi"), (l, xl, "log"), (o, xo, "log"), (g, xo+CELL, "log")]
    return items, xo + CELL + BW, BASE - ASC, BASE + DESC       # items, width, top, bottom
def el_layout(t=24): return [(e, 0, "epi"), (l, 2*R+18, "log")], 2*R+18+CELL-16, BASE-ASC, BASE+1.5
def e_layout(t=25):  return [(e, 0, "epi")], 2*R, TOP-1.5, BASE+1.5

def paths(layout, t, colours, box=None, size=1, pad=24):
    items, w, top, bot = layout(t)
    if box:
        k = size*box / max(w, bot-top)
        pen = Pen(k, box/2 - k*w/2, box/2 - k*(top+bot)/2)
        W = H = box
    else:
        pen, W, H = Pen(1, pad, pad-top), w + 2*pad, bot - top + 2*pad
    body = "\n".join(f'  <path fill="{colours[r]}" fill-rule="evenodd" d="{fn(pen, x, t)}"/>' for fn, x, r in items)
    return body, W, H

def save(rel, body, W, H, title):
    out = HERE / rel; out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(W)} {f(H)}" width="{f(W)}" height="{f(H)}" '
                   f'role="img" aria-labelledby="title">\n  <title id="title">{title}</title>\n{body}\n</svg>\n')

one = lambda c: {"epi": c, "log": c}
SCHEMES = {                                       # name: (colours, weight change for light-on-dark)
    "color":    ({"epi": C["ink"], "log": C["indigo"]}, 0),
    "on-dark":  ({"epi": C["paper"], "log": C["indigoLight"]}, -.8),
    "paper":    (one(C["paper"]), -.8),
    "indigo":   (one(C["indigo"]), 0),
    "black":    (one(C["black"]), 0),
    "white":    (one(C["white"]), -.8)}

if __name__ == "__main__":
    for n, (cols, dt) in SCHEMES.items():
        save(f"wordmark/epilog-wordmark-{n}.svg", *paths(word_layout, 20+dt, cols), f"{NAME} logo")
        save(f"icon/epilog-icon-{n}.svg", *paths(el_layout, 24+dt, cols, 256, .84), f"{NAME} icon")
        save(f"icon/epilog-icon-small-{n}.svg", *paths(e_layout, 25+dt, cols, 256, .84), f"{NAME} small icon")
    paper = one(C["paper"])
    round_tile = f'  <rect width="256" height="256" rx="56" fill="{C["indigo"]}"/>\n'
    full_tile = f'  <rect width="256" height="256" fill="{C["indigo"]}"/>\n'
    def tile(rel, bg, layout, t, size, title):
        body, W, H = paths(layout, t, paper, 256, size); save(rel, bg + body, W, H, title)
    tile("icon/epilog-app-icon.svg", round_tile, el_layout, 24, .70, f"{NAME} app icon")
    tile("icon/epilog-profile.svg", full_tile, el_layout, 24, .60, f"{NAME} profile picture")
    tile("web/favicon.svg", round_tile, e_layout, 25, .64, f"{NAME} favicon")
    tile("web/src/app-icon-square.svg", full_tile, el_layout, 24, .68, f"{NAME} app icon, full square")
    tile("web/src/maskable.svg", full_tile, el_layout, 24, .56, f"{NAME} maskable icon")
