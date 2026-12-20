"""Sigue la cara de la persona en un video a cámara (para que los gráficos la acompañen y el subtítulo no tape la boca).
Uso: .venv/Scripts/python.exe scripts/seguir_cara.py <video> <salida.json> [segundos]
Sale una lista por cuadro (a 30 fps): {"t": s, "x": centro, "y": centro, "w": ancho, "h": alto, "boca": y de la boca,
"menton": y del mentón}, en píxeles del cuadro original, suavizada en el tiempo (sin saltos).
"""
import json, sys, pathlib
import cv2, numpy as np
RAIZ = pathlib.Path(__file__).resolve().parents[1]
src, out = sys.argv[1], sys.argv[2]
hasta = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); W = int(cap.get(3)); H = int(cap.get(4))
esc = 640 / W
det = cv2.FaceDetectorYN.create(str(RAIZ / "modelos" / "yunet.onnx"), "", (640, int(H * esc)), 0.6)
crudo, n = [], 0
while True:
    ok, fr = cap.read()
    if not ok or n / fps > hasta: break
    _, caras = det.detect(cv2.resize(fr, (640, int(H * esc))))
    if caras is not None and len(caras):
        c = max(caras, key=lambda c: c[2] * c[3]) / esc
        x, y, w, h = c[:4]; boca_y = (c[11] + c[13]) / 2  # comisuras de la boca
        crudo.append((n / fps, x + w / 2, y + h / 2, w, h, boca_y, y + h))
    else:
        crudo.append(None)
    n += 1
# rellenar huecos y suavizar (media móvil de 7 cuadros)
ult = next(c for c in crudo if c)
lleno = []
for c in crudo:
    ult = c or (ult[0], *ult[1:]); lleno.append(ult)
a = np.array([c[1:] for c in lleno]); k = np.ones(7) / 7
suave = np.stack([np.convolve(np.pad(a[:, i], 3, mode="edge"), k, "valid") for i in range(a.shape[1])], 1)
t = np.arange(len(lleno)) / fps
res = []
for tt in np.arange(0, t[-1], 1 / 30):  # remuestreo a 30 fps
    i = min(len(t) - 1, int(round(tt * fps)))
    x, y, w, h, b, m = suave[i]
    res.append({"t": round(float(tt), 3), "x": round(float(x)), "y": round(float(y)), "w": round(float(w)), "h": round(float(h)), "boca": round(float(b)), "menton": round(float(m))})
json.dump(res, open(out, "w"))
print("ok", len(res), "cuadros; cara media", np.round(suave.mean(0)).tolist())
