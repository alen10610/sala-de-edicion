"""Recorta objetos generados con IA (fondo blanco liso) para el kit de recursos de una pieza.

Regla «Recursos visuales por guion» (09/12/2026): cada edición genera sus propios recursos a partir del guion.
Uso:
  .venv/Scripts/python.exe scripts/recortar_objeto.py <imagen o carpeta> <carpeta de salida> [--modelo isnet-general-use]
Deja un PNG con transparencia por imagen (mismo nombre), recortado a su contenido con un margen chico.
Las nubes, el humo o las luces se generan sobre NEGRO y no pasan por acá (su transparencia sale del brillo en el código).
"""
import argparse
import sys
from pathlib import Path

from PIL import Image
from rembg import new_session, remove

EXT = {".png", ".jpg", ".jpeg", ".webp"}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("entrada")
    ap.add_argument("salida")
    ap.add_argument("--modelo", default="isnet-general-use")
    ap.add_argument("--margen", type=int, default=12)
    a = ap.parse_args()

    ent = Path(a.entrada)
    archivos = sorted(p for p in ent.iterdir() if p.suffix.lower() in EXT) if ent.is_dir() else [ent]
    if not archivos:
        sys.exit("No encontré imágenes para recortar")
    sal = Path(a.salida)
    sal.mkdir(parents=True, exist_ok=True)
    sesion = new_session(a.modelo)

    for p in archivos:
        img = Image.open(p).convert("RGBA")
        out = remove(img, session=sesion)
        caja = out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        if caja:
            m = a.margen
            caja = (max(0, caja[0] - m), max(0, caja[1] - m), min(out.width, caja[2] + m), min(out.height, caja[3] + m))
            out = out.crop(caja)
        destino = sal / f"{p.stem}.png"
        out.save(destino)
        print(f"{p.name} -> {destino} ({out.width}x{out.height})")


if __name__ == "__main__":
    main()
