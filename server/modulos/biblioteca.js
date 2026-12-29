// Biblioteca: marcas, estilos, reglas y recetas.
// Las fichas viven donde ya las usa Claude (carpeta del cliente, skill, estilo.json):
// la app las lee y escribe ahí mismo. Antes de sobrescribir, guarda una copia en datos/respaldos.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { leerConfig, buscarProyecto, listarPiezas, carpetasConfig } from './proyectos.js';
import { leerRevision } from './revision.js';
import { archivoPermitido, dentroDeRaices, esLinkDrive } from './archivos.js';
import { leerCola, guardarCola, agregarPedido } from './cola.js';

import { DATOS, PLANTILLA, PUBLICA, RAIZ_SALA } from './ajustes.js';
const leerJson = (ruta, porDefecto) => (fs.existsSync(ruta) ? JSON.parse(fs.readFileSync(ruta, 'utf8')) : porDefecto);
const escribirJson = (ruta, datos) => fs.writeFileSync(ruta, JSON.stringify(datos, null, 2) + '\n', 'utf8');

function respaldar(ruta) {
  if (!fs.existsSync(ruta)) return;
  const dir = path.join(DATOS, 'respaldos');
  fs.mkdirSync(dir, { recursive: true });
  const marca = new Date().toISOString().replace(/[:.]/g, '-');
  fs.copyFileSync(ruta, path.join(dir, `${marca}__${path.basename(ruta)}`));
}

// ---------- Marcas ----------
const registroMarcas = () => leerJson(path.join(DATOS, 'marcas.json'), []);
const FICHA_VACIA = { rubro: '', colores: [], tipografias: [], tono: '', graficos: '', noDecir: [], restricciones: [], notas: '' };

// Preferencias de la agencia para cada marca (antes vivían en la receta de cada proyecto).
// motorVoz: 'heygen' (voz del avatar, HeyGen Voice) | 'elevenlabs' (vozElevenlabs = voice_id) | 'propia' (grabación) | '' (que elija el editor).
// avatarHeygen: id del look de HeyGen ('' = sin elegir, 'ninguno' = sin avatar). voz / avatar: aclaraciones en texto.
export const PREFERENCIAS_VACIAS = { estilos: [], motorVoz: '', vozElevenlabs: '', avatarHeygen: '', voz: '', avatar: '', musica: '', notas: '', stock: [], reglasDesactivadas: [], entregas: '', tema: {} };
const guardarRegistro = (marcas) => escribirJson(path.join(DATOS, 'marcas.json'), marcas);
const existe = (r) => Boolean(r && fs.existsSync(r));

export function listarMarcas() {
  return registroMarcas().map((m) => ({
    id: m.id,
    nombre: m.nombre,
    espacio: m.espacio,
    tieneManual: existe(m.manual),
    tieneLogo: existe(m.logo),
    tieneBrief: existe(m.brief),
    ficha: { ...FICHA_VACIA, ...leerJson(m.ficha, {}) },
    manual: m.manual || null,
    manualCarpeta: m.manualCarpeta || null,
    brief: m.brief || null,
    logo: m.logo || null,
    instagram: m.instagram || null,
    carpeta: path.dirname(m.ficha).replace(/\\/g, '/'),
    preferencias: { ...PREFERENCIAS_VACIAS, ...(m.preferencias || {}) },
    // pedido a Claude para armar el brand book (si todavía no se hizo)
    pedidoManual: leerCola().find((p) => p.modo === 'manual' && p.marca === m.id && p.estado !== 'hecho')?.estado || null,
  }));
}

// Qué hay en la carpeta de un cliente (para el onboarding): documentos (manual / brief), logos y carpetas de fotos.
const EXT_IMAGEN = ['.jpg', '.jpeg', '.png', '.webp'];
const EXT_VIDEO = ['.mp4', '.mov', '.m4v', '.webm'];
const EXT_DOC = ['.pdf', '.docx', '.doc', '.txt', '.md', '.pptx', '.csv', '.xlsx'];
export function escanearCarpeta(carpeta) {
  if (!carpeta || !dentroDeRaices(carpeta) || !fs.existsSync(carpeta) || !fs.statSync(carpeta).isDirectory()) throw new Error('Elegí la carpeta del cliente');
  const base = path.resolve(carpeta);
  const documentos = [];
  const logos = [];
  const fotos = new Map(); // subcarpeta → { imagenes, videos }
  let vistos = 0;
  const recorrer = (dir, nivel) => {
    if (nivel > 4 || vistos > 5000) return;
    let entradas = [];
    try { entradas = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entradas) {
      if (ent.name.startsWith('.') || ['node_modules', 'remotion', 'public', 'piezas', 'ENTREGADOS', 'entregados'].includes(ent.name)) continue;
      const completa = path.join(dir, ent.name);
      if (ent.isDirectory()) { recorrer(completa, nivel + 1); continue; }
      vistos++;
      const ext = path.extname(ent.name).toLowerCase();
      const ruta = completa.replace(/\\/g, '/');
      if (EXT_DOC.includes(ext)) {
        const tipo = /manual|brand|branding|identidad|marca/i.test(ent.name) ? 'manual' : /brief|onboarding|formulario|cuestionario|encuesta/i.test(ent.name) ? 'brief' : null;
        documentos.push({ ruta, nombre: ent.name, tipo, subcarpeta: path.relative(base, dir).replace(/\\/g, '/') });
      } else if (EXT_IMAGEN.includes(ext) && /logo|isotipo|isologo/i.test(ent.name + path.basename(dir)) && !/(^|[\\/])_/.test(path.relative(base, completa))) {
        logos.push(ruta);
      }
      if (EXT_IMAGEN.includes(ext) || EXT_VIDEO.includes(ext)) {
        const clave = dir.replace(/\\/g, '/');
        const f = fotos.get(clave) || { carpeta: clave, nombre: path.relative(base, dir).replace(/\\/g, '/') || '(carpeta principal)', imagenes: 0, videos: 0 };
        if (EXT_IMAGEN.includes(ext)) f.imagenes++; else f.videos++;
        fotos.set(clave, f);
      }
    }
  };
  recorrer(base, 0);
  // Primero los manuales, después los briefs (los que dicen "brief" antes que formularios), después el resto.
  const puntaje = (d) => (d.tipo === 'manual' ? 0 : d.tipo === 'brief' ? (/brief/i.test(d.nombre) ? 1 : 2) : 3);
  documentos.sort((a, b) => puntaje(a) - puntaje(b));
  // Carpetas de trabajo (fotogramas, temporales, renders) no son fotos del cliente.
  const deTrabajo = (nombre) => nombre.split('/').some((s) => s.startsWith('_') || /^(tmp|temp|frames?|renders?|exportados?|out|build|dist|node_modules)$/i.test(s));
  for (const [clave, f] of fotos) if (deTrabajo(f.nombre)) fotos.delete(clave);
  const existente = registroMarcas().find((m) => path.resolve(path.dirname(m.ficha)).toLowerCase() === base.toLowerCase());
  return {
    carpeta: base.replace(/\\/g, '/'),
    marcaExistente: existente ? { id: existente.id, nombre: existente.nombre } : null,
    yaTieneFicha: fs.existsSync(path.join(base, 'marca.json')),
    documentos: documentos.slice(0, 60),
    logos: logos.slice(0, 24),
    fotos: [...fotos.values()].filter((f) => f.imagenes + f.videos >= 3 && !/logo/i.test(f.nombre)).sort((a, b) => b.imagenes + b.videos - (a.imagenes + a.videos)).slice(0, 30),
  };
}

