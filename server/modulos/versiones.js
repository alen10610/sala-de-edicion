// Versiones del programa: guardar un punto, volver a uno anterior, volver a la versión original
// y bajar la última versión oficial. Usa git por debajo (la instalación es un clon del repositorio).
//
// - Los datos (datos/: marcas, cola, guiones…) no están en git: ninguna de estas acciones los toca.
// - «Volver» nunca borra historia: antes guarda lo que hay y después crea un punto nuevo con el
//   contenido de la versión elegida, así siempre se puede deshacer.
// - «Volver a la original» deja intactos tus estilos propios (motor/src/mios/) y tus piezas (motor/src/piezas/).
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { PUBLICA, RAIZ_SALA } from './ajustes.js';

const TUYO = ['motor/src/mios', 'motor/src/piezas'];

function git(args, { permitirError = false } = {}) {
  const r = spawnSync('git', ['-c', 'core.quotepath=off', '-c', 'user.name=Sala de Edición', '-c', 'user.email=sala@local', ...args], {
    cwd: RAIZ_SALA, encoding: 'utf8', windowsHide: true,
  });
  if (r.error) throw new Error('No encontré Git en esta PC. Instalalo (docs/instalacion.md) para usar las versiones.');
  if (r.status !== 0 && !permitirError) throw new Error((r.stderr || r.stdout || 'git falló').trim().split('\n').slice(-3).join(' '));
  return { ok: r.status === 0, salida: (r.stdout || '').trimEnd(), error: (r.stderr || '').trim() };
}

const hayGit = () => fs.existsSync(path.join(RAIZ_SALA, '.git'));
const hayOrigen = () => hayGit() && git(['remote', 'get-url', 'origin'], { permitirError: true }).ok;
// Versión oficial con la que se compara: la rama principal del repositorio original.
const refOficial = () => (git(['rev-parse', '--verify', '--quiet', 'origin/main'], { permitirError: true }).ok ? 'origin/main' : null);

function cambiosSinGuardar() {
  return git(['status', '--porcelain']).salida.split('\n').filter(Boolean).map((l) => l.slice(3));
}

// Archivos del programa (todo menos los estilos y piezas propios) que difieren de la versión oficial instalada.
function programaTocado(oficial) {
  if (!PUBLICA || !oficial) return [];
  const base = git(['merge-base', 'HEAD', oficial], { permitirError: true }).salida;
  if (!base) return [];
  const cambiados = git(['diff', '--name-only', base]).salida.split('\n');
  const nuevos = git(['ls-files', '--others', '--exclude-standard']).salida.split('\n');
  return [...new Set([...cambiados, ...nuevos])].filter((f) => f && !TUYO.some((t) => f.startsWith(`${t}/`)));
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
    publica: PUBLICA,
    programaTocado: programaTocado(oficial),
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
  const antes = git(['rev-parse', 'HEAD']).salida;
  const etiqueta = esOriginal ? 'la versión original' : `la versión ${ref.slice(0, 7)}`;
  if (cambiosSinGuardar().length) { git(['add', '-A']); git(['commit', '-q', '-m', `Antes de volver a ${etiqueta}`]); }
  // datos/ nunca se toca (en versiones viejas del repositorio pudo estar guardada).
  const fuera = ['datos', ...(esOriginal ? TUYO : [])].map((r) => `:(exclude)${r}`);
  const rutas = ['--', '.', ...fuera];
  git(['restore', `--source=${ref}`, '--staged', '--worktree', ...rutas]);
  if (cambiosSinGuardar().length) git(['commit', '-q', '-m', `Volví a ${etiqueta}`]);
  return reconstruir(antes);
}

// Baja la última versión oficial. En la versión pública el programa queda igual al oficial y tus estilos y piezas
// se conservan; lo que hubiera cambiado del programa queda guardado como un punto en el historial.
export function actualizar() {
  if (!hayOrigen()) throw new Error('Esta instalación no está conectada al repositorio oficial.');
  git(['fetch', '-q', 'origin']);
  const oficial = refOficial();
  if (!oficial) throw new Error('No encontré la rama principal del repositorio oficial.');
  if (cambiosSinGuardar().length) { git(['add', '-A']); git(['commit', '-q', '-m', 'Antes de actualizar']); }
  const antes = git(['rev-parse', 'HEAD']).salida;
  if (PUBLICA) {
    if (!git(['merge', '-q', '--ff-only', oficial], { permitirError: true }).ok) {
      git(['merge', '-q', '--no-commit', '-s', 'ours', oficial]);
      git(['restore', `--source=${oficial}`, '--staged', '--worktree', '--', '.', ...['datos', ...TUYO].map((r) => `:(exclude)${r}`)]);
      git(['commit', '-q', '-m', 'Actualización de la Sala']);
    }
    return reconstruir(antes);
  }
  const r = git(['merge', '--no-edit', '-q', oficial], { permitirError: true });
  if (!r.ok) {
    git(['merge', '--abort'], { permitirError: true });
    throw new Error('La versión oficial cambió las mismas partes que modificaste. No se aplicó nada: pedile a tu Claude «actualizá la Sala y resolvé los choques».');
  }
  return reconstruir(antes);
}

