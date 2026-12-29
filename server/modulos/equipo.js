// Modo equipo: varias Salas (una por PC) comparten los mismos datos a través de Supabase.
//
// Cómo funciona:
// - Cada archivo de datos compartido (marcas, cola, guiones, reglas, estilos, catálogos, recetas,
//   indicaciones y los espacios de config.json) es un documento en la tabla sala_documentos.
// - La Sala sigue leyendo y escribiendo sus archivos JSON como siempre. Cada pocos segundos este
//   módulo trae lo que cambió en Supabase y sube lo que cambió acá (con control de versión).
// - Las rutas de archivos cambian de PC a PC: al subir, las que empiezan con una raíz compartida
//   (p. ej. la carpeta del equipo en Google Drive) se guardan como «{EQUIPO}/...»; al bajar, cada PC
//   las vuelve a armar con su propia ruta.
// - Si dos personas cambian lo mismo a la vez, gana la versión que llegó primero a Supabase y la
//   otra queda guardada en datos/respaldos/conflictos/ (y la Sala muestra un aviso).
//
// Nada de esto corre si config.json no tiene «equipo.activo».
// La sesión (tokens de Supabase) queda en datos/equipo-sesion.json, solo en esta PC.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DATOS, enDatos } from './ajustes.js';

// Proyecto de Supabase del equipo. La clave publicable es pública por diseño: los permisos los ponen
// las políticas de las tablas sala_* (solo miembros del equipo). Cada equipo usa su propio proyecto
// (se conecta en Sala → Equipo y queda en config.json → equipo.url / equipo.clave); este valor es el
// del equipo principal y la versión comunidad lo deja vacío.
export const SUPABASE_POR_DEFECTO = {
  url: '',
  clave: '',
};

const SESION = enDatos('equipo-sesion.json');
const ESTADO = enDatos('equipo-estado.json');
const CONFLICTOS = enDatos('respaldos', 'conflictos');
const CADA_MS = 4000;

// Claves de config.json que son de cada PC y nunca se comparten.
const CONFIG_LOCAL = ['raicesArchivos', 'carpetas', 'programas', 'equipo'];

// ---------- configuración y sesión ----------

function leerJsonSeguro(f, porDefecto) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return porDefecto; }
}
function escribirJson(f, datos) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(datos, null, 2) + '\n', 'utf8');
}
const leerConfig = () => leerJsonSeguro(enDatos('config.json'), {});
function guardarEquipoEnConfig(equipo) {
  const c = leerConfig();
  c.equipo = { ...(c.equipo || {}), ...equipo };
  escribirJson(enDatos('config.json'), c);
}
export function configEquipo() {
  const e = leerConfig().equipo || {};
  return { ...SUPABASE_POR_DEFECTO, ...e, raices: e.raices || [] };
}
const leerSesion = () => leerJsonSeguro(SESION, null);
const guardarSesion = (s) => escribirJson(SESION, s);

// ---------- llamadas a Supabase (sin librerías: fetch) ----------

async function pedir(ruta, { metodo = 'GET', cuerpo, token, encabezados = {} } = {}) {
  const { url, clave } = configEquipo();
  if (!url || !clave) throw new Error('Falta conectar el Supabase del equipo (paso 1 de la sección Equipo).');
  const r = await fetch(url + ruta, {
    method: metodo,
    headers: {
      apikey: clave,
      Authorization: `Bearer ${token || clave}`,
      'Content-Type': 'application/json',
      ...encabezados,
    },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  let datos = null;
  try { datos = texto ? JSON.parse(texto) : null; } catch { datos = texto; }
  if (!r.ok) {
    const msg = (datos && (datos.msg || datos.message || datos.error_description || datos.error)) || `HTTP ${r.status}`;
    const err = new Error(traducirError(String(msg)));
    err.status = r.status;
    throw err;
  }
  return datos;
}
function traducirError(m) {
  if (/invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(m)) return 'Falta confirmar el correo: abrí el mail que te mandó Supabase y volvé a entrar.';
  if (/user already registered/i.test(m)) return 'Ese correo ya tiene cuenta: usá «Entrar».';
  if (/password should be/i.test(m)) return 'La contraseña tiene que tener al menos 6 caracteres.';
  return m;
}

function guardarTokens(d) {
  const s = {
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expira: Date.now() + (d.expires_in || 3600) * 1000,
    usuario: { id: d.user?.id, email: d.user?.email },
  };
  guardarSesion(s);
  return s;
}

// Token vigente (lo renueva si está por vencer). null si no hay sesión.
async function token() {
  const s = leerSesion();
  if (!s?.refresh_token) return null;
  if (Date.now() < s.expira - 120000) return s.access_token;
  const d = await pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: s.refresh_token } });
  return guardarTokens(d).access_token;
}
const rpc = async (nombre, args) => pedir(`/rest/v1/rpc/${nombre}`, { metodo: 'POST', cuerpo: args, token: await token() });
const consultar = async (ruta) => pedir(`/rest/v1/${ruta}`, { token: await token() });