const slugMarca = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'marca';

// Marca nueva: la ficha (marca.json) se guarda en la carpeta del cliente, como las demás.
const carpetaValida = (c) => c && dentroDeRaices(c) && fs.existsSync(c) && fs.statSync(c).isDirectory() ? c.replace(/\\/g, '/') : null;
// Stock de la marca: carpeta de la PC o link de Google Drive (carpeta o archivo compartido).
const stockValido = (c) => (esLinkDrive(c) ? String(c).trim() : carpetaValida(c));

// «@marca», «marca» o el link del perfil → usuario de Instagram.
export function usuarioInstagram(v) {
  const t = String(v || '').trim();
  const u = (t.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1] || t.replace(/^@/, '')).replace(/\.+$/, '');
  if (!/^[A-Za-z0-9._]{1,30}$/.test(u) || ['p', 'reel', 'reels', 'stories', 'explore'].includes(u.toLowerCase())) throw new Error('Poné el usuario de Instagram (por ejemplo @tumarca) o el link del perfil');
  return u.toLowerCase();
}
const nuevaCarpetaMarca = (nombre) => {
  const base = carpetasConfig().clientes;
  if (!base || !dentroDeRaices(base)) throw new Error('Falta la carpeta de clientes (config.json → carpetas.clientes)');
  const limpio = nombre.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim() || 'Marca';
  let carpeta = path.join(base, limpio);
  for (let n = 2; fs.existsSync(carpeta); n++) carpeta = path.join(base, `${limpio} ${n}`);
  fs.mkdirSync(carpeta, { recursive: true });
  return carpeta.replace(/\\/g, '/');
};
const HEX = /^#[0-9a-f]{6}$/i;
const limpiarFicha = (f = {}) => ({
  rubro: String(f.rubro || '').trim(), tono: String(f.tono || '').trim(),
  colores: (f.colores || []).filter((c) => HEX.test(c?.hex)).map((c) => ({ nombre: String(c.nombre || ''), hex: c.hex.toUpperCase(), uso: String(c.uso || '') })),
  tipografias: (f.tipografias || []).filter((t) => t?.nombre).map((t) => ({ nombre: String(t.nombre), uso: String(t.uso || '') })),
});
const limpiarTema = (t) => Object.fromEntries(Object.entries(t).filter(([k, v]) => (/^fuente(Titulo|Texto|Subtitulo)$/.test(k) && typeof v === 'string') || (/^(fondo|brillo|principal|claro|neutro|texto)$/.test(k) && HEX.test(v))));

// Imagen subida desde la app: el logo de la marca o una captura de su Instagram (carpeta «instagram» de la marca).
const IMAGEN_SUBIDA = { jpg: [0xff, 0xd8], jpeg: [0xff, 0xd8], png: [0x89, 0x50], webp: [0x52, 0x49] };
export function subirImagenMarca(id, { tipo, nombre, base64 }) {
  const marcas = registroMarcas();
  const m = marcas.find((x) => x.id === id);
  if (!m) throw new Error('Marca no encontrada');
  const ext = path.extname(String(nombre || '')).slice(1).toLowerCase();
  const datos = Buffer.from(String(base64 || ''), 'base64');
  if (!IMAGEN_SUBIDA[ext] || !IMAGEN_SUBIDA[ext].every((b, i) => datos[i] === b)) throw new Error('Subí una imagen JPG, PNG o WebP');
  const dir = path.join(path.dirname(m.ficha), ...(tipo === 'captura' ? ['instagram'] : []));
  fs.mkdirSync(dir, { recursive: true });
  const base = tipo === 'captura' ? `captura-${String(fs.readdirSync(dir).length + 1).padStart(2, '0')}` : 'logo';
  const ruta = path.join(dir, `${base}.${ext}`).replace(/\\/g, '/');
  if (tipo !== 'captura') respaldar(ruta);
  fs.writeFileSync(ruta, datos);
  if (tipo !== 'captura') { m.logo = ruta; guardarRegistro(marcas); }
  return listarMarcas().find((x) => x.id === id);
}

