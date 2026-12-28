// Conexión con el Claude de la persona y estado de sus herramientas externas (conectores MCP).
//
// - «Conectar Claude»: copia las skills de la Sala a ~/.claude/skills (las leen Claude Code y la app de
//   escritorio) y, si hace falta, abre el navegador para iniciar sesión.
// - Herramientas: se leen de `claude mcp list`. La Sala nunca ve claves ni entra a esas cuentas.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ejecutableClaude } from './trabajo.js';
import { PUBLICA, RAIZ_SALA } from './ajustes.js';

const SKILLS = path.join(RAIZ_SALA, '.claude', 'skills');
const DESTINO = path.join(os.homedir(), '.claude', 'skills');

// «reconoce» mira el nombre y la dirección del conector, porque cada persona le puede cambiar el nombre.
const HERRAMIENTAS = [
  { id: 'heygen', nombre: 'HeyGen', para: 'Avatares que hablan e imágenes (Nano Banana)', reconoce: /heygen/i, ignora: /hyperframes/i, buscar: 'HeyGen' },
  { id: 'elevenlabs', nombre: 'ElevenLabs', para: 'Voz en off', reconoce: /elevenlabs/i, buscar: 'ElevenLabs' },
  { id: 'magnific', nombre: 'Magnific (Freepik)', para: 'Imágenes; tiene cupo gratis por día', reconoce: /magnific|freepik/i, buscar: 'Magnific' },
  { id: 'higgsfield', nombre: 'Higgsfield', para: 'Imágenes (Nano Banana) y tomas de video con IA', reconoce: /higgsfield/i, buscar: 'Higgsfield' },
  { id: 'artlist', nombre: 'Artlist', para: 'Música, efectos y tomas de stock con licencia', reconoce: /artlist/i, buscar: 'Artlist' },
  { id: 'drive', nombre: 'Google Drive', para: 'Traer material de las marcas', reconoce: /google drive|drivemcp/i, buscar: 'Google Drive' },
  { id: 'canva', nombre: 'Canva', para: 'Traer logos y diseños que ya tenés en Canva', reconoce: /canva\b/i, ignora: /zoom/i, buscar: 'Canva' },
];

function correr(args, limite = 60_000) {
  const claude = ejecutableClaude();
  if (!claude) return Promise.resolve(null);
  return new Promise((ok) => {
    const porShell = /\.cmd$/i.test(claude);
    const p = spawn(porShell ? `"${claude}"` : claude, args, { cwd: os.homedir(), windowsHide: true, shell: porShell });
    let salida = '';
    const reloj = setTimeout(() => p.kill(), limite);
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (d) => { salida += d; });
    p.on('error', () => { clearTimeout(reloj); ok(null); });
    p.on('close', () => { clearTimeout(reloj); ok(salida); });
  });
}

// ---------- Claude ----------
const nombresSkills = () => (fs.existsSync(SKILLS) ? fs.readdirSync(SKILLS).filter((n) => fs.existsSync(path.join(SKILLS, n, 'SKILL.md'))) : []);
const textoSkill = (n) => fs.readFileSync(path.join(SKILLS, n, 'SKILL.md'), 'utf8').replaceAll('{SALA}', RAIZ_SALA);
const instalada = (n) => { try { return fs.readFileSync(path.join(DESTINO, n, 'SKILL.md'), 'utf8'); } catch { return null; } };

function copiarSkills() {
  for (const n of nombresSkills()) {
    fs.mkdirSync(path.join(DESTINO, n), { recursive: true });
    fs.writeFileSync(path.join(DESTINO, n, 'SKILL.md'), textoSkill(n), 'utf8');
  }
}

// Si ya estaba conectada, después de una actualización deja las skills al día sin volver a pedir nada.
export function refrescarSkills() {
  if (PUBLICA && instalada('sala-de-edicion')?.includes(RAIZ_SALA)) copiarSkills();
}

async function sesion() {
  try { return !!JSON.parse(await correr(['auth', 'status'], 20_000)).loggedIn; } catch { return false; }
}