// ---------- conectar el proyecto de Supabase del equipo ----------

// Revisa que el proyecto tenga las tablas de la Sala (docs/supabase-equipo.sql) y lo guarda.
export async function conectarSupabase(url, clave) {
  url = String(url || '').trim().replace(/\/+$/, '');
  clave = String(clave || '').trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) throw new Error('La URL tiene que ser como https://xxxx.supabase.co (Supabase → Project Settings → API).');
  if (!clave) throw new Error('Falta la clave publicable (Supabase → Project Settings → API Keys).');
  const r = await fetch(`${url}/rest/v1/sala_equipos?select=id&limit=1`, { headers: { apikey: clave, Authorization: `Bearer ${clave}` } });
  if (r.status === 401 || r.status === 403) throw new Error('Supabase no aceptó la clave: copiá la clave «publishable» (o «anon») del proyecto.');
  if (!r.ok) throw new Error('El proyecto no tiene las tablas de la Sala: pegá el archivo docs/supabase-equipo.sql en Supabase → SQL Editor y tocá «Run».');
  const anterior = configEquipo();
  if (anterior.url !== url) { detener(); try { fs.unlinkSync(SESION); } catch {} }
  guardarEquipoEnConfig({ url, clave, activo: anterior.url === url ? anterior.activo : false });
  return estado();
}

// ---------- cuenta y equipo ----------

export async function entrar(email, contrasena) {
  const d = await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email, password: contrasena } });
  guardarTokens(d);
  await rpc('sala_aceptar_invitaciones', {});
  return estado();
}

export async function crearCuenta(email, contrasena) {
  const d = await pedir('/auth/v1/signup', { metodo: 'POST', cuerpo: { email, password: contrasena } });
  if (d?.access_token) { guardarTokens(d); await rpc('sala_aceptar_invitaciones', {}); return { ...(await estado()), confirmar: false }; }
  return { ...(await estado()), confirmar: true }; // Supabase mandó un mail de confirmación
}

export function salir() {
  detener();
  try { fs.unlinkSync(SESION); } catch {}
  guardarEquipoEnConfig({ activo: false });
  return { ok: true };
}

export async function misEquipos() {
  if (!leerSesion()) return [];
  const s = leerSesion();
  const filas = await consultar(`sala_miembros?select=equipo_id,rol,nombre,sala_equipos(nombre)&user_id=eq.${s.usuario.id}`);
  return filas.map((f) => ({ id: f.equipo_id, nombre: f.sala_equipos?.nombre, rol: f.rol, miNombre: f.nombre }));
}

export async function crearEquipo(nombre, miNombre) {
  const id = await rpc('sala_crear_equipo', { p_nombre: nombre, p_mi_nombre: miNombre });
  return { id };
}

// Une esta Sala a un equipo. raiz = carpeta del equipo en esta PC (Google Drive).
export async function unirse({ equipoId, raiz }) {
  const raices = raiz ? [{ token: '{EQUIPO}', ruta: normalizar(raiz) }] : configEquipo().raices;
  guardarEquipoEnConfig({ activo: true, equipoId, raices });
  if (raiz) agregarRaizArchivos(raiz);
  escribirJson(ESTADO, { versiones: {}, hashes: {}, ultimo: null });
  ultimoError = null;
  await sincronizar({ primera: true });
  iniciar();
  return estado();
}

function agregarRaizArchivos(raiz) {
  const c = leerConfig();
  const r = normalizar(raiz);
  c.raicesArchivos = c.raicesArchivos || [];
  if (!c.raicesArchivos.some((x) => normalizar(x).toLowerCase() === r.toLowerCase())) c.raicesArchivos.push(r);
  escribirJson(enDatos('config.json'), c);
}

