# Transcribe una nota de voz (wav mono 16 kHz) y escribe el texto por stdout. Uso: transcribir_nota.py audio.wav
import sys, wave
import numpy as np
from faster_whisper import WhisperModel

with wave.open(sys.argv[1]) as f:
    datos = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
modelo = WhisperModel("small", device="cpu", compute_type="int8")
segmentos, _ = modelo.transcribe(datos, language="es", beam_size=5, vad_filter=True)
sys.stdout.reconfigure(encoding="utf-8")
print(" ".join(s.text.strip() for s in segmentos).strip())
