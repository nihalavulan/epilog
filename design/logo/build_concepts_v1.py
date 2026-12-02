"""Draws the Epilog logo concepts (black, no fonts). Usage: python3 build_concepts.py v1"""
import sys, math, pathlib
V = sys.argv[1] if len(sys.argv) > 1 else "v1"
OUT = pathlib.Path(__file__).parent / "concepts"
INK = "#111111"
f = lambda n: f"{n:.2f}".rstrip("0").rstrip(".")

def ell(cx, cy, rx, ry):
    return f"M{f(cx-rx)} {f(cy)}A{f(rx)} {f(ry)} 0 1 1 {f(cx+rx)} {f(cy)}A{f(rx)} {f(ry)} 0 1 1 {f(cx-rx)} {f(cy)}Z"

def book_e(cx, cy, R, thick, thin, bar, cut, bar_y=0):
    """Vertical-stress e. Outer circle R, inner ellipse (R-thick, R-thin).
    bar = crossbar height, cut = x offset of the vertical tail cut."""
    ix, iy = R - thick, R - thin
    t, b = bar_y - bar/2, bar_y + bar/2
    xo = lambda y: math.sqrt(R*R - y*y)
    xi = lambda y: ix*math.sqrt(1 - (y/iy)**2)
    yo = math.sqrt(R*R - cut*cut)
    yi = iy*math.sqrt(1 - (cut/ix)**2)
    P = lambda x, y: f"{f(cx+x)} {f(cy+y)}"
    outer = (f"M{P(xo(b), b)}H{f(cx-xi(b))}A{f(ix)} {f(iy)} 0 0 0 {P(cut, yi)}"
             f"V{f(cy+yo)}A{f(R)} {f(R)} 0 1 1 {P(xo(b), b)}Z")
    eye = f"M{P(-xi(t), t)}A{f(ix)} {f(iy)} 0 0 1 {P(xi(t), t)}Z"
    return outer + eye

def svg(name, w, body, title):
    (OUT / f"{name}-{V}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(w)} 256" width="{f(w)}" height="256" '
        f'role="img" aria-labelledby="title">\n  <title id="title">{title}</title>\n{body}\n</svg>\n')

path = lambda d, rule="evenodd": f'  <path fill="{INK}" fill-rule="{rule}" d="{d}"/>'
rect = lambda x, y, w, h: f"M{f(x)} {f(y)}H{f(x+w)}V{f(y+h)}H{f(x)}Z"

# ---------- A: End Mark ----------
A = [path(book_e(124, 128, 104, 40, 22, 20, 44)), path(rect(184, 188, 44, 44))]

# ---------- B: Settling Pages ----------
def leaf(y, a, h=36, x0=40, x1=220):
    c1, c2 = x0 + 60, x0 + 120
    return (f"M{x0} {y}C{c1} {y-a} {c2} {y-a} {x1} {y}V{y+h}"
            f"C{c2} {y+h-a} {c1} {y+h-a} {x0} {y+h}Z")
B = [path(rect(40, 56, 36, 172) + leaf(56, 44) + leaf(124, 22) + leaf(192, 0), "nonzero")]

# ---------- C: Open Book ----------
def open_book():
    cx, cy, R, r = 128, 128, 104, 70
    yl, dip, h = 114, 14, 28      # wing start, gutter dip, book thickness
    xi = lambda y: math.sqrt(r*r - (y-cy)**2)
    xo = lambda y: math.sqrt(R*R - (y-cy)**2)
    top_l, top_r = cx - xi(yl), cx + xi(yl)
    yb = yl + h
    bot_l, bot_r = cx - xi(yb), cx + xo(yb)
    ang = math.radians(45)
    tx, ty = math.cos(ang), math.sin(ang)
    eye = (f"M{f(top_l)} {yl}A{r} {r} 0 0 1 {f(top_r)} {yl}"
           f"C{f(top_r-20)} {yl-12} {cx+20} {yl-8} {cx} {yl+dip}"
           f"C{cx-20} {yl-8} {f(top_l+20)} {yl-12} {f(top_l)} {yl}Z")
    body = (f"M{f(bot_r)} {yb}H{f(cx+xi(yb))}C{f(cx+xi(yb)-20)} {yb-12} {cx+20} {yb-8} {cx} {yb+dip}"
            f"C{cx-20} {yb-8} {f(bot_l+20)} {yb-12} {f(bot_l)} {yb}"
            f"A{r} {r} 0 0 0 {f(cx+r*tx)} {f(cy+r*ty)}L{f(cx+R*tx)} {f(cy+R*ty)}"
            f"A{R} {R} 0 1 1 {f(bot_r)} {yb}Z")
    return body + eye
