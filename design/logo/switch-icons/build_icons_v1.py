"""Epilog icon options, made from the Switch letters. Usage: python3 build_icons_v1.py
Letter shapes come from ../round-3/build_round3_v2.py (only its drawing functions are used)."""
import base64, pathlib, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
exec((HERE.parent / "round-3" / "build_round3_v2.py").read_text().split("# ---- The three wordmarks")[0])
V, OUT = "v1", HERE
RENDER = sys.argv[1]                         # path to render_png.py
BLACK = "#1B1A17"
TOPL = BASE - ASC                            # top of the l

# name: (parts, left, top, width, height) ; parts are (path, role)
def glyph_e(t):  return [(e(0, t), "epi")], 0, TOP-1.5, 2*R, XH+3
def glyph_l(t):  return [log(-8, t)[0][0]], 0, TOPL, CELL-16, ASC
def glyph_g(t):
    gx = 2*CELL + 10
    return log(-gx, t)[0][2:], 0, TOP-1.5, CELL-20, XH+1.5+46
def glyph_el(t):
    gap = 18
    return [(e(0, t), "epi"), log(2*R + gap - 8, t)[0][0]], 0, TOPL, 2*R + gap + CELL - 16, ASC + 1.5

ICONS = [("el", "e + l", glyph_el, 24, .70, "First letters of epi and log: keeps the switch."),
         ("e", "e", glyph_e, 25, .56, "The first letter: simple and familiar."),
         ("l", "l", glyph_l, 26, .60, "The monospace l: the most code-like."),
         ("g", "g", glyph_g, 25, .62, "The monospace g: a distinctive shape.")]

def fitted(spec, size, colours, box=256):
    parts, x, y, w, h = spec
    k = size*box / max(w, h)
    return (f'<g transform="translate({f(box/2 - k*(x+w/2))} {f(box/2 - k*(y+h/2))}) scale({k:.4f})">' +
            "".join(f'<path fill="{colours[r]}" fill-rule="evenodd" d="{d}"/>' for d, r in parts) + "</g>")

two   = {"epi": BLACK, "log": INDIGO}
paper = {"epi": PAPER, "log": PAPER}
ink   = {"epi": INK, "log": INK}
wrap = lambda body: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">{body}</svg>'
tiles = {}
for slug, _, fn, t, size, _ in ICONS:
    (OUT / f"icon-{slug}-black-{V}.svg").write_text(wrap(fitted(fn(t), .84, ink)))
    tiles[slug] = f'<rect width="256" height="256" rx="56" fill="{INDIGO}"/>' + fitted(fn(t), size, paper)
    p = OUT / f"icon-{slug}-tile-{V}.svg"; p.write_text(wrap(tiles[slug]))
    for px in (16, 32):
        subprocess.run([sys.executable, RENDER, str(p), "-o", str(OUT/"renders"/f"{slug}-{px}.png"), "--size", str(px)],
                       check=True, stdout=subprocess.DEVNULL)

# ---- sheet
W, H = 1600, 1010
txt = lambda x, y, s, size=18, weight=400, fill="#555": (
    f'<text x="{x}" y="{y}" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="{size}" font-weight="{weight}" fill="{fill}">{s}</text>')
o = [f'<rect width="{W}" height="{H}" fill="{PAPER}"/>', txt(50, 62, "Epilog: icon options for Switch", 34, 700, BLACK)]
a, x = epi(24, 20); b, x = log(x+20, 20); ww = x + 24
o.append(f'<g transform="translate(1180 8) scale({370/ww:.4f})">' + "".join(
    f'<path fill="{two[r]}" fill-rule="evenodd" d="{d}"/>' for d, r in a+b) + "</g>")
for i, (slug, name, fn, t, size, note) in enumerate(ICONS):
    X = 50 + i*382
    o += [f'<rect x="{X}" y="160" width="354" height="810" rx="20" fill="#FFFFFF"/>',
          txt(X+28, 205, f"{i+1} · {name}", 26, 700, BLACK), txt(X+28, 234, note, 14),
          f'<g transform="translate({X+28} 255) scale(.56)">{fitted(fn(t), .84, two)}</g>',
          f'<g transform="translate({X+190} 262) scale(.5)">{tiles[slug]}</g>',
          txt(X+28, 440, "Profile picture", 14), txt(X+190, 440, "True size: 64, 32, 16 px", 14),
          f'<circle cx="{X+78}" cy="510" r="50" fill="{INDIGO}"/><g transform="translate({X+28} 460) scale({100/256:.4f})">{fitted(fn(t), size*.88, paper)}</g>']
    for px, dx in ((64, 190), (32, 268), (16, 314)):
        o.append(f'<g transform="translate({X+dx} {478+(64-px)}) scale({px/256})">{tiles[slug]}</g>')
    for px, yy in ((32, 605), (16, 795)):
        data = base64.b64encode((OUT/"renders"/f"{slug}-{px}.png").read_bytes()).decode()
        o += [txt(X+28, yy, f"{px} px, enlarged", 14),
              f'<image x="{X+28}" y="{yy+10}" width="144" height="144" style="image-rendering:pixelated" href="data:image/png;base64,{data}"/>']
(OUT / f"icon-sheet-{V}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">' + "".join(o) + "</svg>")