export async function miembros() {
  const { equipoId } = configEquipo();
  if (!equipoId) return { miembros: [], invitaciones: [] };
  const m = await consultar(`sala_miembros?select=user_id,nombre,rol,creado_en&equipo_id=eq.${equipoId}&order=creado_en`);
  let inv = [];
  try { inv = await consultar(`sala_invitaciones?select=email,nombre,rol,creado_en&equipo_id=eq.${equipoId}&order=creado_en`); } catch {}
  return { miembros: m, invitaciones: inv };
}

export async function invitar(email, nombre) {
  const { equipoId } = configEquipo();
  await pedir('/rest/v1/sala_invitaciones', {
    metodo: 'POST', token: await token(), encabezados: { Prefer: 'return=minimal' },
    cuerpo: { equipo_id: equipoId, email: email.trim().toLowerCase(), nombre, rol: 'editor' },
  });
  return miembros();
}

export async function quitarInvitacion(email) {
  const { equipoId } = configEquipo();
  await pedir(`/rest/v1/sala_invitaciones?equipo_id=eq.${equipoId}&email=eq.${encodeURIComponent(email)}`, { metodo: 'DELETE', token: await token() });
  return miembros();
}

// ---------- qué se comparte ----------

function archivosCompartidos() {
  const fijos = ['config.json', 'marcas.json', 'cola.json', 'guiones.json', 'reglas.json', 'estilos.json'];
  const lista = fijos.filter((f) => fs.existsSync(enDatos(f)));
  for (const carpeta of ['catalogos', 'recetas', 'indicaciones']) {
    const base = enDatos(carpeta);
    if (!fs.existsSync(base)) continue;
    const recorrer = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) recorrer(p);
        else if (ent.name.endsWith('.json')) lista.push(path.relative(DATOS, p).split(path.sep).join('/'));
      }
    };
    recorrer(base);
  }
  return lista;
}

// ---------- rutas de cada PC ↔ rutas del equipo ----------

const normalizar = (p) => String(p).replace(/\\/g, '/').replace(/\/+$/, '');

function cambiarRutas(valor, cambiar) {
  if (typeof valor === 'string') return cambiar(valor);
  if (Array.isArray(valor)) return valor.map((v) => cambiarRutas(v, cambiar));
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, cambiarRutas(v, cambiar)]));
  return valor;
}
function aEquipo(contenido) {
  const raices = configEquipo().raices;
  return cambiarRutas(contenido, (s) => {
    const n = s.replace(/\\/g, '/');
    for (const { token, ruta } of raices) {
      if (n.toLowerCase() === ruta.toLowerCase() || n.toLowerCase().startsWith(ruta.toLowerCase() + '/')) return token + n.slice(ruta.length);
    }
    return s;
  });
}
function aLocal(contenido) {
  const raices = configEquipo().raices;
  return cambiarRutas(contenido, (s) => {
    for (const { token, ruta } of raices) if (s === token || s.startsWith(token + '/')) return ruta + s.slice(token.length);
    return s;
  });
}

// Contenido a subir de un archivo local (para config.json, solo la parte compartida).
function contenidoParaSubir(clave) {
  const datos = JSON.parse(fs.readFileSync(enDatos(clave), 'utf8'));
  if (clave === 'config.json') {
    const c = { ...datos };
    for (const k of CONFIG_LOCAL) delete c[k];
    return aEquipo(c);
  }
  return aEquipo(datos);
}
function escribirLocal(clave, contenidoEquipo) {
  const destino = enDatos(clave);
  let datos = aLocal(contenidoEquipo);
  if (clave === 'config.json') {
    const actual = leerJsonSeguro(destino, {});
    datos = { ...datos };
    for (const k of CONFIG_LOCAL) if (actual[k] !== undefined) datos[k] = actual[k];
  }
  escribirJson(destino, datos);
}
const huella = (contenido) => crypto.createHash('sha1').update(JSON.stringify(contenido)).digest('hex');

function respaldarConflicto(clave, motivo) {
  const origen = enDatos(clave);
  if (!fs.existsSync(origen)) return;
  fs.mkdirSync(CONFLICTOS, { recursive: true });
  const sello = new Date().toISOString().replace(/[:.]/g, '-');
  const destino = path.join(CONFLICTOS, `${sello}__${clave.replace(/\//g, '__')}`);
  fs.copyFileSync(origen, destino);
  avisos.unshift({ cuando: new Date().toISOString(), clave, motivo, respaldo: destino });
  avisos.splice(20);
}

// ---------- sincronización ----------

let reloj = null;
let ocupado = false;
let ultimoError = null;
let ultimaSync = null;
const avisos = [];

