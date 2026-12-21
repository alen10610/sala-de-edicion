"""Revisión automática de un video terminado, antes de entregarlo (pedido de Alen, 08/12).
Uso: .venv/Scripts/python.exe scripts/revisar_video.py <video.mp4> [--voz voz.wav --fondo fondo.wav] [--salida carpeta]

IMAGEN (un cuadro cada 0,5 s; caras con YuNet, textos con RapidOCR):
  - texto encima de la boca;
  - texto fuera de la zona segura de anuncios (arriba < 270, abajo > 1250, columna de botones x > 960 con y > 1000);
  - texto cortado contra el borde del cuadro;
  - letra o palabra colgada (un renglón grande con 1-2 letras);
  - dos textos superpuestos.
SONIDO:
  - volumen integrado (-14 LUFS ±1) y pico real (≤ -1 dBTP);
  - con --voz y --fondo (el render con soloFondo): la voz por encima del fondo ≥ 14 dB mientras se habla.
Sale un informe en texto y, por cada problema, el cuadro marcado en <salida>/.
"""
import argparse, json, pathlib, re, subprocess, sys
import cv2, numpy as np

RAIZ = pathlib.Path(__file__).resolve().parents[1]
ZONA = dict(arriba=270, abajo=1250, derecha=960, botones_desde=1000)  # zona segura de anuncios (Alen, 12/12)

ap_ = argparse.ArgumentParser()
ap_.add_argument("video"); ap_.add_argument("--voz"); ap_.add_argument("--fondo"); ap_.add_argument("--salida")
ap_.add_argument("--cada", type=float, default=0.5)
a = ap_.parse_args()
sal = pathlib.Path(a.salida or (pathlib.Path(a.video).with_suffix("").as_posix() + "_revision"))
sal.mkdir(parents=True, exist_ok=True)

from rapidocr_onnxruntime import RapidOCR
ocr = RapidOCR()
cap = cv2.VideoCapture(a.video); fps = cap.get(cv2.CAP_PROP_FPS); n = int(cap.get(7)); W = int(cap.get(3)); H = int(cap.get(4))
det = cv2.FaceDetectorYN.create(str(RAIZ / "modelos" / "yunet.onnx"), "", (W // 2, H // 2), 0.7)
problemas = []

def caja(pts):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return [min(xs), min(ys), max(xs), max(ys)]
def cruza(b1, b2):
    return not (b1[2] < b2[0] or b2[2] < b1[0] or b1[3] < b2[1] or b2[3] < b1[1])

paso = max(1, int(round(fps * a.cada)))
for i in range(0, n, paso):
    cap.set(cv2.CAP_PROP_POS_FRAMES, i); ok, fr = cap.read()
    if not ok: break
    t = i / fps
    _, caras = det.detect(cv2.resize(fr, (W // 2, H // 2)))
    boca = None
    if caras is not None and len(caras):
        c = max(caras, key=lambda c: c[2] * c[3]) * 2
        bx1, bx2 = min(c[10], c[12]) - c[2] * 0.12, max(c[10], c[12]) + c[2] * 0.12
        by = (c[11] + c[13]) / 2
        boca = [bx1, by - c[3] * 0.1, bx2, by + c[3] * 0.12]
    res, _ = ocr(fr)
    textos = [(caja(r[0]), r[1], r[2]) for r in (res or []) if r[2] > 0.6 and len(r[1].strip()) > 0]
    malos = []
    for b, txt, conf in textos:
        alto = b[3] - b[1]
        if boca and cruza(b, boca) and len(txt) > 1: malos.append((b, f"texto sobre la boca: «{txt}»"))
        if b[1] < ZONA["arriba"] or b[3] > ZONA["abajo"]: malos.append((b, f"fuera de la zona segura (arriba/abajo, y {int(b[1])}-{int(b[3])}): «{txt}»"))
        if b[2] > ZONA["derecha"] and b[3] > ZONA["botones_desde"]: malos.append((b, f"en la columna de botones de Instagram: «{txt}»"))
        if b[0] < 4 or b[2] > W - 4: malos.append((b, f"texto cortado en el borde: «{txt}»"))
        letras = re.sub(r"[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]", "", txt)
        if alto > 70 and len(letras) == 1 and not letras.isdigit() and "." not in txt: malos.append((b, f"letra colgada: «{txt}»"))
    for j in range(len(textos)):
        for k in range(j + 1, len(textos)):
            b1, b2 = textos[j][0], textos[k][0]
            inter = max(0, min(b1[2], b2[2]) - max(b1[0], b2[0])) * max(0, min(b1[3], b2[3]) - max(b1[1], b2[1]))
            menor = min((b1[2] - b1[0]) * (b1[3] - b1[1]), (b2[2] - b2[0]) * (b2[3] - b2[1]))
            if menor > 0 and inter / menor > 0.5: malos.append((b1, f"textos superpuestos: «{textos[j][1]}» / «{textos[k][1]}»"))
    if malos:
        img = fr.copy()
        if boca: cv2.rectangle(img, (int(boca[0]), int(boca[1])), (int(boca[2]), int(boca[3])), (0, 200, 255), 3)
        for b, m in malos:
            cv2.rectangle(img, (int(b[0]), int(b[1])), (int(b[2]), int(b[3])), (0, 0, 255), 4)
            problemas.append(f"{t:6.2f}s  {m}")
        cv2.line(img, (0, ZONA["arriba"]), (W, ZONA["arriba"]), (255, 255, 0), 2); cv2.line(img, (0, ZONA["abajo"]), (W, ZONA["abajo"]), (255, 255, 0), 2)
        cv2.imwrite(str(sal / f"{t:06.2f}.jpg"), cv2.resize(img, (W // 2, H // 2)))

# ---------- sonido ----------
def ebur(path):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, errors="ignore").stderr
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1]); P = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", log)[-1])
    return I, P
I, P = ebur(a.video)
sonido = [f"volumen integrado {I:.1f} LUFS (objetivo -14 ±1) {'OK' if abs(I + 14) <= 1 else 'REVISAR'}",
          f"pico real {P:.1f} dBTP (máximo -1) {'OK' if P <= -1 else 'REVISAR'}"]
if a.voz and a.fondo:
    def leer(p):
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
        return np.frombuffer(raw, np.float32)
    v, fo = leer(a.voz), leer(a.fondo); m = min(len(v), len(fo)); v, fo = v[:m], fo[:m]
    win = 6400  # 0,4 s
    rv = np.sqrt([np.mean(v[k:k + win] ** 2) + 1e-12 for k in range(0, m - win, win // 2)])
    rf = np.sqrt([np.mean(fo[k:k + win] ** 2) + 1e-12 for k in range(0, m - win, win // 2)])
    habla = rv > np.max(rv) * 0.1
    dif = 20 * np.log10(rv[habla] / rf[habla])
    sonido.append(f"voz sobre el fondo al hablar: mediana {np.median(dif):.1f} dB, peor 5 % {np.percentile(dif, 5):.1f} dB (mínimo 14) {'OK' if np.percentile(dif, 5) >= 14 else 'REVISAR'}")

informe = [f"Revisión de {pathlib.Path(a.video).name}", "", "IMAGEN:"] + (problemas or ["sin problemas"]) + ["", "SONIDO:"] + sonido
(sal / "informe.txt").write_text("\n".join(informe), encoding="utf-8")
print("\n".join(informe))