// Marca nueva (onboarding): la ficha (marca.json) se guarda en la carpeta del cliente, como las demás.
// Con manual y/o brief se deja el pedido para que Claude arme el brand book.
// metodo: 'carpeta' (ya tiene carpeta de trabajo) | 'instagram' (Claude arma el manual mirando el perfil) | 'cero' (colores y letras elegidos en la app).
// En los dos últimos la carpeta se crea sola dentro de la carpeta de clientes.
export function crearMarca({ metodo, nombre, espacio, carpeta, manual, brief, logo, stock, armarBrandBook, instagram, ficha: fichaInicial, tema }) {
  if (!String(nombre || '').trim()) throw new Error('Poné el nombre de la marca');
  const perfil = metodo === 'instagram' ? usuarioInstagram(instagram) : null;
  if (metodo === 'instagram' || metodo === 'cero') carpeta = nuevaCarpetaMarca(nombre);
  if (!carpetaValida(carpeta)) throw new Error('Elegí la carpeta del cliente');
  const marcas = registroMarcas();
  let id = slugMarca(nombre);
  for (let n = 2; marcas.some((m) => m.id === id); n++) id = `${slugMarca(nombre)}-${n}`;
  const ficha = path.join(carpeta, 'marca.json').replace(/\\/g, '/');
  if (!fs.existsSync(ficha)) escribirJson(ficha, { ...FICHA_VACIA, ...(metodo === 'cero' ? limpiarFicha(fichaInicial) : {}) });
  const espacios = leerConfig().espacios.map((e) => e.id);
  marcas.push({
    id, nombre: nombre.trim(), espacio: espacios.includes(espacio) ? espacio : espacios[0], ficha,
    ...(perfil ? { instagram: perfil } : {}),
    manual: archivoPermitido(manual) || null, brief: archivoPermitido(brief) || null, logo: archivoPermitido(logo) || null,
    preferencias: { ...PREFERENCIAS_VACIAS, stock: (stock || []).map(stockValido).filter(Boolean), ...(metodo === 'cero' && tema ? { tema: limpiarTema(tema) } : {}) },
  });
  guardarRegistro(marcas);
  if (armarBrandBook || perfil) pedirBrandBook(id, { instagram: perfil });
  return listarMarcas().find((x) => x.id === id);
}

// Pedido a Claude para armar o completar el brand book con lo que haya: manual, brief, logo y fotos.
// Con `instagram`, el manual sale de los últimos 30 posteos y reels del perfil (o de las capturas que haya en su carpeta).
export const POSTEOS_INSTAGRAM = 30;
export function pedirBrandBook(id, { indicaciones, instagram } = {}) {
  const marcas = registroMarcas();
  const m = marcas.find((x) => x.id === id);
  if (!m) throw new Error('Marca no encontrada');
  const perfil = String(instagram || '').trim() ? usuarioInstagram(instagram) : null;
  if (perfil && m.instagram !== perfil) { m.instagram = perfil; guardarRegistro(marcas); }
  const datosInstagram = perfil && { usuario: perfil, link: `https://www.instagram.com/${perfil}/`, posteos: POSTEOS_INSTAGRAM, capturas: path.join(path.dirname(m.ficha), 'instagram').replace(/\\/g, '/') };
  const cola = leerCola();
  const previo = cola.find((p) => p.modo === 'manual' && p.marca === id && p.estado === 'pendiente');
  if (previo && datosInstagram) { previo.instagram = datosInstagram; guardarCola(cola); }
  if (!previo) {
    agregarPedido({
      tipo: 'crear', origen: 'manual', modo: 'manual', espacio: m.espacio, marca: id, nombre: `Brand book: ${m.nombre}`,
      manual: existe(m.manual) ? m.manual : null, manualCarpeta: m.manualCarpeta || null, brief: existe(m.brief) ? m.brief : null,
      logo: existe(m.logo) ? m.logo : null, fotos: m.preferencias?.stock || [], instagram: datosInstagram || null, indicaciones: String(indicaciones || '').trim(),
    });
  }
  return listarMarcas().find((x) => x.id === id);
}

// Manual de marca desde un archivo (PDF o imagen) o una carpeta: queda registrado en la marca
// y se deja un pedido en la cola para que Claude lo lea y complete la ficha (colores, tipografías, tono…).
export function cargarManual(id, { archivo, carpeta }) {
  const marcas = registroMarcas();
  const m = marcas.find((x) => x.id === id);
  if (!m) throw new Error('Marca no encontrada');
  const arch = archivo ? archivoPermitido(archivo) : null;
  const carp = !arch ? carpetaValida(carpeta) : null;
  if (!arch && !carp) throw new Error('Elegí el archivo del manual o la carpeta donde está');
  if (arch) { m.manual = arch; delete m.manualCarpeta; } else m.manualCarpeta = carp;
  guardarRegistro(marcas);
  return pedirBrandBook(id);
}

// Archivos de la marca (manual, brief, logo). `null` quita el archivo.
export function guardarArchivosMarca(id, cambios) {
  const marcas = registroMarcas();
  const m = marcas.find((x) => x.id === id);
  if (!m) throw new Error('Marca no encontrada');
  for (const campo of ['manual', 'brief', 'logo']) {
    if (!(campo in cambios)) continue;
    if (cambios[campo] === null) { m[campo] = null; continue; }
    const ruta = archivoPermitido(cambios[campo]);
    if (!ruta) throw new Error(`No encontré el archivo para ${campo}`);
    m[campo] = ruta;
    if (campo === 'manual') delete m.manualCarpeta;
  }
  guardarRegistro(marcas);
  return listarMarcas().find((x) => x.id === id);
}

export function guardarPreferencias(id, preferencias) {
  const marcas = registroMarcas();
  const m = marcas.find((x) => x.id === id);
  if (!m) throw new Error('Marca no encontrada');
  const p = { ...PREFERENCIAS_VACIAS, ...(m.preferencias || {}), ...preferencias };
  p.stock = (p.stock || []).map(stockValido).filter(Boolean);
  m.preferencias = p;
  guardarRegistro(marcas);
  return listarMarcas().find((x) => x.id === id);
}

