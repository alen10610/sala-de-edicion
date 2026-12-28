// Uso de Claude: los límites del plan (5 horas y semana) y lo que gastó la Sala en cada pedido.
//
// - Los porcentajes los informa Claude Code: en cada trabajo de fondo (rate_limit_event) o con `claude -p "/usage"`,
//   que no gasta nada. No se leen claves ni la sesión de la persona.
// - El gasto sale del resultado de cada trabajo. Al retomar una sesión, Claude repite lo ya gastado: se resta.
// - Los dólares son una referencia (precio de lista por uso): con un plan no se cobran aparte.
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { DATOS, enDatos } from './ajustes.js';

const RUTA = enDatos('uso.json');
const HORA = 3600_000;
const VENTANAS = { cinco: { clave: 'five_hour', dura: 5 * HORA }, semana: { clave: 'seven_day', dura: 7 * 24 * HORA } };
const VIEJO = 15 * 60_000; // pasado este tiempo se vuelve a preguntar solo
const MESES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

let datos = { limites: {}, leido: null, gastos: [], sesiones: {} };
try { datos = { ...datos, ...JSON.parse(fs.readFileSync(RUTA, 'utf8')) }; } catch { /* primera vez */ }
const guardar = () => { fs.mkdirSync(DATOS, { recursive: true }); fs.writeFileSync(RUTA, JSON.stringify(datos, null, 2), 'utf8'); };

function anotarLimite(v, pct, reinicia, ahora) {
  if (!Number.isFinite(pct)) return;
  const previo = datos.limites[v];
  datos.limites[v] = { pct: Math.round(pct), reinicia: reinicia || (previo?.reinicia > ahora ? previo.reinicia : null) };
  datos.leido = ahora;
}

/** Sigue un trabajo de fondo: recibe cada evento de Claude y, al cerrar, guarda lo que gastó. */
export function seguir(pedido) {
  const puntos = { cinco: 0, semana: 0 };
  const antes = {};
  const mensajes = new Map(); // por si se corta sin resultado
  let sesion = '', total = null;
  return {
    evento(e, ahora = Date.now()) {
      if (e.session_id) sesion = e.session_id;
      if (e.type === 'rate_limit_event') {
        for (const [v, { clave }] of Object.entries(VENTANAS)) {
          const w = e.rate_limit_info?.unifiedWindows?.[clave];
          if (!w || typeof w.utilization !== 'number') continue;
          const pct = w.utilization * 100;
          if (antes[v]) puntos[v] += antes[v].reinicia === w.resetsAt ? Math.max(0, pct - antes[v].pct) : pct;
          antes[v] = { pct, reinicia: w.resetsAt };
          anotarLimite(v, pct, w.resetsAt ? w.resetsAt * 1000 : null, ahora);
        }
        guardar();
      } else if (e.type === 'assistant' && e.message?.usage) {
        const u = e.message.usage;
        mensajes.set(e.message.id, (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0));
      } else if (e.type === 'result' && e.total_cost_usd > 0) {
        const tokens = Object.values(e.modelUsage || {}).reduce((s, m) => s + (m.inputTokens || 0) + (m.outputTokens || 0) + (m.cacheReadInputTokens || 0) + (m.cacheCreationInputTokens || 0), 0);
        total = { usd: e.total_cost_usd, tokens };
      }
    },
    cerrar(ahora = Date.now()) {
      let gasto;
      if (total) {
        const ya = datos.sesiones[sesion] || { usd: 0, tokens: 0 };
        gasto = { usd: Math.max(0, total.usd - ya.usd), tokens: Math.max(0, total.tokens - ya.tokens) };
        delete datos.sesiones[sesion];
        datos.sesiones[sesion] = total;
        for (const viejo of Object.keys(datos.sesiones).slice(0, -200)) delete datos.sesiones[viejo];
      } else if (mensajes.size) gasto = { usd: null, tokens: [...mensajes.values()].reduce((a, b) => a + b, 0) };
      if (!gasto) return;
      datos.gastos.push({ fecha: ahora, id: pedido.id, nombre: pedido.nombre, usd: gasto.usd, tokens: gasto.tokens, cinco: puntos.cinco, semana: puntos.semana });
      datos.gastos = datos.gastos.filter((g) => ahora - g.fecha < 60 * 24 * HORA);
      guardar();
    },
  };
}

