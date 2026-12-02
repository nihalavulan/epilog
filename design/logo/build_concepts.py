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
A = [path(book_e(128, 128, 104, 40, 22, 20, 42)), path(rect(188, 188, 44, 44))]

# ---------- B: Settling Pages ----------
# Leaves leave the spine flat, then lift. Lift 44 -> 22 -> 0: the last page has settled.
def leaf(y, a, h=36, x0=36, x1=220):
    c1, c2 = x0 + 100, x0 + 136
    return (f"M{x0} {y}H{x0+36}C{c1} {y} {c2} {f(y-a*.45)} {x1} {y-a}V{y-a+h}"
            f"C{c2} {f(y+h-a*.45)} {c1} {y+h} {x0+36} {y+h}H{x0}Z")
B = [path(rect(36, 72, 36, 152) + leaf(72, 44) + leaf(130, 22) + leaf(188, 0), "nonzero")]

# ---------- Wordmark: custom book serif, x-height 100, baseline y=170 ----------
BASE, XH, S, T = 170, 100, 18, 9        # baseline, x-height, stem, thin
TOP = BASE - XH
MID, RR = BASE - XH/2, XH/2 + 1.5       # round letters overshoot 1.5

def foot(x, y=BASE, l=12, r=12):        # flat slab foot with bracketed joins
    return (f"M{f(x-l)} {y}V{y-7}H{f(x-5)}Q{f(x)} {y-7} {f(x)} {y-13}H{f(x+S)}"
            f"Q{f(x+S)} {y-7} {f(x+S+5)} {y-7}H{f(x+S+r)}V{y}Z")
def flag(x, y):                         # angled entry serif at the top of a stem
    d = (S + 13) * math.tan(math.radians(15))   # exact 15 degree slope
    return f"M{f(x-13)} {f(y+d)}L{f(x+S)} {y}V{y+22}H{f(x)}Q{f(x)} {y+15} {f(x-5)} {y+15}H{f(x-13)}Z"

def half_bowl(cx, side):
    """Ring cut flat where it meets the stem. side=-1: stem on the left (p), +1: right (g)."""
    rx, ix = RR - 2, RR - 2 - S
    d = ix                                   # cut at the counter's edge so the stem stays clean
    yo = RR * math.sqrt(1 - (d/rx)**2)
    x = cx + side*d
    sweep = 1 if side < 0 else 0
    return (f"M{f(x)} {f(MID-yo)}A{f(rx)} {f(RR)} 0 1 {sweep} {f(x)} {f(MID+yo)}Z" + ell(cx, MID, ix, RR-T))

def g_tail(gx, w, t):
    return (f"M{f(gx)} {TOP}H{f(gx+w)}V{BASE+6}"
            f"C{f(gx+w)} {BASE+36} {f(gx-14)} {BASE+48} {f(gx-42)} {BASE+48}"
            f"C{f(gx-60)} {BASE+48} {f(gx-72)} {BASE+43} {f(gx-78)} {BASE+36}"
            f"L{f(gx-70)} {f(BASE+34-t)}C{f(gx-62)} {f(BASE+43-t)} {f(gx-54)} {f(BASE+48-t)} {f(gx-42)} {f(BASE+48-t)}"
            f"C{f(gx-16)} {f(BASE+48-t)} {f(gx)} {f(BASE+38-t)} {f(gx)} {BASE+4}Z")

def epi(x, bar=8):
    parts = [path(book_e(x+RR, MID, RR, S, T, bar, round((RR-S)*.80), -2))];              x += 2*RR + 25
    parts.append(path(flag(x, TOP-2) + rect(x, TOP+8, S, XH+34) + foot(x, BASE+46), "nonzero"))
    cx = x + S - 1 + (RR - 2 - S)
    parts.append(path(half_bowl(cx, -1)));                                  x = cx + RR + 22
    parts.append(path(flag(x, TOP-2) + rect(x, TOP+8, S, XH-12) + foot(x), "nonzero"))
    parts.append(path(rect(x-1, TOP-36, S+2, S+2)))
    return parts, x + S

def log_serif(x):
    parts = [path(flag(x, TOP-52) + rect(x, TOP-42, S, XH+38) + foot(x), "nonzero")]; x += S + 20
    parts.append(path(ell(x+RR, MID, RR, RR) + ell(x+RR, MID, RR-S, RR-T)));          x += 2*RR + 10
    cx = x + RR - 2
    parts.append(path(half_bowl(cx, 1)))
    gx = cx + (RR - 2 - S) - 1
    parts.append(path(g_tail(gx, S, 10) + rect(gx, TOP, S+10, 7), "nonzero"))
    return parts, gx + S + 10

def log_mono(x, m=16):
    """Monospace voice: one even weight m, slab l, plain round o and g."""
    global S, T
    keep = (S, T); w = 92
    l = rect(x+(w-m)/2, TOP-44, m, XH+44) + rect(x+10, TOP-44, (w-m)/2, m) + rect(x+4, BASE-m, w-8, m)
    parts = [path(l, "nonzero")];                                           x += w + 18
    rx = 46
    parts.append(path(ell(x+rx, MID, rx, RR) + ell(x+rx, MID, rx-m, RR-m))); x += 2*rx + 20
    S = T = m
    cx = x + RR - 2
    parts.append(path(half_bowl(cx, 1)))
    gx = cx + (RR - 2 - m) - 1
    parts.append(path(g_tail(gx, m, m)))
    S, T = keep
    return parts, gx + m

def wordmark(x):
    a, x = epi(x); b, x = log_serif(x + 34)
    return a + b, x

def two_voices(x):
    a, x = epi(x); b, x = log_mono(x + 26)
    return a + b, x

# ---------- C: Two Voices (epi / log, stacked) ----------
def stack():
    global S, T
    keep = (S, T)
    S, T = 24, 13
    top, e1 = epi(0, 12); S, T = keep
    bot, e2 = log_mono(0, 21)
    k = 0.66
    place = lambda parts, w, base: (f'<g transform="translate({f(128-w*k/2)} {f(base-BASE*k)}) scale({k})">\n'
                                    + "\n".join(parts) + "\n</g>")
    return [place(top, e1, 102), place(bot, e2, 208)]
C = stack()

for key, body, name in (("a-end-mark", A, "End Mark"), ("b-settling-pages", B, "Settling Pages")):
    svg(f"{key}-symbol", 256, "\n".join(body), f"Epilog — {name}")
    if key.startswith("a"):              # the word itself ends with the end mark
        wm, end = wordmark(24)
        wm, end, body = wm + [path(rect(end + 16, BASE - 28, 28, 28))], end + 44, []
    else:
        wm, end = wordmark(296)
    svg(f"{key}-lockup", end + 24, "\n".join(body + wm), f"Epilog — {name} lockup")
svg("c-two-voices-symbol", 256, "\n".join(C), "Epilog — Two Voices")
wm, end = two_voices(24); svg("c-two-voices-lockup", end + 24, "\n".join(wm), "Epilog — Two Voices wordmark")
wm, end = wordmark(24); svg("wordmark", end + 24, "\n".join(wm), "Epilog wordmark")
