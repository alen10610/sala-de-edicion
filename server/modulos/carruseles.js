// Proyectos tipo "carruseles": cada carpeta de exportados/carruseles/<nombre>[ vN]/ con placas 01.png, 02.png…
// Versión 1 = "<nombre>", versión N = "<nombre> vN". La revisión vive en carruseles/sala/<id>/revision.json.
import fs from 'node:fs';
import path from 'node:path';
import { carpetaPieza, slug } from './rutas.js';
import { leerRevision } from './revision.js';
import { agregarPedido } from './cola.js';

// Los carruseles que ya existían antes de la app arrancan "Entregado"; los nuevos, "Para revisar".
const ADOPCION = new Date('2026-11-09T00:00:00-03:00').getTime();

const dirExportados = (proyecto) => path.join(proyecto.carpeta, 'exportados', 'carruseles');
const esPlaca = (a) => /^\d+\.png$/i.test(a);

export function estiloDe(nombre) {
  if (/^alma/i.test(nombre)) return 'alma';
  if (/^comparativa/i.test(nombre)) return 'comparativa';
  return 'clasico';
}
const SERIE = { clasico: 'Clásico', alma: 'Alma editorial', comparativa: 'Comparativa' };

// { id: { nombre, versiones: { n: carpeta } } }
function agrupar(proyecto) {
  const dir = dirExportados(proyecto);
  if (!fs.existsSync(dir)) return {};
  const grupos = {};
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    if (!fs.readdirSync(path.join(dir, ent.name)).some(esPlaca)) continue;
    const m = ent.name.match(/^(.*) v(\d+)$/);
    const base = m ? m[1] : ent.name;
    const n = m ? Number(m[2]) : 1;
    const id = slug(base);
    grupos[id] = grupos[id] || { nombre: base, versiones: {} };
    grupos[id].versiones[n] = path.join(dir, ent.name);
  }
  return grupos;
}

export function piezasCarruseles(proyecto) {
  return Object.entries(agrupar(proyecto)).map(([id, g]) => {
    const versiones = Object.keys(g.versiones).map(Number).sort((a, b) => a - b);
    const ultima = g.versiones[versiones.at(-1)];
    const tieneRevision = fs.existsSync(path.join(carpetaPieza(proyecto, id), 'revision.json'));
    const revision = leerRevision(proyecto, id);
    const nuevo = fs.statSync(ultima).mtimeMs > ADOPCION;
    const estilo = estiloDe(g.nombre);
    return {
      id,
      nombre: g.nombre,
      serie: SERIE[estilo],
      estilo,
      versiones,
      placas: fs.readdirSync(ultima).filter(esPlaca).length,
      estado: tieneRevision ? revision.estado : nuevo ? 'Para revisar' : 'Entregado',
      comentarios: revision.comentarios.length,
    };
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
}

export function carpetaVersion(proyecto, piezaId, n) {
  return agrupar(proyecto)[piezaId]?.versiones[Number(n)] || null;
}

export function placas(proyecto, piezaId, n) {
  const dir = carpetaVersion(proyecto, piezaId, n);
  if (!dir) return [];
  return fs.readdirSync(dir).filter(esPlaca).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
}

export function archivoPlaca(proyecto, piezaId, n, placa) {
  const dir = carpetaVersion(proyecto, piezaId, n);
  if (!dir || !/^\d+\.png$/i.test(placa)) return null;
  const ruta = path.join(dir, placa);
  return fs.existsSync(ruta) ? ruta : null;
}

// "+ Nuevo carrusel": a partir de un tema o texto libre.
export function pedirCarrusel(proyecto, { nombre, tema, estilo, pedidosExtra }) {
  if (proyecto.tipo !== 'carruseles') throw new Error('Este proyecto no es de carruseles');
  if (!String(nombre || '').trim()) throw new Error('Poné un nombre (será el nombre del carrusel)');
  if (!String(tema || '').trim()) throw new Error('Contá de qué tiene que tratar el carrusel');
  return agregarPedido({
    tipo: 'crear',
    origen: 'tema',
    modo: 'carrusel',
    espacio: proyecto.espacio,
    proyecto: proyecto.id,
    nombre: nombre.trim(),
    tema: tema.trim(),
    estilo: ['clasico', 'alma', 'comparativa'].includes(estilo) ? estilo : 'proponer',
    pedidosExtra: String(pedidosExtra || '').trim(),
  });
}
