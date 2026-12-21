// Versiones del programa: guardar un punto, volver a uno anterior, volver a la versión original
// y bajar la última versión oficial. Usa git por debajo (la instalación es un clon del repositorio).
//
// - Los datos (datos/: marcas, cola, guiones…) no están en git: ninguna de estas acciones los toca.
// - «Volver» nunca borra historia: antes guarda lo que hay y después crea un punto nuevo con el
//   contenido de la versión elegida, así siempre se puede deshacer.
// - «Volver a la original» deja intactos tus estilos propios (motor/src/mios/) y tus piezas (motor/src/piezas/).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RAIZ_SALA } from './ajustes.js';

const TUYO = ['motor/src/mios', 'motor/src/piezas'];

function git(args, { permitirError = false } = {}) {
  const r = spawnSync('git', ['-c', 'core.quotepath=off', '-c', 'user.name=Sala de Edición', '-c', 'user.email=sala@local', ...args], {
    cwd: RAIZ_SALA, encoding: 'utf8', windowsHide: true,
  });
  if (r.error) throw new Error('No encontré Git en esta PC. Instalalo (docs/instalacion.md) para usar las versiones.');
  if (r.status !== 0 && !permitirError) throw new Error((r.stderr || r.stdout || 'git falló').trim().split('\n').slice(-3).join(' '));
  return { ok: r.status === 0, salida: (r.stdout || '').trim(), error: (r.stderr || '').trim() };
}

const hayGit = () => fs.existsSync(path.join(RAIZ_SALA, '.git'));
const hayOrigen = () => hayGit() && git(['remote', 'get-url', 'origin'], { permitirError: true }).ok;
// Versión oficial con la que se compara: la rama principal del repositorio original.
const refOficial = () => (git(['rev-parse', '--verify', '--quiet', 'origin/main'], { permitirError: true }).ok ? 'origin/main' : null);

function cambiosSinGuardar() {
  return git(['status', '--porcelain']).salida.split('\n').filter(Boolean).map((l) => l.slice(3));
}

export function estado() {
  if (!hayGit()) return { disponible: false, motivo: 'Esta instalación no tiene historial de versiones (se descargó sin el instalador). Volvé a instalarla con «Instalar Sala de Edicion.bat».' };
  const oficial = refOficial();
  const oficiales = new Set(oficial ? git(['rev-list', oficial]).salida.split('\n') : []);
  const historial = git(['log', '-n', '60', '--format=%H%x09%cI%x09%s']).salida.split('\n').filter(Boolean).map((l) => {
    const [hash, fecha, ...m] = l.split('\t');
    return { hash, corto: hash.slice(0, 7), fecha, mensaje: m.join('\t'), oficial: oficiales.has(hash) };
  });
  let atrasada = 0;
  if (oficial) atrasada = Number(git(['rev-list', '--count', `HEAD..${oficial}`], { permitirError: true }).salida) || 0;
  return {
    disponible: true,
    cambiosSinGuardar: cambiosSinGuardar(),
    historial,
    original: oficial ? git(['rev-parse', oficial]).salida : null,
    actualizacionesDisponibles: atrasada,
    reiniciable: process.env.SALA_REINICIABLE === '1',
  };
}

// Guarda todo lo que cambió como un punto con nombre.
export function guardar(nombre) {
  if (!hayGit()) throw new Error('Esta instalación no tiene historial de versiones.');
  const msg = String(nombre || '').trim() || `Punto guardado el ${new Date().toLocaleString('es-AR')}`;
  if (!cambiosSinGuardar().length) return { ...estado(), aviso: 'No había cambios para guardar.' };
  git(['add', '-A']);
  git(['commit', '-q', '-m', msg]);
  return estado();
}

// Vuelve el programa al contenido de una versión (hash) o a la original ('original').
export function volver(destino) {
  if (!hayGit()) throw new Error('Esta instalación no tiene historial de versiones.');
  const esOriginal = destino === 'original';
  const ref = esOriginal ? refOficial() : String(destino || '');
  if (!ref) throw new Error('No encuentro la versión original (falta conexión con el repositorio). Probá «Buscar actualizaciones» primero.');
  if (!git(['cat-file', '-e', `${ref}^{commit}`], { permitirError: true }).ok) throw new Error('Esa versión no existe.');
  const etiqueta = esOriginal ? 'la versión original' : `la versión ${ref.slice(0, 7)}`;
  if (cambiosSinGuardar().length) { git(['add', '-A']); git(['commit', '-q', '-m', `Antes de volver a ${etiqueta}`]); }
  // datos/ nunca se toca (en versiones viejas del repositorio pudo estar guardada).
  const fuera = ['datos', ...(esOriginal ? TUYO : [])].map((r) => `:(exclude)${r}`);
  const rutas = ['--', '.', ...fuera];
  git(['restore', `--source=${ref}`, '--staged', '--worktree', ...rutas]);
  if (cambiosSinGuardar().length) git(['commit', '-q', '-m', `Volví a ${etiqueta}`]);
  return reconstruir();
}

// Busca la última versión oficial y la suma a la tuya (tus cambios se mantienen).
export function actualizar() {
  if (!hayOrigen()) throw new Error('Esta instalación no está conectada al repositorio oficial.');
  git(['fetch', '-q', 'origin']);
  const oficial = refOficial();
  if (!oficial) throw new Error('No encontré la rama principal del repositorio oficial.');
  if (cambiosSinGuardar().length) { git(['add', '-A']); git(['commit', '-q', '-m', 'Antes de actualizar']); }
  const r = git(['merge', '--no-edit', '-q', oficial], { permitirError: true });
  if (!r.ok) {
    git(['merge', '--abort'], { permitirError: true });
    throw new Error('La versión oficial cambió las mismas partes que modificaste. No se aplicó nada: pedile a tu Claude «actualizá la Sala y resolvé los choques».');
  }
  return reconstruir();
}

export function buscarActualizaciones() {
  if (hayOrigen()) git(['fetch', '-q', 'origin'], { permitirError: true });
  return estado();
}

// Después de cambiar el código: reconstruye la pantalla y, si la Sala se abrió con el .bat, se reinicia sola.
function reconstruir() {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const b = spawnSync(npm, ['run', 'build'], { cwd: RAIZ_SALA, encoding: 'utf8', shell: process.platform === 'win32', windowsHide: true });
  const est = estado();
  if (b.status !== 0) return { ...est, aviso: 'El código se cambió, pero no se pudo reconstruir la pantalla. Cerrá la Sala y abrila de nuevo.' };
  if (est.reiniciable) {
    setTimeout(() => process.exit(3), 800); // el .bat la vuelve a abrir
    return { ...est, reiniciando: true };
  }
  return { ...est, aviso: 'Listo. Cerrá la ventana del servidor y abrí la Sala de nuevo para que tome los cambios.' };
}
