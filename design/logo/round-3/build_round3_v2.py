"""Epilog wordmarks, round 3: sans 'epi' + monospace 'log'. All letters are drawn, no fonts.
Usage: python3 build_round3_v2.py"""
import math, pathlib, re
V = "v2"
OUT = pathlib.Path(__file__).parent
INK, PAPER, GREEN, INDIGO = "#111111", "#F7F2E7", "#1F4F3B", "#2F2B78"
BASE, XH, ASC = 170, 100, 148
TOP, MID, R = BASE - XH, BASE - XH/2, XH/2 + 1.5
CELL = 106                                  # every monospace letter gets the same width
f = lambda n: f"{n:.2f}".rstrip("0").rstrip(".")

def rect(x, y, w, h): return f"M{f(x)} {f(y)}H{f(x+w)}V{f(y+h)}H{f(x)}Z"
def circ(cx, cy, r):
    return f"M{f(cx-r)} {f(cy)}A{f(r)} {f(r)} 0 1 1 {f(cx+r)} {f(cy)}A{f(r)} {f(r)} 0 1 1 {f(cx-r)} {f(cy)}Z"
def rrect(x, y, w, h, r):
    a = f"A{f(r)} {f(r)} 0 0 1 "
    return (f"M{f(x+r)} {f(y)}H{f(x+w-r)}{a}{f(x+w)} {f(y+r)}V{f(y+h-r)}{a}{f(x+w-r)} {f(y+h)}"
            f"H{f(x+r)}{a}{f(x)} {f(y+h-r)}V{f(y+r)}{a}{f(x+r)} {f(y)}Z")

# ---- 'epi': geometric sans, circular bowls. Parts are (path, role); role is 'epi', 'log' or 'dot'.
def e(x, t):
    """One outline: ring, crossbar and an open tail."""
    cx, h, ri = x + R, t*.88, R - t
    a = math.radians(44); c, s = math.cos(a), math.sin(a)
    xo, xi = math.sqrt(R*R - h*h/4), math.sqrt(ri*ri - h*h/4)
    outer = (f"M{f(cx+xo)} {f(MID+h/2)}H{f(cx-xi)}A{f(ri)} {f(ri)} 0 0 0 {f(cx+ri*c)} {f(MID+ri*s)}"
             f"L{f(cx+R*c)} {f(MID+R*s)}A{f(R)} {f(R)} 0 1 1 {f(cx+xo)} {f(MID+h/2)}Z")
    eye = f"M{f(cx-xi)} {f(MID-h/2)}A{f(ri)} {f(ri)} 0 0 1 {f(cx+xi)} {f(MID-h/2)}Z"
    return outer + eye

def epi(x, t, dotted=True):
    out = [(e(x, t), "epi")];                                              x += 2*R + 24
    out += [(rect(x, TOP, t, XH+46), "epi"), (circ(x+1+R, MID, R) + circ(x+1+R, MID, R-t), "epi")]
    x += 2*R + 23
    out.append((rect(x, TOP, t, XH), "epi"))
    if dotted: out.append((circ(x+t/2, TOP-27, t*.64), "epi"))
    return out, x + t

# ---- 'log': monospace, straight-sided bowls, slab l
def log(x, t):
    h = t*.92
    l0 = x + 8; w = CELL - 16; sx = l0 + (w-t)/2
    l = (f"M{f(l0+4)} {BASE-ASC}H{f(sx+t)}V{f(BASE-h)}H{f(l0+w)}V{BASE}H{f(l0)}V{f(BASE-h)}"
         f"H{f(sx)}V{f(BASE-ASC+h)}H{f(l0+4)}Z")
    bw, r = CELL - 20, 43
    bowl = lambda bx, trim=0: rrect(bx, TOP-1.5, bw-trim, XH+3, r-trim/2) + rrect(bx+t, TOP-1.5+h, bw-2*t, XH+3-2*h, r-t)
    ox, gx = x + CELL + 10, x + 2*CELL + 10
    xr, hr, y = gx + bw, 38, BASE + 8
    hook = (f"M{f(xr-t)} {TOP}H{f(xr)}V{y}A{hr} {hr} 0 0 1 {f(xr-hr)} {y+hr}H{f(gx+10)}V{f(y+hr-h)}"
            f"H{f(xr-hr)}A{f(hr-t)} {f(hr-h)} 0 0 0 {f(xr-t)} {y}Z")
    return [(l, "log"), (bowl(ox), "log"), (bowl(gx, 2), "log"), (hook, "log")], xr

