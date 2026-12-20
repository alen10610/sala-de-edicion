// Revisar → «Probar con…»: pedir una versión nueva de la misma pieza cambiando el estilo, el avatar,
// la voz en off y/o la música. Cada prueba sale como la versión siguiente (vN+1); la anterior no se toca.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { leerCola, guardarCola } from './cola.js';
import { carpetaPieza } from './rutas.js';
import { leerRevision } from './revision.js';
import * as biblioteca from './biblioteca.js';

const corto = (v, max) => String(v ?? '').trim().slice(0, max);

function leerFichaPieza(proyecto, piezaId) {
  if (proyecto.tipo !== 'piezas') return {};
  const ruta = path.join(carpetaPieza(proyecto, piezaId), 'pieza.json');
  return fs.existsSync(ruta) ? JSON.parse(fs.readFileSync(ruta, 'utf8')) : {};
}

// Qué se usó en una versión: lo anotado por el editor en pieza.json (`usado.<n>`), si no el pedido que la creó.
export function datosVariantes(proyecto, piezaId, version) {
  const ficha = leerFichaPieza(proyecto, piezaId);
  const cola = leerCola();
  const anotado = ficha.usado?.[version];
  const pedido = ficha.pedido ? cola.find((p) => p.id === ficha.pedido) : null;
  const usado = anotado || {
    estilo: pedido?.estilo || ficha.estilo || null,
    voz: pedido ? { motor: pedido.motorVoz || null, id: pedido.voz || null, nota: pedido.vozNota || '' } : null,
    avatar: pedido?.avatar || null,
    musica: pedido?.musica?.archivo || pedido?.musica?.nota || null,
  };
  if (usado.estilo == null && ficha.estilo) usado.estilo = ficha.estilo;

  let marca = null;
  try {
    const id = biblioteca.leerReceta(proyecto.id).marca;
    marca = biblioteca.listarMarcas().find((m) => m.id === id) || null;
  } catch { /* proyecto sin marca */ }

  const enCamino = cola
    .filter((p) => p.tipo === 'variante' && p.proyecto === proyecto.id && p.pieza === piezaId && p.estado !== 'hecho')
    .map((p) => ({ id: p.id, estado: p.estado, desde: p.version, cambios: p.cambios, fecha: p.fecha }));

  return {
    usado,
    marca: marca ? { id: marca.id, nombre: marca.nombre, estilos: marca.preferencias?.estilos || [] } : null,
    enCamino,
  };
}

// Pide la variante: { version, cambios: { estilo?, avatar?, voz?: { motor, id, nota? }, musica? }, nota? }.
export function pedirVariante(proyecto, piezaId, { version, cambios = {}, nota } = {}) {
  const n = Number(version);
  if (!Number.isInteger(n) || n < 1) throw new Error('Elegí la versión de base');
  const limpio = {};
  if (cambios.estilo) limpio.estilo = corto(cambios.estilo, 80);
  if (cambios.avatar) limpio.avatar = corto(cambios.avatar, 80);
  if (cambios.voz?.id || cambios.voz?.nota) {
    limpio.voz = { motor: corto(cambios.voz.motor, 20) || null, id: corto(cambios.voz.id, 80) || null, nota: corto(cambios.voz.nota, 500) };
  }
  if (cambios.musica) limpio.musica = corto(cambios.musica, 500);
  if (!Object.keys(limpio).length) throw new Error('Cambiá al menos una cosa: estilo, avatar, voz o música');

  const gasta = !!(limpio.avatar || limpio.voz);
  const pedido = {
    id: crypto.randomUUID(),
    estado: 'pendiente',
    fecha: new Date().toISOString(),
    tipo: 'variante',
    espacio: proyecto.espacio,
    proyecto: proyecto.id,
    pieza: piezaId,
    nombre: `${leerFichaPieza(proyecto, piezaId).nombre || piezaId} · prueba desde v${n}`,
    version: n,
    cambios: limpio,
    gastaCreditos: gasta,
    nota: corto(nota, 3000),
    comentarios: leerRevision(proyecto, piezaId).comentarios.filter((c) => c.version === n),
  };
  // Sin pisar otros pedidos de la misma pieza: se pueden pedir varias pruebas a la vez.
  const cola = leerCola();
  cola.push(pedido);
  guardarCola(cola);
  return pedido;
}
