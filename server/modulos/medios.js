// Videos y miniaturas.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';

import { enDatos } from './ajustes.js';
import { leerConfig } from './proyectos.js';
const MINIATURAS = enDatos('miniaturas');
// ffmpeg: el de la instalación de esta compu si existe (el servidor puede arrancar sin ese PATH), si no el del PATH.
// También se puede indicar en config.json → "programas.ffmpeg".
const FFMPEG_LOCAL = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ffmpeg', 'bin', 'ffmpeg.exe') : '';
const FFMPEG_CONFIG = leerConfig().programas?.ffmpeg;
export const FFMPEG = [FFMPEG_CONFIG, FFMPEG_LOCAL].find((r) => r && fs.existsSync(r)) || 'ffmpeg';

// Miniatura JPG del segundo 1, guardada en datos/miniaturas para no regenerarla.
export function miniatura(rutaVideo, clave) {
  fs.mkdirSync(MINIATURAS, { recursive: true });
  const destino = path.join(MINIATURAS, `${clave.replace(/[^\w-]/g, '_')}.jpg`);
  if (fs.existsSync(destino)) return Promise.resolve(destino);
  return new Promise((resolve, reject) => {
    execFile(
      FFMPEG,
      ['-y', '-ss', '1', '-i', rutaVideo, '-frames:v', '1', '-vf', 'scale=270:-2', '-q:v', '4', destino],
      (err) => (err ? reject(err) : resolve(destino)),
    );
  });
}
