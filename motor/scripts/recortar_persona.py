"""Recorta a la persona de un video (para poner textos u objetos DETRÁS de ella).
Uso: recortar_persona.py <video> <salida.webm> [segundos]
Saca la máscara cuadro a cuadro con rembg (u2net_human_seg, a 540 px de ancho), la suaviza en el tiempo
y arma un WebM VP9 con canal alfa del mismo tamaño y fps que el original (solo la persona, fondo transparente).
"""
import subprocess, sys, tempfile, pathlib
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session

src, out = sys.argv[1], sys.argv[2]
dur = sys.argv[3] if len(sys.argv) > 3 else None
tmp = pathlib.Path(tempfile.mkdtemp())
(tmp / "f").mkdir(); (tmp / "m").mkdir()
cut = ["-t", dur] if dur else []
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, *cut, "-vf", "scale=540:-2", str(tmp / "f/%05d.png")], check=True)
ses = new_session("u2net_human_seg")
prev = None
fr = sorted((tmp / "f").glob("*.png"))
for i, p in enumerate(fr):
    m = np.asarray(remove(Image.open(p), session=ses, only_mask=True), dtype=np.float32)
    if prev is not None: m = 0.6 * m + 0.4 * prev  # menos parpadeo en el borde
    prev = m
    Image.fromarray(m.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)).save(tmp / "m" / p.name)
    if i % 100 == 0: print(f"{i}/{len(fr)}", flush=True)
info = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height,r_frame_rate", "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip().split(",")
w, h, fps = info[0], info[1], info[2]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, *cut, "-framerate", fps, "-i", str(tmp / "m/%05d.png"),
    "-filter_complex", f"[1:v]scale={w}:{h},format=gray[a];[0:v][a]alphamerge,format=yuva420p", "-an",
    "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "6M", "-auto-alt-ref", "0", out], check=True)
print("listo", out)
