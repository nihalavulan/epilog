"""Writes the presentation spec and one-page usage guide. Colours and name come from brand.json.
Usage: python3 build_documents.py"""
import json, pathlib, re
HERE = pathlib.Path(__file__).resolve().parent
B = json.loads((HERE/"brand.json").read_text()); C = B["colors"]

(HERE/"presentation").mkdir(exist_ok=True)
(HERE/"presentation/spec.json").write_text(json.dumps({
    "brand": B["name"], "tagline": B["tagline"],
    "brief": "A one-minute daily chat with your own AI becomes a clear story of your impact at work. First for software engineers.",
    "adjectives": ["calm", "honest", "quietly proud"],
    "criteria": "Shows the log in the name, feels natural to developers, stays calm, and works in one colour.",
    "nav": ["How it works", "Privacy", "Join the list"],
    "mockups": ["website", "app-icon", "readme", "sticker", "tote", "tshirt"],
    "brand_color": C["indigo"], "greyscale": False, "final": True, "round": 4,
    "concepts": [{
        "name": "Switch",
        "symbol": "../icon/epilog-icon-color.svg", "lockup": "../wordmark/epilog-wordmark-color.svg",
        "avatar": "../icon/epilog-icon-small-indigo.svg",
        "symbol_on_tile": "../icon/epilog-icon-paper.svg", "lockup_on_tile": "../wordmark/epilog-wordmark-paper.svg",
        "symbol_on_dark": "../icon/epilog-icon-on-dark.svg", "lockup_on_dark": "../wordmark/epilog-wordmark-on-dark.svg",
        "idea": "One name, two voices: epi tells the story, and log switches to monospace.",
        "rationale": ["Shows the log already in the name", "Familiar to developers without terminal symbols",
                      "Custom-drawn letters, with no font to license"]}],
    "recommendation": "Switch: a calm, readable wordmark with e + l as its icon and a simple e for favicons.",
    "next_steps": ["Professional trademark search", "Choose brand typefaces", "Design the email sign-up page"]}, indent=2) + "\n")

def svg(path, style=""):
    s = (HERE/path).read_text()
    s = re.sub(r' role="img" aria-labelledby="title"', ' aria-hidden="true"', re.sub(r"\s*<title.*?</title>", "", s, flags=re.S))
    return re.sub(r' width="[\d.]+" height="[\d.]+"', f' style="{style}"', s, count=1)

def rgb(h): return tuple(int(h[k:k+2], 16) for k in (1, 3, 5))
def cmyk(h):
    r, g, b = rgb(h); k = 1 - max(r, g, b)/255
    return " ".join(str(round(100*(1 - v/255 - k)/(1 - k))) for v in (r, g, b)) + f" {round(100*k)}"
names = [("indigo", "Indigo", "log, app icons"), ("ink", "Ink", "epi, text"),
         ("paper", "Paper", "backgrounds"), ("indigoLight", "Light indigo", "log on Ink only")]
swatches = "".join(f'<div class="sw"><i style="background:{C[k]}"></i><b>{n}</b><code>{C[k]}</code>'
                   f'<code>RGB {" ".join(map(str, rgb(C[k])))}</code><code>CMYK* {cmyk(C[k])}</code><span>{u}</span></div>'
                   for k, n, u in names)
pairs = "".join(f'<div style="background:{bg}">{svg(f"wordmark/epilog-wordmark-{n}.svg", "width:78%")}</div>'
                for n, bg in (("color", C["paper"]), ("on-dark", C["ink"]), ("paper", C["indigo"]), ("black", C["white"])))

