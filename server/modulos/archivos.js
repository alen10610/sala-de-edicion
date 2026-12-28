// Explorador de carpetas para elegir crudos sin copiarlos.
// Solo deja ver lo que está dentro de "raicesArchivos" (datos/config.json).
import fs from 'node:fs';
import path from 'node:path';
import { leerConfig } from './proyectos.js';
import { enDatos } from './ajustes.js';

const VIDEO = ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v'];
const AUDIO = ['.wav', '.mp3', '.m4a', '.aac'];
const IMAGEN = ['.jpg', '.jpeg', '.png', '.webp'];
const DOCUMENTO = ['.pdf', '.docx', '.doc', '.txt', '.md', '.pptx', '.csv', '.xlsx'];

const normal = (r) => path.resolve(r).replace(/\\/g, '/');
export const raices = () => (leerConfig().raicesArchivos || []).filter((r) => fs.existsSync(r)).map(normal);

/** Link de Google Drive (carpeta o archivo compartido): vale como carpeta de stock además de las de la PC. */
export const esLinkDrive = (s) => /^https:\/\/(drive|docs)\.google\.com\/\S+$/i.test(String(s || '').trim());

export function dentroDeRaices(ruta) {
  const r = normal(ruta).toLowerCase();
  return raices().some((raiz) => r === raiz.toLowerCase() || r.startsWith(raiz.toLowerCase() + '/'));
}

function tipoDe(nombre) {
  const ext = path.extname(nombre).toLowerCase();
  if (VIDEO.includes(ext)) return 'video';
  if (AUDIO.includes(ext)) return 'audio';
  if (IMAGEN.includes(ext)) return 'imagen';
  if (DOCUMENTO.includes(ext)) return 'documento';
  return null;
}

export function explorar(ruta) {
  if (!ruta) return { ruta: null, raices: raices(), carpetas: raices().map((r) => ({ nombre: r, ruta: r })), archivos: [] };
  if (!dentroDeRaices(ruta) || !fs.existsSync(ruta)) throw new Error('Carpeta fuera de las permitidas');
  const carpetas = [];
  const archivos = [];
  for (const ent of fs.readdirSync(ruta, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || ent.name === 'node_modules') continue;
    const completa = normal(path.join(ruta, ent.name));
    if (ent.isDirectory()) carpetas.push({ nombre: ent.name, ruta: completa });
    else {
      const tipo = tipoDe(ent.name);
      if (!tipo) continue;
      let tamano = 0;
      try { tamano = fs.statSync(completa).size; } catch { /* archivo en la nube sin bajar */ }
      archivos.push({ nombre: ent.name, ruta: completa, tipo, tamano });
    }
  }
  const orden = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true });
  const raiz = raices().find((r) => normal(ruta).toLowerCase().startsWith(r.toLowerCase()));
  const padre = normal(ruta).toLowerCase() === raiz.toLowerCase() ? null : normal(path.dirname(ruta));
  return { ruta: normal(ruta), padre, raices: raices(), carpetas: carpetas.sort(orden), archivos: archivos.sort(orden) };
}

// Archivos que la persona eligió en la ventana de Windows: valen aunque estén fuera de las carpetas de la Sala (p. ej. Descargas).
const ELEGIDOS = enDatos('archivos-elegidos.json');
const elegidos = () => { try { return JSON.parse(fs.readFileSync(ELEGIDOS, 'utf8')); } catch { return []; } };
export function recordarElegidos(rutas) {
  fs.writeFileSync(ELEGIDOS, JSON.stringify([...new Set([...rutas.map(normal), ...elegidos()])].slice(0, 500), null, 2), 'utf8');
}

export function archivoPermitido(ruta) {
  return ruta && (dentroDeRaices(ruta) || elegidos().includes(normal(ruta))) && fs.existsSync(ruta) && fs.statSync(ruta).isFile() ? normal(ruta) : null;
}
