// Entrega al aprobar: copia la versión aprobada a la carpeta de entrega del proyecto con un nombre prolijo
// y deja la pieza en "Entregado". Nunca pisa un archivo ya entregado: si existe, suma " vN".
import fs from 'node:fs';
import path from 'node:path';
import { buscarProyecto, listarPiezas, archivoVersion } from './proyectos.js';
import { cambiarEstado, registrarEntrega } from './revision.js';
import { leerReceta } from './biblioteca.js';
import { dentroDeRaices } from './archivos.js';
import { placas, archivoPlaca } from './carruseles.js';

export function carpetaEntrega(proyecto) {
  const receta = leerReceta(proyecto.id);
  if (receta.entregas) return receta.entregas;
  if (proyecto.tipo === 'carruseles') return `${proyecto.carpeta}/entregados/carruseles`;
  return `${proyecto.carpeta}/${proyecto.tipo === 'reels' ? 'entregados' : 'ENTREGADOS'}`;
}

const limpio = (s) => String(s).replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();

export function aprobarYEntregar(proyectoId, piezaId, version) {
  const proyecto = buscarProyecto(proyectoId);
  if (!proyecto) throw new Error('Proyecto no encontrado');
  const pieza = (listarPiezas(proyectoId) || []).find((p) => p.id === piezaId);
  if (!pieza) throw new Error('Pieza no encontrada');
  const n = Number(version) || pieza.versiones[pieza.versiones.length - 1];
  const origen = archivoVersion(proyectoId, piezaId, n);
  if (!origen) throw new Error('Esa versión no tiene video exportado');

  cambiarEstado(proyecto, piezaId, 'Aprobado');

  // Carruseles: se copia la carpeta de placas entera a <entregas>/<nombre>[ vN]/.
  if (proyecto.tipo === 'carruseles') {
    if (!dentroDeRaices(carpetaEntrega(proyecto))) throw new Error('La carpeta de entrega tiene que estar dentro de las carpetas habilitadas de la Sala');
    let destinoDir = path.join(carpetaEntrega(proyecto), limpio(pieza.nombre));
    if (fs.existsSync(destinoDir)) destinoDir = `${destinoDir} v${n}`;
    if (fs.existsSync(destinoDir)) throw new Error(`Ya existe ${path.basename(destinoDir)} en la carpeta de entrega`);
    fs.mkdirSync(destinoDir, { recursive: true });
    for (const placa of placas(proyecto, piezaId, n)) fs.copyFileSync(archivoPlaca(proyecto, piezaId, n, placa), path.join(destinoDir, placa));
    cambiarEstado(proyecto, piezaId, 'Entregado');
    return registrarEntrega(proyecto, piezaId, { version: n, archivo: destinoDir.replace(/\\/g, '/') });
  }

  // Reels: "<nombre>.mp4". Piezas: "<proyecto> - <serie> - <nombre>.mp4" dentro de una carpeta por serie.
  const sub = proyecto.tipo === 'reels' ? '' : limpio(pieza.serie || '');
  const base = proyecto.tipo === 'reels'
    ? limpio(pieza.nombre)
    : limpio([proyecto.nombre, pieza.serie && !pieza.nombre.startsWith(pieza.serie) ? pieza.serie : null, pieza.nombre].filter(Boolean).join(' - '));
  if (!dentroDeRaices(carpetaEntrega(proyecto))) throw new Error('La carpeta de entrega tiene que estar dentro de las carpetas habilitadas de la Sala');
  const dir = path.join(carpetaEntrega(proyecto), sub);
  fs.mkdirSync(dir, { recursive: true });
  let destino = path.join(dir, `${base}.mp4`);
  if (fs.existsSync(destino)) destino = path.join(dir, `${base} v${n}.mp4`);
  if (fs.existsSync(destino)) throw new Error(`Ya existe ${path.basename(destino)} en la carpeta de entrega`);
  fs.copyFileSync(origen, destino);

  cambiarEstado(proyecto, piezaId, 'Entregado');
  return registrarEntrega(proyecto, piezaId, { version: n, archivo: destino.replace(/\\/g, '/') });
}