export function guardarFichaMarca(id, ficha) {
  const m = registroMarcas().find((x) => x.id === id);
  if (!m) throw new Error('Marca no encontrada');
  respaldar(m.ficha);
  escribirJson(m.ficha, { ...FICHA_VACIA, ...ficha });
  return listarMarcas().find((x) => x.id === id);
}

export function archivoMarca(id, cual) {
  const m = registroMarcas().find((x) => x.id === id);
  const ruta = m && (['logo', 'manual', 'brief'].includes(cual) ? m[cual] : null);
  return ruta && fs.existsSync(ruta) ? ruta : null;
}

// ---------- Estilos ----------
// Estilos propios de esta instalación (datos/estilos.json) + paquete de estilos que viene con el programa
// (estilos/catalogo.json, rutas relativas a esa carpeta; se actualiza con el programa).
// Los del paquete son fijos: siempre se muestra el original (la Sala principal no tiene paquete, así que ahí no hay bloqueo).
const PAQUETE = path.join(RAIZ_SALA, 'estilos');
const propiosEstilos = () => leerJson(path.join(DATOS, 'estilos.json'), []);
const absoluta = (r) => (r && !path.isAbsolute(r) ? path.join(PAQUETE, r).replace(/\\/g, '/') : r);
const estilosPaquete = () => leerJson(path.join(PAQUETE, 'catalogo.json'), []).map((e) => ({
  ...e, paquete: true, ficha: absoluta(e.ficha), miniatura: absoluta(e.miniatura), muestras: (e.muestras || []).map(absoluta),
}));
const registroEstilos = () => {
  const paquete = estilosPaquete();
  const ids = new Set(paquete.map((e) => e.id));
  if (propiosEstilos().some((e) => ids.has(e.id))) separarTocados(); // p. ej. llegó de otra Sala del equipo
  return [...propiosEstilos().filter((e) => !ids.has(e.id)), ...paquete];
};
const guardarEstilos = (lista) => {
  respaldar(path.join(DATOS, 'estilos.json'));
  escribirJson(path.join(DATOS, 'estilos.json'), lista.filter((e) => !e.paquete).map(({ paquete, ...e }) => e));
};
// Los estilos del paquete no se modifican: para cambiar uno se duplica y se trabaja sobre la copia.
function exigirPropio(e) {
  if (e.paquete) throw new Error(`«${e.nombre}» es un estilo original de la Sala y no se modifica. Duplicalo y cambiá tu copia.`);
}

// Copia los datos, la ficha y, si es del paquete, la muestra (así la copia no depende del original).
// base: de qué estilo sale; su motor se usa hasta que un cambio necesite tocar el código.
function armarCopia(e, id, nombre) {
  const { paquete, ...datos } = e;
  const copia = { ...datos, id, nombre, familia: 'propios', base: e.id };
  if (e.ficha && fs.existsSync(e.ficha)) {
    const dir = path.join(DATOS, 'estilos-fichas');
    fs.mkdirSync(dir, { recursive: true });
    copia.ficha = path.join(dir, `${id}.md`).replace(/\\/g, '/');
    fs.copyFileSync(e.ficha, copia.ficha);
  }
  const delPaquete = (r) => r && path.resolve(r).startsWith(PAQUETE + path.sep) && fs.existsSync(r);
  const traer = (r) => {
    if (!delPaquete(r)) return r;
    const dir = path.join(DATOS, 'estilos-muestras', id);
    fs.mkdirSync(dir, { recursive: true });
    const destino = path.join(dir, path.basename(r)).replace(/\\/g, '/');
    fs.copyFileSync(r, destino);
    return destino;
  };
  copia.miniatura = traer(e.miniatura);
  copia.muestras = (e.muestras || []).map(traer);
  return copia;
}
const idLibre = (base, usados) => { let id = base, n = 2; while (usados.has(id)) id = `${base}-${n++}`; return id; };

export function duplicarEstilo(id, nombre) {
  const lista = registroEstilos();
  const e = lista.find((x) => x.id === id);
  if (!e) throw new Error('Estilo no encontrado');
  if (e.parametros) throw new Error('Este estilo no se puede duplicar: comparte sus medidas con otros.');
  nombre = String(nombre || '').trim() || `${e.nombre} (copia)`;
  if (!slug(nombre)) throw new Error('Ponele un nombre a tu copia');
  if (lista.some((x) => x.nombre.toLowerCase() === nombre.toLowerCase())) throw new Error('Ya hay un estilo con ese nombre. Elegí otro.');
  const copia = armarCopia(e, idLibre(slug(nombre), new Set(lista.map((x) => x.id))), nombre);
  const datos = leerReglas();
  const suyas = datos.reglas.filter((r) => r.alcance.tipo === 'estilo' && r.alcance.ref === id);
  if (suyas.length) {
    datos.reglas.push(...suyas.map((r) => ({ ...r, id: crypto.randomUUID().slice(0, 8), alcance: { tipo: 'estilo', ref: copia.id } })));
    escribirJson(RUTA_REGLAS, datos);
  }
  guardarEstilos([copia, ...lista]);
  return listarEstilos().find((x) => x.id === copia.id);
}

