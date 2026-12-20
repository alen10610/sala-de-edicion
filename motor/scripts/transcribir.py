import sys, json, wave
import numpy as np
from faster_whisper import WhisperModel
# Uso: transcribir.py audio.wav salida.json [offset_seg]  (wav mono 16 kHz)
audio, out = sys.argv[1], sys.argv[2]
offset = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
with wave.open(audio) as f:
    data = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
model = WhisperModel("medium", device="cpu", compute_type="int8")
segs, _ = model.transcribe(data, language="es", word_timestamps=True, beam_size=5)
words = []
for s in segs:
    for w in s.words:
        words.append({"w": w.word.strip(), "s": round(w.start + offset, 2), "e": round(w.end + offset, 2)})
json.dump(words, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(" ".join(f"[{x['s']:.1f}]{x['w']}" for x in words))
