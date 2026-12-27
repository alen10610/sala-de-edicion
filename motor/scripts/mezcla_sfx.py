"""Prepara efectos y música para que no tapen la voz (regla de mezcla de Alen).
Uso: mezcla_sfx.py <archivo_o_carpeta> <carpeta_salida> [pico_sfx_dB] [lufs_musica]
- Recorta medios (EQ: -8 dB en 1 kHz y -6 dB en 2,5 kHz, donde vive la voz).
- Efectos (.wav): normalizados a pico `pico_sfx_dB` (por defecto -20 dBFS).
- Música (.mp3): normalizada a `lufs_musica` (por defecto -32 LUFS, pico ~-24 dB).
Con la voz a -14 LUFS (picos entre 0 y -10 dB) queda la relación pedida: fondo ~14-18 dB por debajo.
"""
import os, re, subprocess, sys

LOCAL = os.path.join(os.environ.get("LOCALAPPDATA", ""), "ffmpeg", "bin", "ffmpeg.exe")
FF = LOCAL if os.path.exists(LOCAL) else "ffmpeg"  # si no está en la carpeta local, el del PATH
EQ = "highpass=f=60,equalizer=f=1000:t=o:w=1.5:g=-8,equalizer=f=2500:t=o:w=1.2:g=-6"
ent, sal = sys.argv[1], sys.argv[2]
pico = float(sys.argv[3]) if len(sys.argv) > 3 else -20.0
lufs = float(sys.argv[4]) if len(sys.argv) > 4 else -32.0
os.makedirs(sal, exist_ok=True)
archivos = [os.path.join(ent, f) for f in os.listdir(ent)] if os.path.isdir(ent) else [ent]

for a in archivos:
    nombre = os.path.basename(a)
    out = os.path.join(sal, os.path.splitext(nombre)[0] + ".wav")
    if a.lower().endswith(".mp3"):  # música
        subprocess.run([FF, "-v", "error", "-y", "-i", a, "-af", f"{EQ},loudnorm=I={lufs}:TP=-9:LRA=11",
                        "-ar", "48000", out], check=True)
    else:
        log = subprocess.run([FF, "-hide_banner", "-i", a, "-af", f"{EQ},volumedetect", "-f", "null", "-"],
                             capture_output=True, text=True, errors="ignore").stderr
        maxv = float(re.search(r"max_volume: (-?[\d.]+) dB", log).group(1))
        subprocess.run([FF, "-v", "error", "-y", "-i", a, "-af", f"{EQ},volume={pico - maxv:.2f}dB",
                        "-ar", "48000", out], check=True)
    print(nombre, "->", out)