// Hasta el 28/12/2026, editar un estilo del paquete lo reemplazaba. Esas versiones pasan a ser copias:
// vuelve el original, y las marcas y los pedidos abiertos siguen usando lo que la persona había cambiado.
export function separarTocados() {
  const paquete = new Map(estilosPaquete().map((e) => [e.id, e]));
  if (!paquete.size) return;
  const propios = propiosEstilos();
  const reglas = leerReglas();
  const cola = leerCola();
  const abierto = (p) => p.estado !== 'hecho';
  const tocados = new Set([
    ...propios.map((e) => e.id),
    ...reglas.reglas.filter((r) => r.alcance.tipo === 'estilo').map((r) => r.alcance.ref),
    ...cola.filter((p) => abierto(p) && p.tipo === 'estilo' && p.cambios).map((p) => p.estilo?.id),
  ].filter((id) => paquete.has(id)));
  if (!tocados.size) return;

  const usados = new Set([...paquete.keys(), ...propios.map((e) => e.id)]);
  const nuevo = {};
  const copias = [...tocados].map((id) => {
    const suyo = propios.find((e) => e.id === id);
    const original = paquete.get(id);
    nuevo[id] = idLibre(`${id}-mio`, usados);
    usados.add(nuevo[id]);
    const nombre = !suyo || suyo.nombre === original.nombre ? `${original.nombre} (tu versión)` : suyo.nombre;
    return armarCopia(suyo || original, nuevo[id], nombre);
  });
  const cambiar = (id) => nuevo[id] || id;
  const rutaMarcas = path.join(DATOS, 'marcas.json');
  const marcas = leerJson(rutaMarcas, []);
  for (const m of marcas) if (m.preferencias?.estilos) m.preferencias.estilos = m.preferencias.estilos.map(cambiar);
  for (const r of reglas.reglas) if (r.alcance.tipo === 'estilo') r.alcance.ref = cambiar(r.alcance.ref);
  for (const p of cola.filter(abierto)) {
    if (typeof p.estilo === 'string') p.estilo = cambiar(p.estilo);
    else if (p.tipo === 'estilo' && nuevo[p.estilo?.id]) p.estilo = { ...p.estilo, id: nuevo[p.estilo.id], nombre: copias.find((c) => c.id === nuevo[p.estilo.id]).nombre };
  }
  for (const f of ['marcas.json', 'reglas.json', 'cola.json']) respaldar(path.join(DATOS, f));
  // Los estilos van al final: si algo se corta antes, la próxima vez se vuelve a intentar
  if (Array.isArray(marcas) && marcas.length) escribirJson(rutaMarcas, marcas);
  escribirJson(RUTA_REGLAS, reglas);
  guardarCola(cola);
  guardarEstilos([...copias, ...propios.filter((e) => !nuevo[e.id])]);
}

// Herramientas que puede usar un estilo. El agente editor las elige según lo que diga el estilo.
export const HERRAMIENTAS = [
  { id: 'remotion', nombre: 'Remotion', tipo: 'Armado', detalle: 'Motion, placas, subtítulos y render del video.' },
  { id: 'heygen', nombre: 'HeyGen', tipo: 'Avatar', detalle: 'Avatar que habla. Motor de voz siempre explícito (HeyGen Voice).' },
  { id: 'elevenlabs', nombre: 'ElevenLabs', tipo: 'Voz', detalle: 'Voz en off. Siempre eleven_v4.' },
  { id: 'imagenes', nombre: 'Imágenes con IA', tipo: 'Imagen IA', detalle: 'Nano Banana en HeyGen o Higgsfield; si no hay, Magnific o Hugging Face (orden en Reglas).' },
  { id: 'higgsfield', nombre: 'Higgsfield', tipo: 'Video IA', detalle: 'Tomas generadas con IA.' },
  { id: 'magnific', nombre: 'Magnific', tipo: 'Imagen IA', detalle: 'Imágenes generadas, escalado y stock de Freepik.' },
  { id: 'flow', nombre: 'Flow (Veo)', tipo: 'Video IA', detalle: 'Tomas generadas con Veo.' },
  { id: 'whisper', nombre: 'Whisper', tipo: 'Subtítulos', detalle: 'Transcripción con tiempos por palabra.' },
  { id: 'stock', nombre: 'Material del cliente', tipo: 'Material', detalle: 'Fotos y videos de la carpeta de la marca.' },
  { id: 'loom', nombre: 'Loom', tipo: 'Material', detalle: 'Grabaciones de vivos y reuniones.' },
  { id: 'lottie', nombre: 'Lottie', tipo: 'Animación', detalle: 'Íconos animados (@remotion/lottie).' },
  { id: 'three', nombre: '3D (Three.js)', tipo: 'Animación', detalle: 'Objetos 3D (@remotion/three).' },
  { id: 'python', nombre: 'Scripts Python', tipo: 'Armado', detalle: 'hacer_reel.py, carruseles, mezcla de audio.' },
  { id: 'ffmpeg', nombre: 'FFmpeg', tipo: 'Armado', detalle: 'Cortes, uniones y render.' },
  { id: 'pil', nombre: 'Pillow', tipo: 'Imagen', detalle: 'Placas de carrusel.' },
];
const FORMATOS = ['vertical', 'horizontal', 'carrusel', 'cuadrado'];
const FORMATO_FAMILIA = { carruseles: 'carrusel', instructivos: 'horizontal' };

export function listarEstilos() {
  return registroEstilos().map((e) => {
    const salida = {
      id: e.id, nombre: e.nombre, familia: e.familia, formato: e.formato || FORMATO_FAMILIA[e.familia] || 'vertical', resumen: e.resumen,
      herramientas: e.herramientas || [], muestras: e.muestras.length, rutasMuestras: e.muestras,
      original: !!e.paquete, duplicable: !e.parametros, ...(e.base ? { base: e.base } : {}),
      muestraImagen: /\.(png|jpe?g|webp)$/i.test(e.muestras[0] || ''),
    };
    if (e.ficha) { salida.ficha = fs.existsSync(e.ficha) ? fs.readFileSync(e.ficha, 'utf8') : ''; salida.rutaFicha = e.ficha; }
    if (e.parametros) {
      const todo = leerJson(e.parametros.archivo, {});
      salida.parametros = Object.fromEntries(e.parametros.claves.map((k) => [k, todo[k] ?? {}]));
      salida.rutaParametros = e.parametros.archivo;
    }
    return salida;
  });
}

