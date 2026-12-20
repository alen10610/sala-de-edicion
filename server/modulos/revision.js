// Estado y comentarios de cada pieza: revision.json dentro de su carpeta de trabajo.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { carpetaPieza } from './rutas.js';

export const ESTADOS = ['En edición', 'Para revisar', 'Rehacer', 'Aprobado', 'Entregado'];
// Las piezas que ya estaban exportadas antes de la app arrancan como entregadas.
const ESTADO_INICIAL = 'Entregado';

function rutaRevision(proyecto, piezaId) {
  return path.join(carpetaPieza(proyecto, piezaId), 'revision.json');
}

export function leerRevision(proyecto, piezaId) {
  const ruta = rutaRevision(proyecto, piezaId);
  if (!fs.existsSync(ruta)) return { estado: ESTADO_INICIAL, comentarios: [], historial: [] };
  return JSON.parse(fs.readFileSync(ruta, 'utf8'));
}

function guardar(proyecto, piezaId, revision) {
  fs.mkdirSync(path.dirname(rutaRevision(proyecto, piezaId)), { recursive: true }); // carruseles: la carpeta se crea con el primer comentario
  fs.writeFileSync(rutaRevision(proyecto, piezaId), JSON.stringify(revision, null, 2), 'utf8');
}

export function cambiarEstado(proyecto, piezaId, estado) {
  if (!ESTADOS.includes(estado)) throw new Error('Estado inválido');
  const r = leerRevision(proyecto, piezaId);
  r.historial.push({ de: r.estado, a: estado, fecha: new Date().toISOString() });
  r.estado = estado;
  guardar(proyecto, piezaId, r);
  return r;
}

export function agregarComentario(proyecto, piezaId, datos) {
  const r = leerRevision(proyecto, piezaId);
  const c = {
    id: crypto.randomUUID(),
    version: Number(datos.version) || 1,
    desde: Number(datos.desde) || 0,
    hasta: datos.hasta == null ? null : Number(datos.hasta),
    tipo: datos.tipo === 'bien' ? 'bien' : 'mal',
    texto: String(datos.texto || '').trim(),
    regla: Boolean(datos.regla),
    ...(datos.placa != null ? { placa: Number(datos.placa) || 0 } : {}), // carruseles: 0 = comentario general
    fecha: new Date().toISOString(),
  };
  if (!c.texto) throw new Error('El comentario está vacío');
  r.comentarios.push(c);
  guardar(proyecto, piezaId, r);
  return r;
}

export function borrarComentario(proyecto, piezaId, comentarioId) {
  const r = leerRevision(proyecto, piezaId);
  r.comentarios = r.comentarios.filter((c) => c.id !== comentarioId);
  guardar(proyecto, piezaId, r);
  return r;
}

// Fecha en que se entregó: la última entrega registrada o el último paso a "Entregado" (null si no hay ninguna).
export function fechaEntrega(r) {
  const fechas = [...(r.entregas || []).map((e) => e.fecha), ...(r.historial || []).filter((h) => h.a === 'Entregado').map((h) => h.fecha)];
  return fechas.filter(Boolean).sort().pop() || null;
}

export function registrarEntrega(proyecto, piezaId, entrega) {
  const r = leerRevision(proyecto, piezaId);
  r.entregas = [...(r.entregas || []), { ...entrega, fecha: new Date().toISOString() }];
  guardar(proyecto, piezaId, r);
  return r;
}
