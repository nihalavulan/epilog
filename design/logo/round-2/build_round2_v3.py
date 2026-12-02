"""Epilog logo, round 2. Draws every shape as plain paths (no fonts).
Usage: python3 build_round2_v3.py"""
import math, pathlib
V = "v3"
OUT = pathlib.Path(__file__).parent
INK = "#111111"
f = lambda n: f"{n:.2f}".rstrip("0").rstrip(".")
P = lambda d: f'<path fill="{INK}" fill-rule="evenodd" d="{d}"/>'

def circ(cx, cy, r):
    return f"M{f(cx-r)} {f(cy)}A{f(r)} {f(r)} 0 1 1 {f(cx+r)} {f(cy)}A{f(r)} {f(r)} 0 1 1 {f(cx-r)} {f(cy)}Z"

def bar(x, y, w, h, r=0):
    if not r: return f"M{f(x)} {f(y)}H{f(x+w)}V{f(y+h)}H{f(x)}Z"
    a = f"A{f(r)} {f(r)} 0 0 1 "
    return (f"M{f(x+r)} {f(y)}H{f(x+w-r)}{a}{f(x+w)} {f(y+r)}V{f(y+h-r)}{a}{f(x+w-r)} {f(y+h)}"
            f"H{f(x+r)}{a}{f(x)} {f(y+h-r)}V{f(y+r)}{a}{f(x+r)} {f(y)}Z")

def band(cx, cy, R, t, a0, a1, cap0=False, cap1=False):
    """Arc stroke of thickness t inside outer radius R, clockwise from a0 to a1 degrees."""
    r = R - t
    pt = lambda rad, a: f"{f(cx+rad*math.cos(math.radians(a)))} {f(cy+rad*math.sin(math.radians(a)))}"
    big = int(a1 - a0 > 180)
    j = lambda rounded, p: (f"A{f(t/2)} {f(t/2)} 0 0 1 {p}" if rounded else f"L{p}")
    return (f"M{pt(R,a0)}A{f(R)} {f(R)} 0 {big} 1 {pt(R,a1)}{j(cap1, pt(r,a1))}"
            f"A{f(r)} {f(r)} 0 {big} 0 {pt(r,a0)}{j(cap0, pt(R,a0))}Z")

# ---------- Wordmark: geometric, one weight, x-height 100 ----------
BASE, XH = 170, 100
MID, R = BASE - XH/2, XH/2 + 1.5

def word(x, t, rounded, log_o=False):
    k = t/2 if rounded else 0
    h = t * .9
    out = []
    cx = x + R                                                   # e
    out += [P(band(cx, MID, R, t, 46, 360, rounded, False)), P(bar(cx-R+t/2, MID-h/2, 2*R-t/2, h, 0))]
    x += 2*R + 24
    out += [P(bar(x, BASE-XH, t, XH+46, k)), P(circ(x+R, MID, R) + circ(x+R, MID, R-t))]   # p
    x += 2*R + 22
    out += [P(bar(x, BASE-XH, t, XH, k)), P(circ(x+t/2, BASE-XH-26, t*.64))]               # i
    x += t + 30
    out += [P(bar(x, BASE-148, t, 148, k))]                                                # l
    x += t + 22
    if log_o:
        out += rings(x+R, MID, R/104, small=True)
    else:
        out += [P(circ(x+R, MID, R) + circ(x+R, MID, R-t))]                                # o
    x += 2*R + 15
    cx = x + R                                                                             # g
    out += [P(circ(cx, MID, R) + circ(cx, MID, R-t)), P(bar(cx+R-t, BASE-XH, t, XH-2, 0) if not rounded
            else bar(cx+R-t, BASE-XH, t, XH+k, k))]
    out += [P(bar(cx+R-t, MID, t, BASE-4-MID)), P(band(cx, BASE-4, R, t, 0, 142, False, rounded))]
    return out, x + 2*R

# ---------- D: Reflection (one circle: solid day above, written lines below) ----------
def reflection():
    C, Rd = 128, 104
    half = lambda y: math.sqrt(Rd*Rd - (y-C)**2)
    def line(y0, y1, end=None):              # a slice of the circle; `end` cuts the last line short
        left = f"A{Rd} {Rd} 0 0 1 {f(C-half(y0))} {y0}Z"
        if end: return f"M{f(C-half(y0))} {y0}H{end}V{y1}H{f(C-half(y1))}{left}"
        return (f"M{f(C-half(y0))} {y0}H{f(C+half(y0))}A{Rd} {Rd} 0 0 1 {f(C+half(y1))} {y1}"
                f"H{f(C-half(y1))}{left}")
    top = f"M{f(C-half(120))} 120A{Rd} {Rd} 0 0 1 {f(C+half(120))} 120Z"
    return [P(top), P(line(136, 160)), P(line(174, 198)), P(line(210, 230, 136))]

# ---------- E: Bookend (three unequal chapters held up by a quarter-round) ----------
def bookend():
    out = [P(bar(x, 220-h, w, h)) for x, w, h in ((20, 28, 160), (62, 52, 188), (128, 28, 172))]
    return out + [P("M170 220V154A66 66 0 0 1 236 220Z")]

# ---------- F: Kept Word (message with two lines; bookmark tail off-centre) ----------
def kept():
    return [P("M72 24H184A48 48 0 0 1 232 72V128A48 48 0 0 1 184 176H116V236L88 212L60 236V174.48"
              "A48 48 0 0 1 24 128V72A48 48 0 0 1 72 24Z" + bar(64, 70, 128, 18, 9) + bar(64, 112, 76, 18, 9))]

def save(name, w, body, title):
    (OUT / f"{name}-{V}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(w)} 256" width="{f(w)}" height="256" '
        f'role="img" aria-labelledby="title">\n<title id="title">{title}</title>\n' + "\n".join(body) + "\n</svg>\n")

def place(parts, scale, dx, dy):
    return [f'<g transform="translate({f(dx)} {f(dy)}) scale({scale})">'] + parts + ["</g>"]

for name, parts, t, rounded, title in (
        ("d-reflection", reflection(), 18, True, "Reflection"),
        ("e-bookend", bookend(), 22, False, "Bookend"),
        ("f-kept-word", kept(), 20, True, "Kept Word")):
    save(name + "-symbol", 256, parts, "Epilog: " + title)
    w, x = word(256, t, rounded)
    save(name + "-lockup", x + 24, place(parts, .78, 8, 20) + w, "Epilog: " + title)
