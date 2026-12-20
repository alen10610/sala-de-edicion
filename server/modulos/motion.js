// Motion: catálogo de recursos de motion (gráficos 3D, transiciones, textos) que se eligen para cada guion.
// El catálogo vive en EDICION CLOUDE/recursos/catalogo.json (lo mantiene Claude al construir cada recurso);
// la app lo lee y solo cambia el estado y las notas. Antes de sobrescribir, guarda una copia en datos/respaldos.
import fs from 'node:fs';
import path from 'node:path';
import { buscarProyecto } from './proyectos.js';

import { DATOS } from './ajustes.js';
export const ESTADOS_MOTION = ['aprobado', 'en-prueba', 'descartado', 'por-construir', 'idea'];

// La carpeta de EDICION CLOUDE sale del proyecto de reels de la marca personal (datos/config.json).
const carpetaEdicion = () => {
  const p = buscarProyecto('reels-alen');
  if (!p?.carpeta) throw new Error('No encuentro la carpeta de EDICION CLOUDE (proyecto reels-alen en config.json)');
  return p.carpeta;
};
const rutaCatalogo = () => path.join(carpetaEdicion(), 'recursos', 'catalogo.json');

function leerCatalogo() {
  const ruta = rutaCatalogo();
  if (!fs.existsSync(ruta)) return { recursos: [] };
  return JSON.parse(fs.readFileSync(ruta, 'utf8'));
}

function respaldar(ruta) {
  const dir = path.join(DATOS, 'respaldos');
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(ruta, path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}__motion-catalogo.json`));
}

const rutaVista = (r) => (r?.vista?.archivo ? path.join(carpetaEdicion(), r.vista.archivo) : null);

export function listarMotion() {
  if (!buscarProyecto('reels-alen')?.carpeta) return []; // instalación sin el catálogo de motion todavía
  return leerCatalogo().recursos.map((r) => ({ ...r, tieneVista: Boolean(rutaVista(r) && fs.existsSync(rutaVista(r))) }));
}

export function actualizarMotion(id, { estado, notas }) {
  const ruta = rutaCatalogo();
  const catalogo = leerCatalogo();
  const r = catalogo.recursos.find((x) => x.id === id);
  if (!r) throw new Error('Recurso no encontrado');
  if (estado !== undefined) {
    if (!ESTADOS_MOTION.includes(estado)) throw new Error('Estado no válido');
    r.estado = estado;
  }
  if (notas !== undefined) r.notas = String(notas);
  respaldar(ruta);
  fs.writeFileSync(ruta, JSON.stringify(catalogo, null, 2) + '\n', 'utf8');
  return { ...r, tieneVista: Boolean(rutaVista(r) && fs.existsSync(rutaVista(r))) };
}

export function archivoVista(id) {
  const ruta = rutaVista(leerCatalogo().recursos.find((x) => x.id === id));
  return ruta && fs.existsSync(ruta) ? ruta : null;
}
