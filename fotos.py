#!/usr/bin/env python3
"""Prepara las fotos para la web.

Deja los originales en fotos/ (esa carpeta no se sube a GitHub) y ejecuta:
    python3 fotos.py
Por cada foto crea en img/ tres versiones sin metadatos (se borran fecha, cámara y GPS):
    <nombre>-800.webp, <nombre>-1600.webp y <nombre>-800.jpg (respaldo)
"""
import pathlib
from PIL import Image, ImageOps

SRC, OUT = pathlib.Path("fotos"), pathlib.Path("img")
OUT.mkdir(exist_ok=True)
EXT = {".jpg", ".jpeg", ".png", ".heic", ".webp", ".tif", ".tiff"}

try:  # fotos del iPhone en HEIC, si está instalado pillow-heif
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    EXT.discard(".heic")

for src in sorted(SRC.iterdir()):
    if src.suffix.lower() not in EXT:
        continue
    name = src.stem.lower().replace(" ", "-")
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")  # gira según la cámara y olvida el EXIF
        for w in (800, 1600):
            v = im.copy()
            v.thumbnail((w, w * 2))
            v.save(OUT / f"{name}-{w}.webp", "WEBP", quality=78, method=6)
            if w == 800:
                v.save(OUT / f"{name}-800.jpg", "JPEG", quality=80, optimize=True, progressive=True)
        kb = sum(p.stat().st_size for p in OUT.glob(f"{name}-*")) // 1024
        print(f"{src.name:28} → img/{name}-*  ({im.width}×{im.height}, {kb} KB en total)")