# ---- The three wordmarks
def switch():                               # same weight; only the voice changes
    a, x = epi(24, 20); b, x = log(x+20, 20); return a+b, x+24
def logfile():                              # the i's dot drops to the baseline: epi.log
    a, x = epi(24, 20, dotted=False); d = 27
    dot = [(rect(x+25, BASE-d, d, d), "dot")]
    b, x = log(x+25+d+18, 20); return a+dot+b, x+24
def emphasis():                             # quiet 'epi', strong 'log'
    a, x = epi(24, 15); b, x = log(x+22, 25); return a+b, x+24

def draw(parts, c, accent=None, accent_roles=()):
    return "".join(f'<path fill="{accent if r in accent_roles else c}" fill-rule="evenodd" d="{d}"/>' for d, r in parts)

MARKS = [("g-switch", "Switch", switch, ("log",), "One line, two voices: the story, then the log."),
         ("h-log-file", "Log File", logfile, ("dot",), "The dot of the i drops down, and the name becomes a log file."),
         ("i-emphasis", "Emphasis", emphasis, ("log",), "A quiet epi lets a strong log stand out.")]

for slug, title, fn, roles, _ in MARKS:
    parts, w = fn()
    (OUT / f"{slug}-wordmark-{V}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(w)} 256" width="{f(w)}" height="256" role="img" '
        f'aria-labelledby="title"><title id="title">Epilog: {title}</title>{draw(parts, INK)}</svg>\n')

# ---- Comparison sheet: black, green on paper, reversed on indigo, small sizes, plus Reflection
W, H, ROW = 1600, 1420, 330
txt = lambda x, y, s, size=20, weight=400, fill="#555": (
    f'<text x="{x}" y="{y}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="{size}" '
    f'font-weight="{weight}" fill="{fill}">{s}</text>')
o = [f'<rect width="{W}" height="{H}" fill="#FFFFFF"/>', txt(50, 60, "Epilog: wordmarks, round 3", 34, 700, INK)]
for n, (slug, title, fn, roles, note) in enumerate(MARKS):
    parts, w = fn(); y = 90 + n*ROW
    o += [txt(50, y+30, f"{'ABC'[n]} · {title}", 24, 700, INK), txt(50+190, y+30, note, 19)]
    s = 640 / w
    o.append(f'<g transform="translate(40 {y+60}) scale({s:.4f})">{draw(parts, INK)}</g>')
    for px, py, bg, c, ac in ((730, 50, PAPER, "#1B1A17", GREEN), (1060, 50, INDIGO, PAPER, None)):
        k = 270 / w
        o.append(f'<rect x="{px}" y="{y+py}" width="310" height="200" rx="16" fill="{bg}"/>'
                 f'<g transform="translate({px+20} {y+py+100-128*k:.2f}) scale({k:.4f})">{draw(parts, c, ac or c, roles)}</g>')
    for py, sw in ((60, 140), (130, 90), (185, 60)):
        o += [f'<g transform="translate(1400 {y+py}) scale({sw/w:.4f})">{draw(parts, INK)}</g>', txt(1400, y+py+sw*256/w+14, f"{sw} px wide", 12)]
y = 90 + 3*ROW
ref = (OUT.parent / "round-2" / "d-reflection-lockup-v5.svg").read_text()
rw = float(re.search(r'viewBox="0 0 ([\d.]+)', ref).group(1))
inner = re.sub(r"<title.*?</title>", "", ref[ref.index(">")+1:ref.rindex("</svg>")], flags=re.S)
o += [f'<path d="M50 {y}H1550" stroke="#DDD"/>', txt(50, y+45, "Fallback · Reflection (round 2, unchanged)", 24, 700, INK),
      f'<g transform="translate(40 {y+75}) scale({640/rw:.4f})">{inner}</g>',
      f'<rect x="730" y="{y+65}" width="310" height="200" rx="16" fill="{PAPER}"/>'
      f'<g transform="translate(750 {y+165-128*270/rw:.2f}) scale({270/rw:.4f})">{inner.replace(INK, GREEN)}</g>',
      f'<rect x="1060" y="{y+65}" width="310" height="200" rx="16" fill="{INDIGO}"/>'
      f'<g transform="translate(1080 {y+165-128*270/rw:.2f}) scale({270/rw:.4f})">{inner.replace(INK, PAPER)}</g>']
(OUT / f"sheet-{V}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">' + "".join(o) + "</svg>")
