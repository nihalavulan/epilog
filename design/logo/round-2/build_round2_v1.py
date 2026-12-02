"""Epilog logo, round 2. Draws every shape as plain paths (no fonts).
Usage: python3 build_round2_v1.py"""
import math, pathlib
V = "v1"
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

# ---------- D: Reflection ----------
def reflection():
    out = [P("M36 124A92 92 0 0 1 220 124Z")]
    for y, w in ((140, 140), (176, 92), (212, 44)):
        out.append(P(bar(128-w/2, y, w, 22, 11)))
    return out

# ---------- E: The Log (off-centre growth rings, one drying crack) ----------
def rings(cx, cy, s=1, small=False):
    c = lambda dx, dy, r: circ(cx+dx*s, cy+dy*s, r*s)
    if small:   # three shapes only
        return [P(c(0,0,104) + c(-2,-2,68)), P(c(-6,-6,36))]
    d = c(0,0,104) + c(-2,-2,82) + c(-6,-6,64) + c(-9,-9,42) + c(-12,-12,24)
    return [P(d)]

# ---------- F: Kept Word (speech bubble, bookmark tail) ----------
def kept():
    return [P("M84 28H172A52 52 0 0 1 224 80V128A52 52 0 0 1 172 180H112V236L72 204L32 236V80A52 52 0 0 1 84 28Z")]

def save(name, w, body, title):
    (OUT / f"{name}-{V}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(w)} 256" width="{f(w)}" height="256" '
        f'role="img" aria-labelledby="title">\n<title id="title">{title}</title>\n' + "\n".join(body) + "\n</svg>\n")

save("d-reflection-symbol", 256, reflection(), "Epilog: Reflection")
w, x = word(256, 20, True);  save("d-reflection-lockup", x+24, reflection()+w, "Epilog: Reflection")
save("e-the-log-symbol", 256, rings(128, 128), "Epilog: The Log")
w, x = word(24, 22, False, True); save("e-the-log-lockup", x+24, w, "Epilog: The Log")
save("f-kept-word-symbol", 256, kept(), "Epilog: Kept Word")
w, x = word(258, 26, True);  save("f-kept-word-lockup", x+24, kept()+w, "Epilog: Kept Word")
