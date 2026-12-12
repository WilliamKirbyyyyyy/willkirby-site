"""Web copies of the VR headset photos.

Save originals in media/vr/ with these names (see NAMES), then run from the site root:
    python tools/optimize_vr.py
Writes media/vr/web/<name>-800.webp, <name>-1600.webp and <name>-1600.jpg (JPG fallback).
EXIF (including GPS) is dropped; phone rotation is applied first. Originals are never
modified and are not deployed or committed (see .assetsignore and .gitignore).
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "media" / "vr"
OUT = SRC / "web"
NAMES = ["flatlay", "dad", "front", "side", "internals", "working",
         "cad-iso", "cad-back", "cad-shell"]
WIDTHS = (800, 1600)


def find(name):
    for ext in (".jpg", ".jpeg", ".png", ".JPG", ".PNG"):
        p = SRC / (name + ext)
        if p.exists():
            return p
    return None


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in NAMES:
        src = find(name)
        if not src:
            print("missing", name)
            continue
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        for w in WIDTHS:
            w2 = min(w, im.width)
            r = im.resize((w2, round(im.height * w2 / im.width)), Image.LANCZOS)
            r.save(OUT / f"{name}-{w}.webp", "WEBP", quality=80, method=6)
            if w == WIDTHS[-1]:
                r.save(OUT / f"{name}-{w}.jpg", "JPEG", quality=82, optimize=True, progressive=True)
        print("ok", name, im.size)


if __name__ == "__main__":
    main()