// ---------- Estilos nuevos (creador de estilos) ----------
// La persona describe el estilo y adjunta referencias; su Claude lo arma al procesar la cola
// (ver CLAUDE.md → «Estilos nuevos» y la skill crear-estilo) y lo registra con registrarEstilo.
const slug = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export function pedirEstiloNuevo({ nombre, descripcion, referencias, formato, adaptable, esperar } = {}) {
  nombre = String(nombre || '').trim();
  if (!nombre) throw new Error('Ponele un nombre al estilo');
  if (!String(descripcion || '').trim() && !(referencias || []).length) throw new Error('Contá cómo es el estilo o sumá al menos una referencia');
  const id = slug(nombre);
  if (registroEstilos().some((e) => e.id === id)) throw new Error('Ya hay un estilo con ese nombre');
  return agregarPedido({
    tipo: 'estilo', origen: 'estilos', nombre: `Estilo nuevo: ${nombre}`, estilo: { id, nombre },
    descripcion: String(descripcion || '').trim(),
    referencias: (referencias || []).map((r) => String(r).trim()).filter(Boolean),
    formato: FORMATOS.includes(formato) ? formato : 'vertical', adaptable: adaptable !== false, ...(esperar ? { esperar: true } : {}),
  });
}

// Cambio pedido desde el Creador sobre un estilo propio (los del paquete se duplican antes).
export function pedirCambioEstilo(id, cambios) {
  const e = registroEstilos().find((x) => x.id === id);
  if (!e) throw new Error('Estilo no encontrado');
  exigirPropio(e);
  cambios = String(cambios || '').trim();
  if (!cambios) throw new Error('Contá qué cambiarías');
  return agregarPedido({ tipo: 'estilo', origen: 'estilos', nombre: `Cambio en «${e.nombre}»`, estilo: { id, nombre: e.nombre }, cambios });
}

// Lo usa Claude al terminar un estilo: guarda la ficha en datos/estilos-fichas/ y lo suma a los propios.
export function registrarEstilo({ id, nombre, resumen, formato, ficha, muestras, miniatura, herramientas, adaptable } = {}) {
  id = slug(id || nombre);
  if (!id || !String(nombre || '').trim()) throw new Error('Faltan id y nombre');
  const lista = registroEstilos();
  let e = lista.find((x) => x.id === id);
  if (e) exigirPropio(e);
  else { e = { id, familia: 'propios', muestras: [] }; lista.unshift(e); }
  e.nombre = String(nombre).trim();
  if (resumen !== undefined) e.resumen = String(resumen).trim();
  e.formato = FORMATOS.includes(formato) ? formato : (e.formato || 'vertical');
  if (adaptable !== undefined) e.adaptable = !!adaptable;
  if (herramientas) e.herramientas = herramientas.filter((h) => HERRAMIENTAS.some((x) => x.id === h.id));
  if (ficha !== undefined) {
    const dir = path.join(DATOS, 'estilos-fichas');
    fs.mkdirSync(dir, { recursive: true });
    e.ficha = path.join(dir, `${id}.md`).replace(/\\/g, '/');
    fs.writeFileSync(e.ficha, String(ficha), 'utf8');
  }
  if (muestras) {
    const falta = muestras.find((r) => !fs.existsSync(r));
    if (falta) throw new Error(`No encuentro ${falta}`);
    e.muestras = muestras;
  }
  if (miniatura) { if (!fs.existsSync(miniatura)) throw new Error(`No encuentro ${miniatura}`); e.miniatura = miniatura; }
  guardarEstilos(lista);
  return listarEstilos().find((x) => x.id === id);
}

// Datos del estilo que se editan desde la app (la ficha y la configuración tienen su propio guardado).
export function actualizarEstilo(id, cambios) {
  const lista = registroEstilos();
  const e = lista.find((x) => x.id === id);
  if (!e) throw new Error('Estilo no encontrado');
  exigirPropio(e);
  if (cambios.nombre !== undefined) { if (!String(cambios.nombre).trim()) throw new Error('El estilo necesita un nombre'); e.nombre = String(cambios.nombre).trim(); }
  if (cambios.resumen !== undefined) e.resumen = String(cambios.resumen).trim();
  if (cambios.formato !== undefined) { if (!FORMATOS.includes(cambios.formato)) throw new Error('Formato inválido'); e.formato = cambios.formato; }
  if (cambios.herramientas !== undefined) {
    const validas = new Set(HERRAMIENTAS.map((h) => h.id));
    e.herramientas = cambios.herramientas.filter((h) => validas.has(h.id)).map((h) => ({ id: h.id, uso: String(h.uso || '').trim() }));
  }
  if (cambios.muestras !== undefined) {
    const rutas = cambios.muestras.map(String).filter(Boolean);
    const falta = rutas.find((r) => !fs.existsSync(r));
    if (falta) throw new Error(`No encuentro ${falta}`);
    e.muestras = rutas;
  }
  guardarEstilos(lista);
  return listarEstilos().find((x) => x.id === id);
}

export function guardarFichaEstilo(id, texto) {
  const lista = registroEstilos();
  const e = lista.find((x) => x.id === id);
  if (!e?.ficha) throw new Error('Este estilo no tiene ficha editable');
  exigirPropio(e);
  respaldar(e.ficha);
  fs.writeFileSync(e.ficha, texto, 'utf8');
  return listarEstilos().find((x) => x.id === id);
}

// Cambia solo la clave pedida de estilo.json; el resto del archivo queda igual.
export function guardarParametrosEstilo(id, clave, valor) {
  const e = registroEstilos().find((x) => x.id === id);
  if (!e?.parametros || !e.parametros.claves.includes(clave)) throw new Error('Parámetro no editable');
  exigirPropio(e);
  const todo = leerJson(e.parametros.archivo, {});
  respaldar(e.parametros.archivo);
  todo[clave] = valor;
  escribirJson(e.parametros.archivo, todo);
  return listarEstilos().find((x) => x.id === id);
}

export function archivoEstilo(id, cual, n = 0) {
  const e = registroEstilos().find((x) => x.id === id);
  if (!e) return null;
  const ruta = cual === 'miniatura' ? e.miniatura : e.muestras[Number(n)];
  return ruta && fs.existsSync(ruta) ? ruta : null;
}