export async function estadoClaude() {
  const instalado = !!ejecutableClaude();
  const conSesion = instalado && await sesion();
  const skills = nombresSkills();
  const conoceSala = !PUBLICA || (skills.length > 0 && skills.every((n) => instalada(n) === textoSkill(n)));
  return { publica: PUBLICA, instalado, sesion: conSesion, conoceSala, conectado: instalado && conSesion && conoceSala, linkSesion: conSesion ? null : login?.link || null };
}

// Inicio de sesión sin ventana: Claude Code abre el navegador. Si no se abre, la pantalla muestra el link;
// y si la página da un código, se pega en la Sala.
let login = null; // { hijo, link }
function abrirLogin() {
  login?.hijo.kill();
  const claude = ejecutableClaude();
  const porShell = /\.cmd$/i.test(claude);
  const mio = { hijo: spawn(porShell ? `"${claude}"` : claude, ['auth', 'login'], { cwd: os.homedir(), windowsHide: true, shell: porShell }), link: null };
  login = mio;
  let salida = '';
  const leer = (d) => { salida = (salida + d).slice(-8000); mio.link ||= salida.match(/https:\/\/(?:claude\.(?:ai|com)|platform\.claude\.com|console\.anthropic\.com)\/\S+(?=\s)/)?.[0] || null; };
  mio.hijo.stdout.setEncoding('utf8').on('data', leer);
  mio.hijo.stderr.setEncoding('utf8').on('data', leer);
  mio.hijo.stdin.on('error', () => {});
  const fin = () => { clearTimeout(reloj); if (login === mio) login = null; };
  const reloj = setTimeout(() => mio.hijo.kill(), 10 * 60_000);
  mio.hijo.on('error', fin).on('close', fin);
}
export function codigoLogin(codigo) {
  if (!login) throw new Error('El inicio de sesión se cerró. Tocá «Conectar Claude» de nuevo.');
  codigo = String(codigo || '').trim();
  if (!codigo || /\s/.test(codigo)) throw new Error('Pegá el código tal como aparece en la página.');
  login.hijo.stdin.write(`${codigo}\n`);
  return { ok: true };
}
export async function conectarClaude() {
  const claude = ejecutableClaude();
  if (!claude) throw new Error('No encontré Claude Code en esta PC. Volvé a abrir «Instalar Sala de Edicion.bat» y tocá Instalar.');
  if (PUBLICA) copiarSkills();
  const e = await estadoClaude();
  if (!e.sesion) abrirLogin();
  return { ...e, esperandoSesion: !e.sesion };
}

// ---------- Herramientas ----------
let ultimo = null; // { revisado, herramientas }
let enCurso = null;

export function interpretar(texto) {
  const conectores = String(texto || '').split(/\r?\n/).map((l) => l.match(/^(.+?): (.+) - (.+)$/)).filter(Boolean)
    .map(([, nombre, donde, estado]) => ({
      nombre: nombre.replace(/^claude\.ai /, ''), quien: `${nombre} ${donde}`,
      estado: /needs auth/i.test(estado) ? 'autorizar' : /connected/i.test(estado) && !/not connected|fail/i.test(estado) ? 'conectado' : 'falla',
    }));
  const orden = ['conectado', 'autorizar', 'falla'];
  return HERRAMIENTAS.map(({ reconoce, ignora, ...h }) => {
    const suyos = conectores.filter((c) => reconoce.test(c.quien) && !ignora?.test(c.quien)).sort((a, b) => orden.indexOf(a.estado) - orden.indexOf(b.estado));
    return { ...h, estado: suyos[0]?.estado || 'falta', conector: suyos[0]?.nombre || null };
  });
}

async function revisar() {
  const texto = await correr(['mcp', 'list']);
  // Sin respuesta no se sabe: mejor decirlo que mostrar todo como desconectado.
  if (!texto) throw new Error('Claude no respondió. Probá «Revisar de nuevo» en un momento.');
  ultimo = { revisado: new Date().toISOString(), herramientas: interpretar(texto) };
  return ultimo;
}

export async function herramientas({ forzar = false } = {}) {
  if (ultimo && !forzar && Date.now() - Date.parse(ultimo.revisado) < 5 * 60_000) return ultimo;
  if (!(await estadoClaude()).sesion) return { sinClaude: true, herramientas: interpretar('') };
  enCurso ||= revisar().finally(() => { enCurso = null; });
  return enCurso;
}
