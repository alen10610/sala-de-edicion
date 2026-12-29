// Preguntas del editor: mientras edita un pedido, Claude puede dejarle preguntas a la persona en la cola.
// El pedido queda "esperando-respuesta"; la persona contesta desde la Sala (opciones, texto o nota de voz)
// y el pedido vuelve a "pendiente" con las respuestas, para que el editor siga desde ahí.
// El trabajo de Claude (de fondo) está en trabajo.js.
import crypto from 'node:crypto';
import { leerCola, guardarCola } from './cola.js';
import { rutaAudio } from './indicaciones.js';
import { contestado } from './trabajo.js';

const corto = (v, max) => String(v ?? '').trim().slice(0, max);

function buscarPedido(cola, id) {
  const pedido = cola.find((p) => p.id === id);
  if (!pedido) throw new Error('Pedido no encontrado');
  return pedido;
}

// El editor deja una o varias preguntas: { preguntas: [{ texto, contexto?, opciones?: [] }] }.
export function preguntar(id, { preguntas } = {}) {
  const lista = (Array.isArray(preguntas) ? preguntas : []).slice(0, 20).map((q) => ({
    id: crypto.randomUUID(),
    texto: corto(q?.texto, 2000),
    contexto: corto(q?.contexto, 3000) || undefined,
    opciones: Array.isArray(q?.opciones) ? q.opciones.map((o) => corto(o, 300)).filter(Boolean).slice(0, 8) : [],
    fecha: new Date().toISOString(),
  })).filter((q) => q.texto);
  if (!lista.length) throw new Error('Mandá al menos una pregunta con texto');
  const cola = leerCola();
  const pedido = buscarPedido(cola, id);
  if (pedido.estado === 'hecho') throw new Error('Ese pedido ya está hecho');
  pedido.preguntas = [...(pedido.preguntas || []), ...lista];
  pedido.estado = 'esperando-respuesta';
  guardarCola(cola);
  return pedido;
}

// La persona contesta: { respuestas: { <idPregunta>: { texto, audio? } } }. Hace falta responder todas las abiertas.
export function responder(id, { respuestas } = {}) {
  const cola = leerCola();
  const pedido = buscarPedido(cola, id);
  if (pedido.estado !== 'esperando-respuesta') throw new Error('Ese pedido no está esperando respuestas');
  const abiertas = (pedido.preguntas || []).filter((q) => !q.respuesta);
  for (const q of abiertas) {
    const r = respuestas?.[q.id] || {};
    const texto = corto(r.texto, 5000);
    const audio = r.audio ? rutaAudio(r.audio) : null;
    if (!texto && !audio) throw new Error(`Falta responder: «${q.texto.slice(0, 60)}»`);
    q.respuesta = { texto, ...(audio ? { audio } : {}), fecha: new Date().toISOString() };
  }
  pedido.estado = 'pendiente';
  pedido.respondido = new Date().toISOString();
  guardarCola(cola);
  contestado(id);
  return pedido;
}
