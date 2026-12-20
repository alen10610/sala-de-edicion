// Lee datos/config.json y arma la lista de piezas de cada proyecto.
import fs from 'node:fs';
import path from 'node:path';
import { leerRevision, fechaEntrega } from './revision.js';
import { piezasCarruseles, archivoPlaca, placas } from './carruseles.js';

import { enDatos } from './ajustes.js';
const CONFIG = enDatos('config.json');

// Sin config.json (instalación nueva) la Sala arranca vacía hasta que se completa el primer arranque.
export function leerConfig() {
  if (!fs.existsSync(CONFIG)) return { raicesArchivos: [], espacios: [] };
  return JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
}

// Carpetas de esta instalación (config.json → "carpetas"). Lo que falta cae en la primera raíz de archivos.
// trabajo: donde se abre Claude para procesar la cola · musica · referencias (estilos de referencia)
// clientes (donde se eligen las carpetas de las marcas) · grabaciones (mentorías / Meet).
export function carpetasConfig() {
  const config = leerConfig();
  const base = (config.raicesArchivos || [])[0] || '';
  const c = config.carpetas || {};
  return Object.fromEntries(['trabajo', 'musica', 'referencias', 'clientes', 'grabaciones'].map((k) => [k, c[k] || base]));
}

export function buscarProyecto(proyectoId) {
  for (const espacio of leerConfig().espacios) {
    const p = espacio.proyectos.find((x) => x.id === proyectoId);
    if (p) return { ...p, espacio: espacio.id };
  }
  return null;
}