# clear space: one x-height (100 units) on every side of the letters. The file itself has 24 units of padding.
vb = [float(v) for v in re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', (HERE/"wordmark/epilog-wordmark-color.svg").read_text()).groups()]
inner = re.sub(r"<title.*?</title>", "", (HERE/"wordmark/epilog-wordmark-color.svg").read_text().split(">", 1)[1].rsplit("</svg>", 1)[0], flags=re.S)
P = 76
clear = (f'<svg viewBox="{-P-2} {-P-2} {vb[0]+2*P+4} {vb[1]+2*P+4}" style="width:100%">'
         f'<rect x="{-P}" y="{-P}" width="{vb[0]+2*P}" height="{vb[1]+2*P}" fill="none" stroke="{C["indigo"]}" stroke-width="2" stroke-dasharray="8 6"/>'
         f'<rect x="24" y="24" width="{vb[0]-48}" height="{vb[1]-48}" fill="none" stroke="{C["indigo"]}" stroke-opacity=".35"/>{inner}</svg>')

(HERE/"usage-guide.html").write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{B['name']} logo guide</title><style>
@page{{size:A4;margin:0}}*{{box-sizing:border-box;margin:0}}
body{{font:9.5px/1.45 -apple-system,Helvetica,Arial,sans-serif;color:{C['ink']};background:{C['paper']};-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.page{{width:210mm;height:297mm;padding:13mm 14mm;display:flex;flex-direction:column;gap:5.5mm;overflow:hidden}}
header{{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid {C['ink']}33;padding-bottom:4mm}}
h2{{font-size:12px;margin-bottom:2mm;color:{C['indigo']}}}code{{font:8.5px ui-monospace,Menlo,monospace;display:block}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:8mm}}.four{{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}}
.sw i{{display:block;height:14mm;border-radius:2mm;border:1px solid {C['ink']}22;margin-bottom:1.5mm}}.sw span{{color:{C['ink']}bb}}
.pairs div{{height:25mm;border-radius:2mm;display:grid;place-items:center;border:1px solid {C['ink']}18}}
.icons{{display:flex;gap:6mm;align-items:center}}.icons div{{text-align:center}}table{{border-collapse:collapse;width:100%}}
td,th{{text-align:left;padding:1.1mm 0;border-bottom:1px solid {C['ink']}22}}ul{{padding-left:4mm}}footer{{margin-top:auto;border-top:1px solid {C['ink']}33;padding-top:3mm;color:{C['ink']}bb}}
</style></head><body><div class="page">
<header>{svg("wordmark/epilog-wordmark-color.svg", "width:58mm")}<div style="text-align:right"><b style="font-size:13px">Logo guide</b><br>{B['tagline']}<br><code>{B['domain']}</code></div></header>
<p style="font-size:12px"><b>The idea:</b> one name, two voices. <b>epi</b> tells the story, then <b>log</b> switches to monospace to show the log inside the name.</p>
<section class="two"><div><h2>Clear space</h2>{clear}<p>Keep at least the height of the letter <b>o</b> clear on every side, measured from the letters.</p></div>
<div><h2>Icons</h2><div class="icons"><div>{svg("icon/epilog-app-icon.svg", "width:27mm")}<br><b>e + l</b><br>App icon and profile picture</div>
<div>{svg("web/favicon.svg", "width:16mm")}<br><b>e</b><br>Favicons and<br>anything under 48 px</div></div></div></section>
<section><h2>Choose the right version</h2><div class="four pairs">{pairs}</div>
<div class="four" style="margin-top:1.5mm"><span><b>color</b>: on Paper or white</span><span><b>on-dark</b>: on Ink</span><span><b>paper</b>: on Indigo</span><span><b>black / white</b>: one-colour use</span></div></section>
<section><h2>Colour</h2><div class="four">{swatches}</div><p style="margin-top:1.5mm">*CMYK values are calculated starting points, not proofed. Ask your printer for a proof, and match any Pantone colour to a printed swatch.</p></section>
<section class="two"><div><h2>Smallest sizes</h2><table><tr><th>Version</th><th>Screen</th><th>Print</th></tr>
<tr><td>Wordmark</td><td>80 px wide</td><td>20 mm wide</td></tr><tr><td>e + l icon</td><td>48 px</td><td>10 mm</td></tr><tr><td>e icon</td><td>16 px</td><td>5 mm</td></tr></table></div>
<div><h2>Please don't</h2><ul><li>Type the name in a font to recreate the logo.</li><li>Split epi and log, stack them, or add a dot between them.</li>
<li>Stretch, tilt, outline or add effects.</li><li>Use other colours, or put the logo on a busy background.</li><li>Use the color version on dark backgrounds.</li></ul></div></section>
<footer>In a sentence, write the name as <b>{B['name']}</b>. Brand typefaces haven't been chosen yet. This logo hasn't had a trademark check.</footer>
</div></body></html>""")