// ---------- Reglas ----------
const RUTA_REGLAS = path.join(DATOS, 'reglas.json');
const leerReglas = () => leerJson(RUTA_REGLAS, { reglas: [], descartadas: [] });
const ALCANCES = ['general', 'reels', 'clientes', 'marca', 'estilo', 'carruseles'];
// Tema de la regla (para agrupar en la sección Reglas). Opcional.
export const TEMAS_REGLA = ['audio', 'imagen', 'textos', 'animacion', 'contenido', 'entrega'];
const validarTema = (t) => { if (t && !TEMAS_REGLA.includes(t)) throw new Error('Tema inválido'); return t || undefined; };

function validarAlcance(alcance) {
  if (!alcance || !ALCANCES.includes(alcance.tipo)) throw new Error('Alcance inválido');
  if ((alcance.tipo === 'marca' || alcance.tipo === 'estilo') && !alcance.ref) throw new Error('Elegí a qué marca o estilo aplica');
  if (alcance.tipo === 'estilo') { const e = registroEstilos().find((x) => x.id === alcance.ref); if (e) exigirPropio(e); }
  return alcance.tipo === 'marca' || alcance.tipo === 'estilo' ? { tipo: alcance.tipo, ref: alcance.ref } : { tipo: alcance.tipo };
}

export const listarReglas = () => leerReglas();

export function crearRegla({ texto, alcance, origen, origenComentario, tema }) {
  const datos = leerReglas();
  if (!String(texto || '').trim()) throw new Error('La regla está vacía');
  const regla = {
    id: crypto.randomUUID().slice(0, 8),
    alcance: validarAlcance(alcance),
    activa: true,
    origen: origen || 'Sala de Edición',
    texto: texto.trim(),
  };
  if (validarTema(tema)) regla.tema = tema;
  if (origenComentario) regla.origenComentario = origenComentario;
  datos.reglas.push(regla);
  escribirJson(RUTA_REGLAS, datos);
  return datos;
}

export function actualizarRegla(id, cambios) {
  const datos = leerReglas();
  const r = datos.reglas.find((x) => x.id === id);
  if (!r) throw new Error('Regla no encontrada');
  if (cambios.texto != null) r.texto = String(cambios.texto).trim();
  if (cambios.alcance) r.alcance = validarAlcance(cambios.alcance);
  if (cambios.activa != null) r.activa = Boolean(cambios.activa);
  if (cambios.tema !== undefined) { if (validarTema(cambios.tema)) r.tema = cambios.tema; else delete r.tema; }
  escribirJson(RUTA_REGLAS, datos);
  return datos;
}

export function borrarRegla(id) {
  const datos = leerReglas();
  datos.reglas = datos.reglas.filter((x) => x.id !== id);
  escribirJson(RUTA_REGLAS, datos);
  return datos;
}

// ---------- Copias de las reglas (modo desarrollador → Versiones) ----------
const DIR_PUNTOS = path.join(DATOS, 'respaldos', 'reglas');
const DE_MARCA_O_ESTILO = (r) => ['marca', 'estilo'].includes(r.alcance.tipo);
export function puntosReglas() {
  const archivos = fs.existsSync(DIR_PUNTOS) ? fs.readdirSync(DIR_PUNTOS).filter((f) => /^\d+\.json$/.test(f)) : [];
  const puntos = archivos.map((f) => ({ id: f.slice(0, -5), fecha: new Date(Number(f.slice(0, -5))).toISOString(), activas: leerJson(path.join(DIR_PUNTOS, f), { reglas: [] }).reglas.filter((r) => r.activa).length }));
  return { hayOriginal: PUBLICA, puntos: puntos.sort((a, b) => b.id - a.id).slice(0, 20) };
}
// Guarda una copia si algo cambió desde la última.
export function guardarPuntoReglas() {
  const actual = JSON.stringify(leerReglas(), null, 2) + '\n';
  const ultimo = puntosReglas().puntos[0];
  if (!ultimo || fs.readFileSync(path.join(DIR_PUNTOS, `${ultimo.id}.json`), 'utf8') !== actual) {
    fs.mkdirSync(DIR_PUNTOS, { recursive: true });
    fs.writeFileSync(path.join(DIR_PUNTOS, `${Date.now()}.json`), actual, 'utf8');
  }
  return puntosReglas();
}
export function volverReglas(id) {
  const ruta = id === 'original' ? path.join(PLANTILLA, 'reglas.json') : path.join(DIR_PUNTOS, `${/^\d+$/.test(id) ? id : 'x'}.json`);
  if ((id === 'original' && !PUBLICA) || !fs.existsSync(ruta)) throw new Error('No encontré esa versión de las reglas');
  const elegidas = leerJson(ruta, null);
  const ahora = leerReglas();
  guardarPuntoReglas();
  // Las originales reemplazan solo las generales; las de tus marcas y estilos quedan.
  escribirJson(RUTA_REGLAS, id === 'original' ? { ...ahora, reglas: [...elegidas.reglas.filter((r) => !DE_MARCA_O_ESTILO(r)), ...ahora.reglas.filter(DE_MARCA_O_ESTILO)] } : elegidas);
  return puntosReglas();
}

// Comentarios marcados "que sea regla" que todavía no se aceptaron ni descartaron.
export function listarPropuestas() {
  const { reglas, descartadas } = leerReglas();
  const usados = new Set([...descartadas, ...reglas.map((r) => r.origenComentario).filter(Boolean)]);
  const propuestas = [];
  for (const espacio of leerConfig().espacios) {
    for (const p of espacio.proyectos) {
      const proyecto = buscarProyecto(p.id);
      for (const pieza of listarPiezas(p.id) || []) {
        for (const c of leerRevision(proyecto, pieza.id).comentarios) {
          if (c.regla && !usados.has(c.id)) {
            propuestas.push({ ...c, proyecto: p.id, proyectoNombre: p.nombre, pieza: pieza.id, piezaNombre: pieza.nombre });
          }
        }
      }
    }
  }
  return propuestas;
}