// «Dec 28, 10pm», «Jan 1, 2027, 6:30pm» o «10pm», en la hora de esta PC.
export function leerFecha(texto, ahora = Date.now()) {
  const m = /(?:([A-Z][a-z]{2})[a-z]* (\d{1,2})(?:, (\d{4}))?,?(?: at)? )?(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(texto || '');
  if (!m) return null;
  const hoy = new Date(ahora);
  const mes = m[1] ? MESES.indexOf(m[1].toLowerCase()) : hoy.getMonth();
  if (mes < 0) return null;
  const f = new Date(Number(m[3]) || hoy.getFullYear(), mes, Number(m[2]) || hoy.getDate(), (Number(m[4]) % 12) + (/pm/i.test(m[6]) ? 12 : 0), Number(m[5]) || 0);
  if (f.getTime() <= ahora) { if (!m[1]) f.setDate(f.getDate() + 1); else if (!m[3] && ahora - f.getTime() > 24 * HORA) f.setFullYear(f.getFullYear() + 1); }
  return f.getTime();
}

export function interpretarUso(texto, ahora = Date.now()) {
  const linea = (re) => { const m = re.exec(texto || ''); return m && { pct: Number(m[1]), reinicia: leerFecha(m[2], ahora) }; };
  return { cinco: linea(/current session:\s*(\d+)%[^\n]*?(?:resets ([^\n(]+)|\n|$)/i), semana: linea(/current week \(all models\):\s*(\d+)%[^\n]*?(?:resets ([^\n(]+)|\n|$)/i) };
}

let preguntando = null;
function preguntar(claude) {
  return preguntando ||= new Promise((ok) => {
    const porShell = /\.cmd$/i.test(claude);
    const env = { ...process.env };
    for (const k of ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SESSION_ID']) delete env[k];
    const hijo = spawn(porShell ? `"${claude}"` : claude, ['-p', '/usage', '--output-format', 'json', '--no-session-persistence', '--strict-mcp-config'], { cwd: os.homedir(), env, windowsHide: true, shell: porShell });
    let salida = '';
    hijo.stdin.on('error', () => {});
    hijo.stdin.end();
    hijo.stdout.setEncoding('utf8').on('data', (d) => { salida += d; });
    const reloj = setTimeout(() => hijo.kill(), 45_000);
    const fin = () => {
      clearTimeout(reloj);
      try {
        const ahora = Date.now();
        const r = interpretarUso(JSON.parse(salida).result, ahora);
        for (const v of Object.keys(VENTANAS)) if (r[v]) anotarLimite(v, r[v].pct, r[v].reinicia, ahora);
        if (r.cinco || r.semana) guardar();
      } catch { /* sin plan o sin conexión: quedan los últimos datos */ }
      intento = Date.now();
      preguntando = null;
      ok();
    };
    hijo.on('error', fin).on('close', fin);
  });
}

let intento = 0;
/** Lo que muestra el panel. `forzar` espera el dato nuevo; si no, se renueva de fondo cuando está viejo. */
export async function uso(claude, forzar) {
  if (claude) {
    if (forzar) await preguntar(claude);
    else if (Date.now() - Math.max(datos.leido || 0, intento) > VIEJO) preguntar(claude);
  }
  const ahora = Date.now();
  const ventana = (v) => {
    const l = datos.limites[v];
    const vigente = l?.reinicia > ahora;
    const desde = vigente ? l.reinicia - VENTANAS[v].dura : ahora - VENTANAS[v].dura;
    const g = datos.gastos.filter((x) => x.fecha >= desde);
    return {
      pct: l ? (l.reinicia && !vigente ? 0 : l.pct) : null, reinicia: vigente ? l.reinicia : null,
      sala: { usd: g.reduce((s, x) => s + (x.usd || 0), 0), tokens: g.reduce((s, x) => s + x.tokens, 0), trabajos: g.length, sinPrecio: g.filter((x) => x.usd === null).length, puntos: g.reduce((s, x) => s + (x[v] || 0), 0) },
    };
  };
  return { leido: datos.leido, cinco: ventana('cinco'), semana: ventana('semana'), ultimos: datos.gastos.slice(-5).reverse().map(({ fecha, nombre, usd, tokens }) => ({ fecha, nombre, usd, tokens })) };
}