// Qué trae de nuevo la versión oficial: estilos (se comparan los catálogos) y lo anotado en novedades.json.
export function novedades() {
  const oficial = hayOrigen() ? refOficial() : null;
  if (!oficial || !Number(git(['rev-list', '--count', `HEAD..${oficial}`], { permitirError: true }).salida)) return { disponible: false };
  const leer = (ref, archivo) => { try { return JSON.parse(git(['show', `${ref}:${archivo}`], { permitirError: true }).salida); } catch { return []; } };
  // Estilos que ya tenías y cambiaron (ficha, muestra o miniatura).
  const tocados = new Set(git(['diff', '--name-only', `HEAD...${oficial}`, '--', 'estilos'], { permitirError: true }).salida.split('\n').map((f) => f.split('/')[1]));
  const ya = new Set(leer('HEAD', 'estilos/catalogo.json').map((e) => e.id));
  const mejorados = leer(oficial, 'estilos/catalogo.json').filter((e) => ya.has(e.id) && tocados.has(e.id));
  const nuevos = (archivo) => { const ya = new Set(leer('HEAD', archivo).map((x) => x.id)); return leer(oficial, archivo).filter((x) => !ya.has(x.id)); };
  return {
    disponible: true,
    estilos: nuevos('estilos/catalogo.json').map((e) => ({ nombre: e.nombre, resumen: e.resumen })),
    mejorados: mejorados.map((e) => ({ nombre: e.nombre })),
    novedades: nuevos('novedades.json').map((n) => n.texto),
  };
}

// Mira si hay actualizaciones al abrir la Sala y cada 6 horas, sin frenar el resto.
export function vigilar() {
  if (!PUBLICA || !hayOrigen()) return;
  const mirar = () => spawn('git', ['fetch', '-q', 'origin'], { cwd: RAIZ_SALA, stdio: 'ignore', windowsHide: true }).on('error', () => {});
  mirar();
  setInterval(mirar, 6 * 3600_000).unref();
}

export function buscarActualizaciones() {
  if (hayOrigen()) git(['fetch', '-q', 'origin'], { permitirError: true });
  return estado();
}

// Después de cambiar el código: reconstruye la pantalla y, si la Sala se abrió con el .bat, se reinicia sola.
// Si cambiaron las dependencias (de la app o del motor), las instala antes.
function reconstruir(antes) {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  for (const dir of ['', 'motor/']) {
    if (!antes || git(['diff', '--quiet', antes, 'HEAD', '--', `${dir}package.json`, `${dir}package-lock.json`], { permitirError: true }).ok) continue;
    const i = spawnSync(npm, ['install', '--no-fund', '--no-audit', '--loglevel=error'], { cwd: path.join(RAIZ_SALA, dir), encoding: 'utf8', shell: process.platform === 'win32', windowsHide: true });
    if (i.status !== 0) return { ...estado(), aviso: 'La versión nueva se bajó, pero no se pudieron instalar sus dependencias. Revisá tu internet y volvé a abrir «Instalar Sala de Edicion.bat»: tus datos no cambian.' };
  }
  const b = spawnSync(npm, ['run', 'build'], { cwd: RAIZ_SALA, encoding: 'utf8', shell: process.platform === 'win32', windowsHide: true });
  const est = estado();
  if (b.status !== 0) return { ...est, aviso: 'El código se cambió, pero no se pudo reconstruir la pantalla. Cerrá la Sala y abrila de nuevo.' };
  if (est.reiniciable) {
    setTimeout(() => process.exit(3), 800); // el .bat la vuelve a abrir
    return { ...est, reiniciando: true };
  }
  return { ...est, aviso: 'Listo. Cerrá la ventana del servidor y abrí la Sala de nuevo para que tome los cambios.' };
}
