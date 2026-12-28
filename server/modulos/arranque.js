// Primer arranque de una instalación nueva: qué programas hay en esta PC y qué carpeta de trabajo usar.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { leerConfig } from './proyectos.js';
import { enDatos, RAIZ_SALA } from './ajustes.js';
import { FFMPEG } from './medios.js';
import { ejecutableClaude } from './preguntas.js';

// La instalación está lista cuando tiene una carpeta de trabajo habilitada.
export const listo = (config = leerConfig()) => (config.raicesArchivos || []).length > 0 && !!config.carpetas?.trabajo;

const probar = (programa, args) => new Promise((resolve) => {
  execFile(programa, args, { timeout: 15_000, windowsHide: true }, (err, stdout, stderr) => {
    resolve(err ? null : String(stdout || stderr).trim().split(/\r?\n/)[0].trim());
  });
});

// Cada chequeo: { id, nombre, ok, detalle, ayuda } (ayuda = sección del instructivo).
export async function chequeos() {
  const claude = ejecutableClaude();
  const [ffmpeg, python, whisper] = await Promise.all([
    probar(FFMPEG, ['-version']),
    probar('python', ['--version']),
    probar('python', ['-c', 'import faster_whisper; print("faster-whisper " + faster_whisper.__version__)']),
  ]);
  return [
    { id: 'node', nombre: 'Node.js', ok: true, detalle: process.version, ayuda: 'node' },
    { id: 'claude', nombre: 'Claude Code', ok: !!claude, detalle: claude || 'No lo encontré', ayuda: 'claude' },
    { id: 'ffmpeg', nombre: 'FFmpeg', ok: !!ffmpeg, detalle: ffmpeg ? ffmpeg.replace(/ Copyright.*/, '') : 'No lo encontré', ayuda: 'ffmpeg' },
    { id: 'python', nombre: 'Python', ok: !!python, detalle: python || 'No lo encontré', ayuda: 'python' },
    { id: 'whisper', nombre: 'Transcripción (faster-whisper)', ok: !!whisper, detalle: whisper || 'No está instalado', ayuda: 'python' },
  ];
}

export async function estado() {
  const config = leerConfig();
  return { listo: listo(config), carpetas: config.carpetas || {}, chequeos: await chequeos() };
}

// Abre la ventana de Windows para elegir una carpeta. Devuelve { ruta } ('' si se cancela).
let eligiendo = false;
export const elegirCarpeta = (datos) => abrirSelector(datos).then((r) => ({ ruta: r[0] || '' }));
export const elegirArchivos = (datos) => abrirSelector(datos, true).then((rutas) => ({ rutas }));
async function abrirSelector({ titulo, inicio } = {}, archivos = false) {
  if (process.platform !== 'win32') throw new Error('Escribí la ruta de la carpeta.');
  if (eligiendo) throw new Error('Ya hay una ventana abierta para elegir. Fijate si quedó detrás de otra ventana.');
  eligiendo = true;
  const args = ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', path.join(RAIZ_SALA, 'server', 'modulos', 'elegir-carpeta.ps1')];
  if (titulo) args.push('-Titulo', String(titulo));
  if (archivos) args.push('-Archivos');
  if (inicio && esCarpeta(inicio)) args.push('-Inicio', path.resolve(String(inicio)));
  return new Promise((ok, mal) => {
    execFile('powershell.exe', args, { timeout: 10 * 60_000, windowsHide: true, encoding: 'utf8' }, (err, salida) => {
      eligiendo = false;
      if (err) mal(new Error('No se pudo abrir la ventana para elegir. Escribí la ruta.'));
      else ok(salida.split(/\r?\n/).filter((l) => l.trim()).map(normal));
    });
  });
}

const normal = (r) => path.resolve(String(r || '').trim()).replace(/\\/g, '/');
const esCarpeta = (r) => { try { return fs.statSync(r).isDirectory(); } catch { return false; } };

// Guarda la carpeta de trabajo (y la de música, opcional) y el nombre del espacio.
// Dentro de la carpeta de trabajo se crean CLIENTES y MUSICA si no existen.
export function completar({ trabajo, musica, nombreEspacio }) {
  if (!String(trabajo || '').trim()) throw new Error('Elegí la carpeta de trabajo');
  const base = normal(trabajo);
  if (!esCarpeta(base)) throw new Error(`No encuentro la carpeta ${base}`);
  const clientes = path.posix.join(base, 'CLIENTES');
  fs.mkdirSync(clientes, { recursive: true });
  let carpetaMusica = path.posix.join(base, 'MUSICA');
  if (String(musica || '').trim()) {
    carpetaMusica = normal(musica);
    if (!esCarpeta(carpetaMusica)) throw new Error(`No encuentro la carpeta de música ${carpetaMusica}`);
  } else fs.mkdirSync(carpetaMusica, { recursive: true });

  const config = leerConfig();
  const raices = new Set((config.raicesArchivos || []).map(normal));
  raices.add(base);
  if (!carpetaMusica.toLowerCase().startsWith(base.toLowerCase() + '/')) raices.add(carpetaMusica);
  config.raicesArchivos = [...raices];
  config.carpetas = { ...config.carpetas, trabajo: base, clientes, musica: carpetaMusica, referencias: base, grabaciones: base };
  config.espacios = config.espacios?.length ? config.espacios : [{ id: 'propia', nombre: 'Mis marcas', proyectos: [] }];
  if (String(nombreEspacio || '').trim()) config.espacios[0].nombre = nombreEspacio.trim();
  fs.writeFileSync(enDatos('config.json'), JSON.stringify(config, null, 2) + '\n', 'utf8');
  return { listo: listo(config), carpetas: config.carpetas };
}
