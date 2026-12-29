// Comunidad: la persona le manda ideas, comentarios y fallas a quien creó la Sala.
//
// - Solo viaja lo que escribe, la versión de la Sala y un número al azar de esta instalación
//   (sirve para limitar abusos). Nada de marcas, guiones, videos ni datos de la PC.
// - Llegan a un buzón aparte (servicios/sala-comentarios). Leerlo pide una clave que solo tiene la Sala principal,
//   en su datos/comunidad.json: nunca va al repositorio.
// - Los mensajes enviados quedan también en datos/comunidad.json, para que la persona los vea.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { DATOS, PUBLICA, RAIZ_SALA, enDatos } from './ajustes.js';

const RUTA = enDatos('comunidad.json');
const DESTINO = process.env.SALA_COMUNIDAD_URL || 'https://ghhserxqzuniykekiiqu.supabase.co/functions/v1/sala-comentarios';
const TIPOS = ['idea', 'me-gusto', 'no-me-gusto', 'falla'];
const MAXIMO = 3000;
const SIN_CONEXION = 'No se pudo enviar. Fijate si tenés internet y probá de nuevo: tu comentario sigue escrito acá.';

function leer() {
  try { return { enviados: [], ...JSON.parse(fs.readFileSync(RUTA, 'utf8')) }; } catch { return { enviados: [] }; }
}
function guardar(d) { fs.mkdirSync(DATOS, { recursive: true }); fs.writeFileSync(RUTA, JSON.stringify(d, null, 2), 'utf8'); }
function version() {
  const r = spawnSync('git', ['log', '-1', '--format=%cs %h'], { cwd: RAIZ_SALA, encoding: 'utf8', windowsHide: true });
  return r.status === 0 ? r.stdout.trim() : '';
}

export function estado() {
  const { enviados, nombre, contacto } = leer();
  return { enviados, nombre: nombre || '', contacto: contacto || '', maximo: MAXIMO };
}

/** id: lo pone la pantalla y se repite al reintentar, así un mismo comentario no llega dos veces. */
export async function enviar({ id, tipo, mensaje, nombre, contacto }) {
  const texto = String(mensaje || '').trim();
  if (!TIPOS.includes(tipo)) throw new Error('Elegí de qué se trata tu comentario.');
  if (texto.length < 3) throw new Error('Escribí tu comentario antes de enviarlo.');
  if (texto.length > MAXIMO) throw new Error(`El comentario es muy largo: el máximo es de ${MAXIMO} letras.`);
  const d = leer();
  d.instalacion ||= randomUUID();
  d.nombre = String(nombre || '').trim().slice(0, 80);
  d.contacto = String(contacto || '').trim().slice(0, 160);
  guardar(d);

  let res;
  try {
    res = await fetch(DESTINO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, tipo, mensaje: texto, nombre: d.nombre, contacto: d.contacto, version: version(), instalacion: d.instalacion }),
      signal: AbortSignal.timeout(20_000),
      redirect: 'error',
    });
  } catch { throw new Error(SIN_CONEXION); }
  const r = await res.json().catch(() => ({}));
  if (!res.ok || !r.ok) throw new Error(r.error || 'No se pudo enviar. Probá de nuevo en un rato: tu comentario sigue escrito acá.');
  // Se vuelve a leer: pudo entrar otro mientras se enviaba
  const ahora = leer();
  if (!ahora.enviados.some((e) => e.id === id)) ahora.enviados = [{ id, tipo, mensaje: texto, fecha: new Date().toISOString() }, ...ahora.enviados].slice(0, 100);
  guardar(ahora);
  return estado();
}

// --- Buzón: solo en la Sala que tiene la clave ---
async function pedirBuzon(opciones = {}) {
  const { clave } = leer();
  if (PUBLICA || !clave) throw new Error('Los comentarios se leen solo desde la Sala que los recibe.');
  let res;
  try {
    res = await fetch(DESTINO, { ...opciones, headers: { 'Content-Type': 'application/json', 'x-clave': clave }, signal: AbortSignal.timeout(20_000), redirect: 'error' });
  } catch { throw new Error('No se pudo llegar al buzón. Fijate si tenés internet y tocá Actualizar.'); }
  const r = await res.json().catch(() => ({}));
  if (!res.ok || !r.ok) throw new Error(r.error || 'El buzón no responde. Probá de nuevo en un rato.');
  return r;
}

export const buzon = async () => ({ comentarios: (await pedirBuzon()).comentarios });
export async function marcar({ id, estado: nuevo }) {
  await pedirBuzon({ method: 'PATCH', body: JSON.stringify({ id, estado: nuevo }) });
  return buzon();
}
