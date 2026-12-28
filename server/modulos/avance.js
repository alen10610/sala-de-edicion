// Barra de progreso de cada pedido: porcentaje y tiempo que falta. Es una estimación.
//
// - Claude empieza cada frase de avance con una marca: [35%], o [2/5 35%] si el pedido tiene varios videos
//   (el porcentaje es del video que está haciendo). La marca no se muestra.
// - Entre marca y marca la barra avanza de a poco, sin pasarse, para que se note que sigue trabajando.
// - El tiempo sale de lo que lleva y de lo que tardaron pedidos parecidos (datos/trabajo.json → historial).
const MARCA = /\[\s*(?:(?:reel|video|pieza)?\s*(\d+)\s*(?:\/|de)\s*(\d+)[^\d\]]*)?(\d{1,3})\s*%\s*\]/i;
const MIN = 60_000;
const MARGEN = 10; // lo máximo que avanza sola entre dos marcas
const GUARDADOS = 60;

export const INSTRUCCION = 'Empezá cada una de esas frases con el avance estimado entre corchetes, por ejemplo «[35%] Estoy generando las imágenes»: el panel lo usa para una barra y no lo muestra. '
  + 'Guía para un video: 5 leer el pedido, 15 voz o transcripción lista, 35 imágenes y material listos, 50 recortes de fondo listos, 65 animación armada, 80 render en marcha, 95 última revisión; en otros pedidos, calculalo vos. '
  + 'Si el pedido tiene varios videos, poné cuál es y el avance de ese video: «[2/5 35%] …». '
  + 'En las etapas largas (recortar el fondo, renderizar) contá cada tanto cuánto va, por ejemplo «[45%] Recorto el fondo: va por la mitad». Que el porcentaje sea honesto: si falta corregir algo, no lo adelantes. ';

/** Separa la marca del texto: { texto, marca: { pct, video?, de? } | null } */
export function leerMarca(crudo) {
  const m = MARCA.exec(crudo);
  const texto = crudo.replace(new RegExp(MARCA.source, 'gi'), '').replace(/\s+/g, ' ').trim();
  if (!m) return { texto, marca: null };
  const pct = Math.min(100, Number(m[3]));
  const video = Number(m[1]) || 0;
  const de = Number(m[2]) || 0;
  if (de > 1 && video >= 1 && video <= de) return { texto, marca: { pct: ((video - 1 + pct / 100) / de) * 100, video, de } };
  return { texto, marca: { pct } };
}

function porcentaje(t, ahora) {
  if (!t.avance) return null;
  const quieto = t.estado !== 'corriendo';
  const pasaron = quieto ? 0 : Math.max(0, ahora - t.avance.fecha);
  const margen = MARGEN / (t.avance.de || 1);
  return Math.min(98, t.avance.pct + margen * (1 - Math.exp(-pasaron / (8 * MIN))));
}

/** Guarda una marca nueva. La barra nunca vuelve para atrás. */
export function anotar(t, marca, ahora = Date.now()) {
  if (!marca) return;
  const pct = Math.min(98, Math.max(marca.pct, porcentaje(t, ahora) || 0));
  t.avance = { pct, fecha: ahora, ...(marca.de ? { video: marca.video, de: marca.de } : {}) };
}

/** Al parar (terminó, se cortó, dejó preguntas): congela la barra y suma el tiempo trabajado. */
export function pausar(t, ahora = Date.now()) {
  if (t.avance) t.avance = { ...t.avance, pct: porcentaje(t, ahora), fecha: ahora };
  if (t.inicio) t.activo = (t.activo || 0) + Math.max(0, ahora - Date.parse(t.inicio));
}

const clase = (p) => [p.tipo, p.modo, p.transcribir ? 'filmado' : ''].filter(Boolean).join(':');
const videosDe = (p) => Math.max(1, Array.isArray(p.piezas) ? p.piezas.length : 1);

export function recordar(historial, p, t) {
  if (!t.activo) return;
  historial.push({ clase: clase(p), estilo: p.estilo || '', ms: Math.round(t.activo / videosDe(p)) });
  historial.splice(0, Math.max(0, historial.length - GUARDADOS));
}

function habitual(historial, p) {
  const iguales = historial.filter((h) => h.clase === clase(p));
  const mismoEstilo = iguales.filter((h) => h.estilo === (p.estilo || ''));
  const ms = (mismoEstilo.length ? mismoEstilo : iguales).slice(-8).map((h) => h.ms).sort((a, b) => a - b);
  return ms.length ? ms[Math.floor(ms.length / 2)] * videosDe(p) : null;
}

/** Lo que ve el panel: { pct, video, de, falta } con falta en minutos (null = todavía no se sabe). */
export function resumir(p, t, historial, ahora = Date.now()) {
  const pct = porcentaje(t, ahora);
  if (pct === null) return null;
  let falta = null;
  if (t.estado === 'corriendo') {
    const lleva = (t.activo || 0) + Math.max(0, ahora - Date.parse(t.inicio));
    const porRitmo = pct >= 15 && lleva > 2 * MIN ? (lleva * (100 - pct)) / pct : null;
    const total = habitual(historial, p);
    const porHistoria = total && total > lleva ? total - lleva : null;
    const peso = pct / 100;
    const ms = porRitmo !== null && porHistoria !== null ? peso * porRitmo + (1 - peso) * porHistoria : porRitmo ?? porHistoria;
    if (ms !== null) falta = Math.max(1, Math.round(ms / MIN));
  }
  return { pct: Math.round(pct), video: t.avance.video || null, de: t.avance.de || null, falta };
}