C = [path(open_book())]

# ---------- Wordmark: custom book serif, x-height 100, baseline y=170 ----------
BASE, XH, S, T = 170, 100, 18, 9        # baseline, x-height, stem, thin
TOP = BASE - XH
MID, RR = BASE - XH/2, XH/2 + 1.5       # round letters overshoot 1.5

def foot(x, y=BASE, l=12, r=12):        # flat slab foot with bracketed joins
    return (f"M{f(x-l)} {y}V{y-7}H{f(x-5)}Q{f(x)} {y-7} {f(x)} {y-13}H{f(x+S)}"
            f"Q{f(x+S)} {y-7} {f(x+S+5)} {y-7}H{f(x+S+r)}V{y}Z")
def flag(x, y):                         # angled entry serif at the top of a stem
    return f"M{f(x-13)} {y+9}L{f(x+S)} {y}V{y+22}H{f(x)}Q{f(x)} {y+15} {f(x-5)} {y+15}H{f(x-13)}Z"

def wordmark(x):
    parts = []
    # e
    parts.append(path(book_e(x+RR, MID, RR, S, T, 8, 33, -2)));            x += 2*RR + 22
    # p
    parts.append(path(flag(x, TOP-2) + rect(x, TOP+8, S, XH+34) + foot(x, BASE+46), "nonzero"))
    cx = x + 48
    parts.append(path(ell(cx, MID, RR, RR) + ell(cx, MID, RR-S, RR-T)));    x = cx + RR + 22
    # i
    parts.append(path(flag(x, TOP-2) + rect(x, TOP+8, S, XH-12) + foot(x), "nonzero"))
    parts.append(path(rect(x-1, TOP-36, S+2, S+2)));                        x += S + 34
    # l
    parts.append(path(flag(x, TOP-52) + rect(x, TOP-42, S, XH+38) + foot(x), "nonzero")); x += S + 20
    # o
    parts.append(path(ell(x+RR, MID, RR, RR) + ell(x+RR, MID, RR-S, RR-T))); x += 2*RR + 10
    # g (single storey)
    parts.append(path(ell(x+RR, MID, RR, RR) + ell(x+RR, MID, RR-S, RR-T)))
    gx = x + 2*RR - S + 3
    parts.append(path(f"M{f(gx)} {TOP}H{f(gx+S+10)}V{TOP+7}H{f(gx+S)}V{BASE+6}"
                      f"C{f(gx+S)} {BASE+36} {f(gx-14)} {BASE+48} {f(gx-42)} {BASE+48}"
                      f"C{f(gx-60)} {BASE+48} {f(gx-72)} {BASE+43} {f(gx-78)} {BASE+36}"
                      f"L{f(gx-70)} {BASE+25}C{f(gx-62)} {BASE+34} {f(gx-54)} {BASE+38} {f(gx-42)} {BASE+38}"
                      f"C{f(gx-16)} {BASE+38} {f(gx)} {BASE+28} {f(gx)} {BASE+4}Z"))
    return parts, gx + S + 10

for key, body, name in (("a-end-mark", A, "End Mark"), ("b-settling-pages", B, "Settling Pages"), ("c-open-book", C, "Open Book")):
    svg(f"{key}-symbol", 256, "\n".join(body), f"Epilog — {name}")
    wm, end = wordmark(296)
    svg(f"{key}-lockup", end + 24, "\n".join(body + wm), f"Epilog — {name} lockup")
wm, end = wordmark(24)
svg("wordmark", end + 24, "\n".join(wm), "Epilog wordmark")
