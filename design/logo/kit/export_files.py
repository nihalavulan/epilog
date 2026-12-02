"""Exports PNGs and the web icon set from the SVGs. Run build_artwork.py first.
Usage: python3 export_files.py /path/to/render_png.py"""
import json, pathlib, subprocess, sys
HERE = pathlib.Path(__file__).resolve().parent
RENDER = sys.argv[1]
BRAND = json.loads((HERE / "brand.json").read_text()); C = BRAND["colors"]

def png(src, out, w, h=None):
    out = HERE / out; out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, RENDER, str(HERE/src), "-o", str(out), "--width", str(w), "--height", str(h or w)],
                   check=True, stdout=subprocess.DEVNULL)

def ratio(svg):
    vb = (HERE/svg).read_text().split('viewBox="0 0 ')[1].split('"')[0].split()
    return float(vb[1]) / float(vb[0])

for n in ("color", "on-dark", "paper", "indigo", "black", "white"):
    src = f"wordmark/epilog-wordmark-{n}.svg"
    for w in (600, 1200, 2400):
        png(src, f"wordmark/png/epilog-wordmark-{n}-{w}.png", w, round(w*ratio(src)))
png("icon/epilog-app-icon.svg", "icon/png/epilog-app-icon-1024.png", 1024)
png("icon/epilog-profile.svg", "icon/png/epilog-profile-1024.png", 1024)

for s in (16, 32, 48): png("web/favicon.svg", f"web/favicon-{s}.png", s)                # small e
png("web/src/app-icon-square.svg", "web/apple-touch-icon.png", 180)                      # e + l
for s in (192, 512): png("icon/epilog-app-icon.svg", f"web/icon-{s}.png", s)
png("web/src/maskable.svg", "web/maskable-512.png", 512)

sys.path.insert(0, str(pathlib.Path(RENDER).parent))
from render_png import write_ico
write_ico([str(HERE/f"web/favicon-{s}.png") for s in (16, 32, 48)], str(HERE/"web/favicon.ico"))

(HERE/"web/site.webmanifest").write_text(json.dumps({
    "name": BRAND["name"], "short_name": BRAND["name"],
    "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
    "theme_color": C["indigo"], "background_color": C["paper"], "display": "standalone"}, indent=2) + "\n")
(HERE/"web/head-snippet.html").write_text(
    '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">\n'
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'
    '<link rel="manifest" href="/site.webmanifest">\n'
    f'<meta name="theme-color" content="{C["indigo"]}">\n')
