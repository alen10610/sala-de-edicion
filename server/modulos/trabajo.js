// Claude trabajando de fondo: toma los pedidos de la cola de a uno, sin abrir ventanas.
//
// - Cada pedido es una sesión propia de Claude Code (`claude -p`), con la cuenta de la persona. Si Claude deja
//   preguntas o se corta, se retoma esa misma sesión.
// - Permisos: modo «auto» de Claude Code (un revisor aprueba o frena cada acción). Nunca el modo sin permisos.
//   En la versión pública, además, el programa no se puede editar (.claude/settings.json).
// - El estado de esta PC (sesiones, avance, errores) vive en datos/trabajo.json; el del pedido, en la cola.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { alAgregar, guardarCola, leerCola } from './cola.js';
import { carpetasConfig, leerConfig } from './proyectos.js';
import { INSTRUCCION, anotar, leerMarca, pausar, recordar, resumir } from './avance.js';
import { seguir as seguirGasto } from './uso.js';
import { DATOS, PUBLICA, PUERTO, RAIZ_SALA, enDatos } from './ajustes.js';

const RUTA = enDatos('trabajo.json');
const ESPERA = 6000; // al agregar un pedido, un margen para que termine de cargarse (p. ej. las capturas)
const MAX_CORTES = 3;

let datos = { solo: true, frenada: '', pedidos: {}, historial: [] };
try { datos = { ...datos, ...JSON.parse(fs.readFileSync(RUTA, 'utf8')) }; } catch { /* primera vez */ }
const guardar = () => { fs.mkdirSync(DATOS, { recursive: true }); fs.writeFileSync(RUTA, JSON.stringify(datos, null, 2), 'utf8'); };

let actual = null; // { id, hijo, parado }
let reloj = null;

// Claude Code: el indicado en config.json ("programas.claude") o el de la instalación habitual.
export function ejecutableClaude() {
  const candidatos = [leerConfig().programas?.claude, path.join(os.homedir(), '.local', 'bin', 'claude.exe'), path.join(process.env.APPDATA || '', 'npm', 'claude.cmd'),
    ...(process.env.PATH || '').split(path.delimiter).filter(Boolean).map((d) => path.join(d, 'claude.exe'))]; // p. ej. instalado con winget
  return candidatos.find((c) => c && fs.existsSync(c)) || null;
}

// Versión pública: el programa no se edita; estilos y piezas, sí.
function permisosPublica() {
  const reglas = JSON.parse(fs.readFileSync(path.join(RAIZ_SALA, '.claude', 'settings.json'), 'utf8')).permissions.deny;
  const raiz = '//' + RAIZ_SALA.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, d) => d.toLowerCase());
  const archivo = path.join(DATOS, 'claude-permisos.json');
  fs.writeFileSync(archivo, JSON.stringify({ permissions: { deny: reglas.map((r) => r.replace('Edit(/', `Edit(${raiz}/`)) } }, null, 2));
  return ['--settings', archivo];
}

const nombreDe = (p) => p.nombre || p.pieza || `${p.tipo || 'pedido'} ${p.proyecto || ''}`.trim();

function instruccion(p, retoma) {
  const comun = 'Mientras trabajás, antes de cada etapa escribí una sola frase corta, en español y sin palabras técnicas ni rutas, que diga qué estás haciendo: la persona la ve en el panel. '
    + INSTRUCCION
    + `Si te falta algo que solo la persona puede resolver, dejalo como pregunta con POST http://localhost:${PUERTO}/api/cola/${p.id}/preguntas y terminá: cuando conteste, se retoma esta misma conversación. `
    + 'No abras ventanas ni programas en su pantalla. No termines hasta que el trabajo esté completo (esperá los renders) y el pedido quede en "hecho" o con preguntas. '
    + 'Si algo te impide seguir, no lo esquives: explicá en una frase simple qué falta.';
  if (retoma) return `Retomá el pedido ${p.id} de la Sala de Edición desde donde quedó. ${retoma} Volvé a leerlo en ${enDatos('cola.json')}. ${comun}`;
  return `Trabajás de fondo para la Sala de Edición: nadie ve esta conversación ni puede contestarte acá. Hacé únicamente el pedido con id ${p.id} de ${enDatos('cola.json')}, `
    + `siguiendo la sección «Cola» de ${path.join(RAIZ_SALA, 'CLAUDE.md')}. La Sala está abierta en http://localhost:${PUERTO}. No toques los otros pedidos. ${comun}`;
}

function cambiarEnCola(id, estado) {
  const cola = leerCola();
  const p = cola.find((x) => x.id === id);
  if (p && p.estado !== estado) { p.estado = estado; guardarCola(cola); }
}