// Windows no admite ? : " * < > | en nombres de archivo: se comparan sin ellos.
const normalizar = (s) => s.replace(/[?:"*<>|]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// Serie a partir del prefijo del nombre: "FN05 - ..." → "FN"; "01 - ..." → "Clips".
function serieDe(nombre) {
  const m = nombre.match(/^([A-Za-z]+)\d/);
  return m ? m[1].toUpperCase() : 'Clips';
}

// Versiones exportadas: "<nombre>.mp4" = v1, "<nombre> vN.mp4" = vN.
function versionesDe(nombre, exportados) {
  const base = normalizar(nombre);
  const versiones = [];
  for (const archivo of exportados) {
    if (!archivo.toLowerCase().endsWith('.mp4')) continue;
    const sinExt = normalizar(archivo.slice(0, -4));
    if (sinExt === base) versiones.push({ n: 1, archivo });
    const m = sinExt.match(/^(.*) v(\d+)$/);
    if (m && m[1] === base) versiones.push({ n: Number(m[2]), archivo });
  }
  return versiones.sort((a, b) => a.n - b.n);
}

function piezasReels(proyecto) {
  const trabajo = path.join(proyecto.carpeta, 'trabajo');
  const exportados = fs.readdirSync(path.join(proyecto.carpeta, 'exportados'));
  const piezas = [];
  for (const id of fs.readdirSync(trabajo)) {
    const clip = path.join(trabajo, id, 'clip.json');
    if (!fs.existsSync(clip)) continue;
    const { nombre } = JSON.parse(fs.readFileSync(clip, 'utf8'));
    if (!nombre) continue;
    const versiones = versionesDe(nombre, exportados);
    const revision = leerRevision(proyecto, id);
    piezas.push({
      id,
      nombre,
      serie: serieDe(nombre),
      versiones: versiones.map((v) => v.n),
      estado: revision.estado,
      comentarios: revision.comentarios.length,
    });
  }
  return piezas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
}

// Proyectos tipo "piezas": <carpeta>/piezas/<id>/pieza.json + versiones/<nombre> vN.mp4.
// pieza.json también puede tener "versiones": { "1": "<ruta a un mp4 que vive en otra carpeta>" }
// (piezas importadas: se ven en la app sin copiar el video).
function versionesExternas(dirPieza) {
  const ficha = path.join(dirPieza, 'pieza.json');
  if (!fs.existsSync(ficha)) return {};
  const { versiones } = JSON.parse(fs.readFileSync(ficha, 'utf8'));
  return versiones && typeof versiones === 'object' ? versiones : {};
}

// Los videos de cada versión se guardan con el nombre de la pieza (el del guion): "<nombre> vN.mp4".
// Así, fuera de la Sala, se sabe cuál es cuál. Los "vN.mp4" sueltos (viejos, o del editor) se renombran solos.
const nombreArchivo = (s) => String(s).replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 150);
const VERSION = /^(?:(.*) )?v(\d+)\.mp4$/i;

function archivosDeVersiones(dirPieza) {
  const dir = path.join(dirPieza, 'versiones');
  if (!fs.existsSync(dir)) return {};
  const porVersion = {};
  for (const a of fs.readdirSync(dir)) {
    const m = a.match(VERSION);
    if (!m) continue;
    // Si conviven "v2.mp4" y "<nombre> v2.mp4", gana el que tiene nombre.
    if (!porVersion[m[2]] || m[1]) porVersion[Number(m[2])] = path.join(dir, a);
  }
  return porVersion;
}

function nombrarVersiones(dirPieza, nombre) {
  const base = nombreArchivo(nombre || '');
  if (!base) return;
  for (const [n, ruta] of Object.entries(archivosDeVersiones(dirPieza))) {
    if (!/^v\d+\.mp4$/i.test(path.basename(ruta))) continue;
    const destino = path.join(path.dirname(ruta), `${base} v${n}.mp4`);
    if (fs.existsSync(destino)) continue;
    try { fs.renameSync(ruta, destino); } catch { /* en uso (se está reproduciendo): se renombra la próxima vez */ }
  }
}

function versionesGenericas(dirPieza) {
  const propias = Object.keys(archivosDeVersiones(dirPieza)).map(Number);
  const externas = Object.entries(versionesExternas(dirPieza)).filter(([, r]) => fs.existsSync(r)).map(([n]) => Number(n));
  return [...new Set([...propias, ...externas])].sort((a, b) => a - b);
}

function piezasGenericas(proyecto) {
  const raiz = path.join(proyecto.carpeta, 'piezas');
  if (!fs.existsSync(raiz)) return [];
  const piezas = [];
  for (const id of fs.readdirSync(raiz)) {
    const ficha = path.join(raiz, id, 'pieza.json');
    if (!/^[\w-]+$/.test(id) || !fs.existsSync(ficha)) continue;
    const datos = JSON.parse(fs.readFileSync(ficha, 'utf8'));
    nombrarVersiones(path.join(raiz, id), datos.nombre);
    const revision = leerRevision(proyecto, id);
    piezas.push({
      id,
      nombre: datos.nombre || id,
      serie: datos.serie || 'Piezas',
      combinacion: datos.combinacion || null,
      estilo: datos.estilo || null,
      versiones: versionesGenericas(path.join(raiz, id)),
      estado: revision.estado,
      comentarios: revision.comentarios.length,
    });
  }
  return piezas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
}

export function listarPiezas(proyectoId) {
  const proyecto = buscarProyecto(proyectoId);
  if (!proyecto) return null;
  const piezas =
    proyecto.tipo === 'reels' ? piezasReels(proyecto)
    : proyecto.tipo === 'piezas' ? piezasGenericas(proyecto)
    : proyecto.tipo === 'carruseles' ? piezasCarruseles(proyecto)
    : [];
  // Entregadas: fecha de entrega para ordenarlas en el tablero (las importadas sin fecha usan la del archivo de su última versión).
  for (const p of piezas) {
    if (p.estado !== 'Entregado') continue;
    let fecha = fechaEntrega(leerRevision(proyecto, p.id));
    if (!fecha && p.versiones?.length) {
      const archivo = archivoVersion(proyecto.id, p.id, Math.max(...p.versiones));
      if (archivo && fs.existsSync(archivo)) fecha = fs.statSync(archivo).mtime.toISOString();
    }
    p.entregado = fecha;
  }
  return piezas;
}

// Proyecto nuevo (tipo "piezas") dentro de un espacio. Se guarda en datos/config.json.
export function crearProyecto(espacioId, { nombre, carpeta, marca }) {
  const config = leerConfig();
  const espacio = config.espacios.find((e) => e.id === espacioId);
  if (!espacio) throw new Error('Espacio no encontrado');
  if (!String(nombre || '').trim()) throw new Error('Poné un nombre al proyecto');
  if (!carpeta || !fs.existsSync(carpeta) || !fs.statSync(carpeta).isDirectory()) throw new Error('Elegí una carpeta que exista');
  const base = nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'proyecto';
  const usados = new Set(config.espacios.flatMap((e) => e.proyectos.map((p) => p.id)));
  let id = base;
  for (let n = 2; usados.has(id); n++) id = `${base}-${n}`;
  const proyecto = { id, nombre: nombre.trim(), tipo: 'piezas', marca: marca || null, carpeta: carpeta.replace(/\\/g, '/') };
  espacio.proyectos.push(proyecto);
  fs.writeFileSync(CONFIG, JSON.stringify(config, null, 2) + '\n', 'utf8');
  return proyecto;
}

// Ruta del archivo de una versión (nunca se acepta una ruta que venga del navegador).
export function archivoVersion(proyectoId, piezaId, n) {
  const proyecto = buscarProyecto(proyectoId);
  // Carruseles: la "versión" se representa con su primera placa (sirve de miniatura).
  if (proyecto?.tipo === 'carruseles') return archivoPlaca(proyecto, piezaId, n, placas(proyecto, piezaId, n)[0] || '');
  if (proyecto?.tipo === 'piezas') {
    if (!/^[\w-]+$/.test(piezaId) || !/^\d+$/.test(String(n))) return null;
    const dirPieza = path.join(proyecto.carpeta, 'piezas', piezaId);
    const ruta = archivosDeVersiones(dirPieza)[Number(n)];
    if (ruta && fs.existsSync(ruta)) return ruta;
    const externa = versionesExternas(dirPieza)[String(n)];
    return externa && fs.existsSync(externa) ? externa : null;
  }
  if (!proyecto || proyecto.tipo !== 'reels') return null;
  const clip = path.join(proyecto.carpeta, 'trabajo', piezaId, 'clip.json');
  if (!/^[\w-]+$/.test(piezaId) || !fs.existsSync(clip)) return null;
  const { nombre } = JSON.parse(fs.readFileSync(clip, 'utf8'));
  const exportados = fs.readdirSync(path.join(proyecto.carpeta, 'exportados'));
  const v = versionesDe(nombre, exportados).find((x) => x.n === Number(n));
  return v ? path.join(proyecto.carpeta, 'exportados', v.archivo) : null;
}