export function descartarPropuesta(comentarioId) {
  const datos = leerReglas();
  if (!datos.descartadas.includes(comentarioId)) datos.descartadas.push(comentarioId);
  escribirJson(RUTA_REGLAS, datos);
  return datos;
}

// ---------- Recetas ----------
const RECETA_VACIA = { marca: null, estilos: [], reglasDesactivadas: [], voz: '', musica: '', notas: '' };
const rutaReceta = (proyectoId) => {
  if (!/^[\w-]+$/.test(proyectoId)) throw new Error('Proyecto inválido');
  return path.join(DATOS, 'recetas', `${proyectoId}.json`);
};

// Desde el 01/12/2026 la receta de un proyecto = la marca del proyecto + las preferencias de esa marca
// (estilos, voz, música, notas, stock, reglas apagadas, carpeta de entrega). El archivo de receta solo guarda la marca
// y, si existe, una carpeta de entrega propia del proyecto.
const marcaDeProyecto = (proyecto, receta) => {
  const marcas = registroMarcas();
  const ref = receta.marca || proyecto.marca;
  return marcas.find((m) => m.id === ref) || marcas.find((m) => m.nombre === ref) || null;
};

export function leerReceta(proyectoId) {
  const proyecto = buscarProyecto(proyectoId);
  if (!proyecto) throw new Error('Proyecto no encontrado');
  const archivo = leerJson(rutaReceta(proyectoId), {});
  const marca = marcaDeProyecto(proyecto, archivo);
  const prefs = { ...PREFERENCIAS_VACIAS, ...(marca?.preferencias || {}) };
  // Cada proyecto toma solo los estilos de su tipo (los reels no heredan los estilos de carruseles y viceversa).
  const familia = proyecto.tipo === 'reels' ? 'reels' : proyecto.tipo === 'carruseles' ? 'carruseles' : 'otros';
  const familiaDe = Object.fromEntries(registroEstilos().map((e) => [e.id, ['reels', 'carruseles'].includes(e.familia) ? e.familia : 'otros']));
  const estilos = prefs.estilos.filter((id) => (familiaDe[id] || 'otros') === familia);
  return { ...RECETA_VACIA, ...prefs, estilos, marca: marca?.id || null, entregas: archivo.entregas || prefs.entregas || undefined };
}

export function guardarReceta(proyectoId, receta) {
  const proyecto = buscarProyecto(proyectoId);
  if (!proyecto) throw new Error('Proyecto no encontrado');
  fs.mkdirSync(path.join(DATOS, 'recetas'), { recursive: true });
  const archivo = leerJson(rutaReceta(proyectoId), {});
  const nuevo = { marca: receta.marca !== undefined ? receta.marca : archivo.marca || null };
  if (archivo.entregas) nuevo.entregas = archivo.entregas;
  escribirJson(rutaReceta(proyectoId), nuevo);
  // Lo demás va a las preferencias de la marca.
  const prefs = Object.fromEntries(Object.entries(receta).filter(([k]) => k in PREFERENCIAS_VACIAS));
  if (nuevo.marca && Object.keys(prefs).length) guardarPreferencias(nuevo.marca, prefs);
  return leerReceta(proyectoId);
}

// Una sola vez: pasa lo que había en las recetas de los proyectos a las preferencias de cada marca.
export function migrarRecetasAMarcas() {
  const dir = path.join(DATOS, 'recetas');
  if (!fs.existsSync(dir)) return;
  const marcas = registroMarcas();
  if (marcas.some((m) => m.preferencias)) return; // ya migrado
  for (const archivo of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const r = leerJson(path.join(dir, archivo), {});
    const m = marcas.find((x) => x.id === r.marca);
    if (!m) continue;
    const p = { ...PREFERENCIAS_VACIAS, ...(m.preferencias || {}) };
    const unir = (a, b) => [...new Set([...(a || []), ...(b || [])])];
    p.estilos = unir(p.estilos, r.estilos);
    p.stock = unir(p.stock, r.stock);
    p.reglasDesactivadas = unir(p.reglasDesactivadas, r.reglasDesactivadas);
    for (const k of ['voz', 'musica', 'notas']) if (r[k] && !p[k]) p[k] = r[k];
    if (r.entregas && !p.entregas) p.entregas = r.entregas;
    m.preferencias = p;
  }
  for (const m of marcas) if (!m.preferencias) m.preferencias = { ...PREFERENCIAS_VACIAS };
  respaldar(path.join(DATOS, 'marcas.json'));
  guardarRegistro(marcas);
}

// Lo que Claude tiene que aplicar en un proyecto. Orden de prioridad: marca > estilo > tipo > general.
const PRIORIDAD = { marca: 0, estilo: 1, reels: 2, clientes: 2, carruseles: 2, general: 3 };

export function recetaEfectiva(proyectoId) {
  const proyecto = buscarProyecto(proyectoId);
  const receta = leerReceta(proyectoId);
  const familia = proyecto.tipo === 'reels' ? 'reels' : proyecto.tipo === 'carruseles' ? 'carruseles' : 'clientes';
  const aplica = (a) =>
    a.tipo === 'general' ||
    a.tipo === familia ||
    (a.tipo === 'marca' && a.ref === receta.marca) ||
    (a.tipo === 'estilo' && receta.estilos.includes(a.ref));
  const reglas = leerReglas()
    .reglas.filter((r) => r.activa && aplica(r.alcance))
    .map((r) => ({ ...r, desactivadaEnReceta: receta.reglasDesactivadas.includes(r.id) }))
    .sort((a, b) => PRIORIDAD[a.alcance.tipo] - PRIORIDAD[b.alcance.tipo]);
  return {
    proyecto: { id: proyecto.id, nombre: proyecto.nombre, familia },
    receta,
    marca: listarMarcas().find((m) => m.id === receta.marca) || null,
    estilos: listarEstilos().filter((e) => receta.estilos.includes(e.id)),
    reglas,
  };
}
