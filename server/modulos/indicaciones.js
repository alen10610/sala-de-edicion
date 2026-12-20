// Indicaciones para el editor (el "chat" de Editar): notas de texto o de voz que viajan con el pedido.
// Los audios se guardan en datos/indicaciones/ y se transcriben acá mismo con faster-whisper.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { FFMPEG } from './medios.js';

import { enDatos } from './ajustes.js';
export const CARPETA = enDatos('indicaciones');
const SCRIPT = path.resolve(import.meta.dirname, '../scripts/transcribir_nota.py');
const normal = (r) => r.split(path.sep).join('/');

const correr = (cmd, args) => new Promise((ok, mal) => {
  execFile(cmd, args, { maxBuffer: 10 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => (err ? mal(new Error(stderr || err.message)) : ok(stdout)));
});

// Recibe el audio grabado en el navegador (base64), lo guarda y devuelve { audio, texto }.
export async function guardarNotaDeVoz({ base64, tipo }) {
  const datos = Buffer.from(String(base64 || ''), 'base64');
  if (datos.length < 1000) throw new Error('El audio llegó vacío');
  fs.mkdirSync(CARPETA, { recursive: true });
  const ext = String(tipo || '').includes('ogg') ? 'ogg' : String(tipo || '').includes('mp4') ? 'm4a' : 'webm';
  const nombre = `nota-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
  const audio = path.join(CARPETA, `${nombre}.${ext}`);
  fs.writeFileSync(audio, datos);
  const wav = path.join(CARPETA, `${nombre}.wav`);
  let texto = '';
  try {
    await correr(FFMPEG, ['-y', '-v', 'error', '-i', audio, '-ac', '1', '-ar', '16000', wav]);
    texto = (await correr('python', [SCRIPT, wav])).trim();
  } catch {
    texto = ''; // si falla, el audio queda guardado y el editor lo transcribe
  } finally {
    fs.rmSync(wav, { force: true });
  }
  return { audio: normal(audio), texto };
}

// Valida las indicaciones que llegan con el pedido: texto + (opcional) audio guardado por guardarNotaDeVoz.
export function limpiarIndicaciones(lista) {
  if (!Array.isArray(lista)) return [];
  const raiz = normal(CARPETA) + '/';
  return lista.slice(0, 50).map((i) => {
    const texto = String(i?.texto || '').trim().slice(0, 5000);
    const audio = i?.audio && normal(String(i.audio)).startsWith(raiz) && fs.existsSync(i.audio) ? normal(String(i.audio)) : null;
    return texto || audio ? { texto, audio } : null;
  }).filter(Boolean);
}

export function rutaAudio(ruta) {
  const r = normal(String(ruta || ''));
  return r.startsWith(normal(CARPETA) + '/') && fs.existsSync(r) ? r : null;
}
