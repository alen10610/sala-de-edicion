// Preguntas del editor: mientras edita un pedido, Claude puede dejarle preguntas a Alen en la cola.
// El pedido queda "esperando-respuesta"; Alen contesta desde la Sala (opciones, texto o nota de voz)
// y el pedido vuelve a "pendiente" con las respuestas, para que el editor siga desde ahí.
// También el botón «Procesar cola»: abre una ventana con Claude Code que procesa la cola.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { leerCola, guardarCola } from './cola.js';
import { rutaAudio } from './indicaciones.js';
import { leerConfig, carpetasConfig } from './proyectos.js';
import { DATOS, PUBLICA } from './ajustes.js';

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

// Alen contesta: { respuestas: { <idPregunta>: { texto, audio? } } }. Hace falta responder todas las abiertas.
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
  return pedido;
}

// ---------- Botón «Procesar cola» ----------
const SALA = path.resolve(import.meta.dirname, '../..');
const INSTRUCCION = `Procesá la cola de la Sala de Edición: seguí la sección «Cola» de ${path.join(SALA, 'CLAUDE.md')}. `
  + 'Si tenés dudas mientras editás, dejalas como preguntas en el pedido (POST /api/cola/<id>/preguntas) y seguí con otro pedido.';
let ultimaVez = 0;

// Claude Code: el indicado en config.json ("programas.claude") o el de la instalación habitual.
export function ejecutableClaude() {
  const candidatos = [leerConfig().programas?.claude, path.join(os.homedir(), '.local', 'bin', 'claude.exe'), path.join(process.env.APPDATA || '', 'npm', 'claude.cmd'),
    ...(process.env.PATH || '').split(path.delimiter).filter(Boolean).map((d) => path.join(d, 'claude.exe'))]; // p. ej. instalado con winget
  return candidatos.find((c) => c && fs.existsSync(c)) || null;
}

export function estadoProcesar() {
  return { disponible: !!ejecutableClaude(), abiertoHace: ultimaVez ? Math.round((Date.now() - ultimaVez) / 1000) : null };
}

// Abre una ventana de terminal con Claude Code (sesión interactiva: los permisos los aprueba Alen en esa ventana).
// Versión pública: permisos para la sesión que procesa la cola (el programa no se edita; estilos y piezas, sí).
function permisosPublica() {
  const reglas = JSON.parse(fs.readFileSync(path.join(SALA, '.claude', 'settings.json'), 'utf8')).permissions.deny;
  const raiz = '//' + SALA.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, d) => d.toLowerCase());
  const archivo = path.join(DATOS, 'claude-permisos.json');
  fs.writeFileSync(archivo, JSON.stringify({ permissions: { deny: reglas.map((r) => r.replace('Edit(/', `Edit(${raiz}/`)) } }, null, 2));
  return ['--settings', `"${archivo}"`];
}

export function procesarCola() {
  const claude = ejecutableClaude();
  if (!claude) throw new Error('No encontré Claude Code en esta PC. Instalalo (claude.ai/code) y volvé a probar.');
  if (Date.now() - ultimaVez < 20_000) throw new Error('Ya se abrió una ventana hace unos segundos.');
  const pendientes = leerCola().filter((p) => p.estado === 'pendiente');
  const hay = pendientes.length;
  const conInstagram = pendientes.some((p) => p.instagram); // para mirar el perfil usa el Chrome de la persona (extensión Claude in Chrome)
  if (!hay) throw new Error('No hay pedidos pendientes en la cola.');
  const hijo = spawn('cmd.exe', ['/c', 'start', '"Sala · Procesar cola"', '/D', `"${path.win32.normalize(carpetasConfig().trabajo || os.homedir())}"`, `"${claude}"`, '--add-dir', `"${SALA}"`, ...(PUBLICA ? permisosPublica() : []), ...(conInstagram ? ['--chrome'] : []), `"${INSTRUCCION}"`], {
    detached: true, stdio: 'ignore', windowsVerbatimArguments: true, windowsHide: false,
  });
  hijo.unref();
  ultimaVez = Date.now();
  return { ok: true, pendientes: hay };
}
