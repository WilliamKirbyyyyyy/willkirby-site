"""Builds /fonts/ from the official Geist sources: only the weights and characters the site needs.

Accents, pounds, curly quotes, dashes and the usual symbols are already in. Run it again only for
something new, such as another arrow or alphabet:
  1. Download Geist[wght].ttf as Geist.ttf and GeistMono[wght].ttf as GeistMono.ttf from
     https://github.com/google/fonts (ofl/geist and ofl/geistmono) into one folder.
  2. pip install fonttools brotli
  3. python tools/build_fonts.py path/to/that/folder
"""
import html
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
PAGES = [ROOT / "index.html"] + [p for d in ("about", "now", "rivet", "investigation", "projects") for p in (ROOT / d).rglob("*.html")]
CODE = list((ROOT / "js").glob("*.js")) + list((ROOT / "css").glob("*.css"))
# Titles grow from 600 to 860 under the pointer (js/titles.js), so Geist keeps that whole range.
# Always kept, even if no page uses them today. Written as codes so they can't be mistyped.
KEEP = [
    *range(0x20, 0x7F),                              # Basic Latin
    *range(0xA0, 0x100),                             # Latin-1: accents, pound, copyright, degree, fractions
    0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E,  # curly quotes
    0x2013, 0x2014, 0x2212,                          # en dash, em dash, minus
    0x2022, 0x2026,                                  # bullet, ellipsis
    0x2192, 0x2193, 0x2197,                          # arrows: right, down, up-right
]
FONTS = {"Geist.ttf": ("geist.woff2", 400, 860), "GeistMono.ttf": ("geist-mono.woff2", 400, 500)}

source = Path(sys.argv[1])
text = html.unescape("".join(p.read_text(encoding="utf-8") for p in PAGES + CODE))
chars = {ord(c) for c in text if c.isprintable()} | set(KEEP)

(ROOT / "fonts").mkdir(exist_ok=True)
for name, (out, low, high) in FONTS.items():
    font = TTFont(source / name)
    missing = sorted(chars - set(font.getBestCmap()))
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["ccmp", "kern", "liga", "locl", "mark", "mkmk", "pnum", "tnum"]
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]  # keep the copyright and licence inside the file
    job = subset.Subsetter(options)
    job.populate(unicodes=chars)
    job.subset(font)
    font = instancer.instantiateVariableFont(font, {"wght": (low, high)})
    subset.save_font(font, ROOT / "fonts" / out, options)
    print(out, (ROOT / "fonts" / out).stat().st_size, "bytes,", len(font.getBestCmap()), "characters, not in the font:", [f"U+{c:04X}" for c in missing])