function fallo(texto) {
  if (/usage limit|hit your .*limit|limit reached|rate.?limit/i.test(texto)) return { frena: true, mensaje: 'Llegaste al límite de uso de tu plan de Claude. Cuando se renueve, tocá «Seguir» y continúa desde donde quedó.' };
  if (/log ?in|authenticat|oauth|\b401\b|api key/i.test(texto)) return { frena: true, mensaje: 'Tu Claude pide iniciar sesión de nuevo. Entrá a Conexiones, tocá «Conectar Claude» y después «Seguir».' };
  if (/unknown option/i.test(texto)) return { frena: true, mensaje: 'Tu Claude Code es una versión vieja. Abrí «Instalar Sala de Edicion.bat» para ponerlo al día.' };
  if (/overloaded|\b5\d\d\b|network|connection|ENOTFOUND|ECONN/i.test(texto)) return { mensaje: 'Se cortó la conexión con Claude. Tocá «Seguir» para continuar desde donde quedó.' };
  return null;
}

function correr(p) {
  const claude = ejecutableClaude();
  const t = datos.pedidos[p.id];
  const porShell = /\.cmd$/i.test(claude);
  const q = (a) => (porShell ? `"${a}"` : a);
  const nombre = `Sala - ${nombreDe(p)}`.replace(/[^\p{L}\p{N} .,-]/gu, ' ').slice(0, 80);
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'auto', '--disallowedTools', 'AskUserQuestion',
    '--name', nombre, '--add-dir', RAIZ_SALA, DATOS, ...(PUBLICA ? permisosPublica() : []), ...(p.instagram ? ['--chrome'] : []), ...(t.sesion ? ['--resume', t.sesion] : [])];
  const env = { ...process.env, CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: String(3 * 3600_000) }; // un render largo puede tardar
  for (const k of ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SESSION_ID']) delete env[k];

  const retoma = t.sesion ? (t.motivo || 'Se había cortado.') : '';
  Object.assign(t, { estado: 'corriendo', inicio: new Date().toISOString(), mensaje: '', paso: t.sesion ? 'Retomando el pedido' : 'Leyendo el pedido', motivo: '' });
  cambiarEnCola(p.id, 'en proceso');
  guardar();

  const hijo = spawn(q(claude), args.map(q), { cwd: carpetasConfig().trabajo || os.homedir(), env, windowsHide: true, shell: porShell });
  const yo = { id: p.id, hijo, parado: false };
  actual = yo;
  const gasto = seguirGasto({ id: p.id, nombre: nombreDe(p) });
  let resto = '', errores = '', final = null, cerrado = false, frenadas = [];
  hijo.stdin.on('error', () => {});
  hijo.stdin.end(instruccion(p, retoma));
  hijo.stderr.setEncoding('utf8');
  hijo.stderr.on('data', (d) => { errores = (errores + d).slice(-4000); });
  hijo.stdout.setEncoding('utf8');
  hijo.stdout.on('data', (d) => {
    const lineas = (resto + d).split('\n');
    resto = lineas.pop();
    for (const l of lineas) {
      let e; try { e = JSON.parse(l); } catch { continue; }
      gasto.evento(e);
      if (e.session_id && t.sesion !== e.session_id) { t.sesion = e.session_id; guardar(); }
      if (e.type === 'assistant' && !e.parent_tool_use_id) {
        const texto = (e.message?.content || []).filter((c) => c.type === 'text').map((c) => c.text.trim()).filter(Boolean).pop();
        if (texto) {
          const { texto: frase, marca } = leerMarca(texto.replace(/[*`#]/g, ''));
          if (frase) t.paso = frase.slice(0, 280);
          anotar(t, marca);
          guardar();
        }
      } else if (e.type === 'system' && e.subtype === 'permission_denied') frenadas.push(String(e.tool_name || ''));
      else if (e.type === 'result') final = e;
    }
  });

  const terminar = (errorArranque) => {
    if (cerrado) return;
    cerrado = true;
    actual = null;
    pausar(t);
    gasto.cerrar();
    const pedido = leerCola().find((x) => x.id === p.id);
    const texto = [final?.is_error ? final.result || final.subtype : '', (final?.errors || []).join(' '), final ? '' : errores, errorArranque || ''].join(' ');
    if (t.estado === 'fila') { /* contestaron las preguntas antes de que terminara: ya está en la fila */ }
    else if (!pedido || pedido.estado === 'hecho') { t.estado = 'listo'; if (pedido) recordar(datos.historial, pedido, t); }
    else if (pedido.estado === 'esperando-respuesta') t.estado = 'preguntas';
    else {
      cambiarEnCola(p.id, 'pendiente');
      if (yo.parado) Object.assign(t, { estado: 'pausa', mensaje: 'Lo detuviste. Tocá «Seguir» para continuar desde donde quedó.' });
      else if (/no conversation found/i.test(texto) && t.sesion) Object.assign(t, { estado: 'fila', sesion: '' }); // la sesión vieja ya no está: empieza de nuevo
      else {
        const f = fallo(texto);
        const dicho = !final?.is_error && final?.result ? leerMarca(String(final.result)).texto.replace(/[*`#]/g, '').replace(/\s+/g, ' ').slice(0, 400) : '';
        Object.assign(t, { estado: 'fallo', mensaje: f?.mensaje || dicho || 'Claude no pudo terminar este pedido. Tocá «Seguir» para que lo intente de nuevo.',
          detalle: [texto.trim(), frenadas.length ? `Acciones frenadas por seguridad: ${frenadas.join(', ')}` : ''].filter(Boolean).join('\n').slice(0, 2000) });
        if (f?.frena) datos.frenada = f.mensaje;
      }
    }
    guardar();
    programar(500);
  };
  hijo.on('error', (e) => terminar(e.message));
  hijo.on('close', () => terminar());
}

function siguiente() {
  if (actual || datos.frenada || !ejecutableClaude()) return;
  const p = leerCola().find((x) => x.estado === 'pendiente' && datos.pedidos[x.id]?.estado === 'fila');
  if (p) correr(p);
}
function programar(ms = ESPERA) {
  clearTimeout(reloj);
  reloj = setTimeout(() => { try { siguiente(); } catch (e) { console.error('Trabajo de fondo:', e.message); } }, ms);
}
// Hay material subiéndose para un pedido recién creado: se espera un poco más.
export const demorar = () => { if (!actual) programar(); };

function aLaFila(id, motivo = '') {
  datos.pedidos[id] = { ...datos.pedidos[id], estado: 'fila', mensaje: '', detalle: '', paso: '', cortes: 0, motivo };
}

alAgregar.push((p) => {
  if (!datos.solo || p.esperar) return;
  aLaFila(p.id);
  guardar();
  programar();
});

// La persona contestó las preguntas: sigue solo.
export function contestado(id) {
  aLaFila(id, 'La persona ya contestó tus preguntas: están en preguntas[].respuesta.');
  guardar();
  programar(300);
}

// Botón: procesa todo lo pendiente, o un solo pedido.
export function procesar(id) {
  if (!ejecutableClaude()) throw new Error('No encontré Claude Code en esta PC. Volvé a abrir «Instalar Sala de Edicion.bat» y tocá Instalar.');
  const pendientes = leerCola().filter((p) => p.estado === 'pendiente' && (!id || p.id === id));
  if (!pendientes.length) throw new Error(actual ? 'Claude ya está trabajando en lo que hay.' : 'No hay pedidos pendientes.');
  datos.frenada = '';
  for (const p of pendientes) aLaFila(p.id, datos.pedidos[p.id]?.motivo);
  guardar();
  programar(100);
  return estado();
}

export function detener() {
  if (!actual) throw new Error('Claude no está trabajando en este momento.');
  actual.parado = true;
  // Los que esperan turno también quedan quietos: se retoman con el botón.
  for (const t of Object.values(datos.pedidos)) if (t.estado === 'fila') t.estado = 'pausa';
  spawn('taskkill', ['/PID', String(actual.hijo.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on('error', () => actual?.hijo.kill());
  return { ok: true };
}

export function ajustar({ solo } = {}) {
  datos.solo = !!solo;
  guardar();
  return estado();
}

export const trabajando = () => !!actual;

export function estado() {
  const pedidos = leerCola().filter((p) => p.estado !== 'hecho').map((p) => {
    const t = datos.pedidos[p.id] || {};
    return { id: p.id, nombre: nombreDe(p), tipo: p.tipo, marca: p.marca || null, proyecto: p.proyecto || null, pieza: p.pieza || null, avance: resumir(p, t, datos.historial), cola: p.estado, estado: t.estado || null, paso: t.paso || '', mensaje: t.mensaje || '', detalle: t.detalle || '', inicio: t.inicio || null };
  });
  return { disponible: !!ejecutableClaude(), solo: datos.solo, frenada: datos.frenada, trabajando: actual?.id || null, pedidos };
}

// Al prender la Sala: lo que se cortó a mitad de camino sigue solo.
export function iniciar() {
  const cola = leerCola();
  for (const [id, t] of Object.entries(datos.pedidos)) {
    const p = cola.find((x) => x.id === id);
    if (!p || p.estado === 'hecho') { delete datos.pedidos[id]; continue; }
    if (t.estado !== 'corriendo') continue;
    if (p.estado === 'esperando-respuesta') { t.estado = 'preguntas'; continue; }
    cambiarEnCola(id, 'pendiente');
    t.cortes = (t.cortes || 0) + 1;
    if (t.cortes >= MAX_CORTES) Object.assign(t, { estado: 'fallo', mensaje: 'Se cortó varias veces seguidas. Tocá «Seguir» para intentarlo de nuevo.' });
    else Object.assign(t, { estado: 'fila', motivo: 'La Sala se cerró mientras trabajabas.' });
  }
  guardar();
  programar(3000);
}