export async function sincronizar({ primera = false } = {}) {
  const cfg = configEquipo();
  if (!cfg.activo || !cfg.equipoId || ocupado) return;
  ocupado = true;
  try {
    const est = primera ? { versiones: {}, hashes: {}, ultimo: null } : leerJsonSeguro(ESTADO, { versiones: {}, hashes: {}, ultimo: null });

    // 1) Traer lo que cambió en Supabase.
    let ruta = `sala_documentos?select=clave,contenido,version,actualizado_en,actualizado_por_nombre&equipo_id=eq.${cfg.equipoId}&order=actualizado_en`;
    if (est.ultimo && !primera) ruta += `&actualizado_en=gt.${encodeURIComponent(est.ultimo)}`;
    const remotos = await consultar(ruta);
    for (const doc of remotos) {
      if ((est.versiones[doc.clave] || 0) >= doc.version) { est.ultimo = doc.actualizado_en; continue; }
      const existe = fs.existsSync(enDatos(doc.clave));
      if (existe) {
        let local = null;
        try { local = contenidoParaSubir(doc.clave); } catch {}
        const cambioLocal = local && huella(local) !== est.hashes[doc.clave];
        if (local && huella(local) === huella(doc.contenido)) {
          // ya estaba igual
        } else if (cambioLocal && (primera || est.hashes[doc.clave])) {
          respaldarConflicto(doc.clave, primera
            ? 'Al unirse al equipo, se reemplazó por la versión del equipo'
            : `${doc.actualizado_por_nombre || 'Otra persona'} lo cambió al mismo tiempo`);
          escribirLocal(doc.clave, doc.contenido);
        } else {
          escribirLocal(doc.clave, doc.contenido);
        }
      } else {
        escribirLocal(doc.clave, doc.contenido);
      }
      est.versiones[doc.clave] = doc.version;
      est.hashes[doc.clave] = huella(doc.contenido);
      est.ultimo = doc.actualizado_en;
    }

    // 2) Subir lo que cambió acá.
    for (const clave of archivosCompartidos()) {
      let contenido;
      try { contenido = contenidoParaSubir(clave); } catch { continue; } // archivo a medio escribir: la próxima vuelta
      const h = huella(contenido);
      if (h === est.hashes[clave]) continue;
      const r = await rpc('sala_guardar', {
        p_equipo: cfg.equipoId, p_clave: clave, p_contenido: contenido, p_version_esperada: est.versiones[clave] ?? null,
      });
      if (r?.ok) {
        est.versiones[clave] = r.version;
        est.hashes[clave] = h;
      } else if (r?.conflicto) {
        // Otro lo cambió antes: queda la versión del equipo y la nuestra va a respaldos.
        const [doc] = await consultar(`sala_documentos?select=clave,contenido,version,actualizado_por_nombre&equipo_id=eq.${cfg.equipoId}&clave=eq.${encodeURIComponent(clave)}`);
        if (doc) {
          respaldarConflicto(clave, `${doc.actualizado_por_nombre || 'Otra persona'} lo cambió antes; tu cambio quedó en respaldos`);
          escribirLocal(clave, doc.contenido);
          est.versiones[clave] = doc.version;
          est.hashes[clave] = huella(doc.contenido);
        }
      }
    }

    escribirJson(ESTADO, est);
    ultimaSync = new Date().toISOString();
    ultimoError = null;
  } catch (e) {
    ultimoError = e.message;
  } finally {
    ocupado = false;
  }
}

export function iniciar() {
  if (reloj || !configEquipo().activo) return;
  reloj = setInterval(() => { sincronizar(); }, CADA_MS);
  sincronizar();
}
export function detener() {
  if (reloj) clearInterval(reloj);
  reloj = null;
}

export async function estado() {
  const cfg = configEquipo();
  const s = leerSesion();
  let equipos = [];
  if (s) { try { equipos = await misEquipos(); } catch (e) { ultimoError = e.message; } }
  return {
    supabase: { url: cfg.url || '', clave: cfg.clave || '', listo: !!(cfg.url && cfg.clave) },
    sesion: s ? { email: s.usuario?.email } : null,
    activo: !!cfg.activo,
    equipoId: cfg.equipoId || null,
    equipo: equipos.find((e) => e.id === cfg.equipoId) || null,
    equipos,
    raices: cfg.raices,
    sincronizando: !!reloj,
    ultimaSync,
    error: ultimoError,
    avisos,
  };
}
