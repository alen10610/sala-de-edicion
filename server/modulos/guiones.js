// Bandeja de guiones (los carga Alen o el agente guionista, Shakespeare) y pedidos de edición
// (guion + estilo + marca → pedido en la cola para el agente editor). La app no escribe guiones.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mammoth from 'mammoth';
import { leerConfig, crearProyecto, carpetasConfig } from './proyectos.js';
import { listarMarcas, listarEstilos } from './biblioteca.js';
import { agregarPedido, leerCola } from './cola.js';
import { archivoPermitido, dentroDeRaices, esLinkDrive } from './archivos.js';
import { limpiarIndicaciones } from './indicaciones.js';
import { listarMotion } from './motion.js';
import { catalogos } from './guion.js';

import { PUBLICA, enDatos } from './ajustes.js';
const QUIEN = PUBLICA ? 'Vos' : 'Alen';
const RUTA = enDatos('guiones.json');
const ESTADOS = ['sin-asignar', 'en-edicion', 'editado'];
const texto = (v) => String(v ?? '').trim();

const escribir = (lista) => fs.writeFileSync(RUTA, JSON.stringify(lista, null, 2) + '\n', 'utf8');

// Si el pedido de un guion "en edición" se canceló (ya no está en la cola), el guion vuelve a la bandeja.
function leer() {
  const lista = fs.existsSync(RUTA) ? JSON.parse(fs.readFileSync(RUTA, 'utf8')) : [];
  const ids = new Set(leerCola().map((p) => p.id));
  let cambio = false;
  for (const g of lista) {
    if (g.estado === 'en-edicion' && g.edicion?.pedido && !ids.has(g.edicion.pedido)) {
      g.estado = 'sin-asignar';
      delete g.edicion;
      cambio = true;
    }
  }
  // Un video filmado cancelado no deja un guion vacío en la lista: se vuelve a mandar desde Editar.
  const sobran = lista.filter((g) => g.deVideo && g.estado === 'sin-asignar');
  if (sobran.length) { for (const g of sobran) lista.splice(lista.indexOf(g), 1); cambio = true; }
  if (cambio) escribir(lista);
  return lista;
}

// El estado "en edición" pasa a "editado" solo cuando el pedido de la cola quedó hecho.
function conEstadoActual(g) {
  if (g.estado !== 'en-edicion' || !g.edicion?.pedido) return g;
  const pedido = leerCola().find((p) => p.id === g.edicion.pedido);
  return pedido?.estado === 'hecho' ? { ...g, estado: 'editado' } : g;
}

export function listarGuiones({ estado } = {}) {
  const lista = leer().map(conEstadoActual).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return estado ? lista.filter((g) => g.estado === estado) : lista;
}

// Texto de un archivo subido desde el navegador (base64): .txt, .md o .docx.
async function textoDeArchivo({ nombre, base64 }) {
  const ext = path.extname(String(nombre || '')).toLowerCase();
  const datos = Buffer.from(String(base64 || ''), 'base64');
  if (ext === '.docx') return (await mammoth.extractRawText({ buffer: datos })).value;
  if (ext === '.txt' || ext === '.md') return datos.toString('utf8');
  throw new Error('El archivo tiene que ser .docx, .txt o .md');
}

export async function crearGuion({ titulo, texto: cuerpo, archivo, autor, notas }) {
  let contenido = texto(cuerpo);
  if (!contenido && archivo) contenido = texto(await textoDeArchivo(archivo));
  if (!contenido) throw new Error('Pegá el guion o subí el archivo');
  const nombreArchivo = archivo?.nombre ? path.basename(archivo.nombre, path.extname(archivo.nombre)) : '';
  const guion = {
    id: crypto.randomUUID().slice(0, 8),
    titulo: texto(titulo) || nombreArchivo || contenido.split('\n')[0].slice(0, 60),
    texto: contenido,
    autor: texto(autor) || QUIEN,
    notas: texto(notas),
    fecha: new Date().toISOString(),
    estado: 'sin-asignar',
  };
  const lista = leer();
  lista.push(guion);
  escribir(lista);
  return guion;
}

export function actualizarGuion(id, cambios) {
  const lista = leer();
  const g = lista.find((x) => x.id === id);
  if (!g) throw new Error('Guion no encontrado');
  if (cambios.titulo != null) g.titulo = texto(cambios.titulo) || g.titulo;
  if (cambios.texto != null) {
    if (g.estado !== 'sin-asignar') throw new Error('Este guion ya está en edición: no se puede cambiar el texto');
    g.texto = texto(cambios.texto) || g.texto;
  }
  if (cambios.estado != null && ESTADOS.includes(cambios.estado)) g.estado = cambios.estado;
  escribir(lista);
  return conEstadoActual(g);
}

export function borrarGuion(id) {
  const lista = leer();
  const g = lista.find((x) => x.id === id);
  if (!g) throw new Error('Guion no encontrado');
  if (g.estado !== 'sin-asignar') throw new Error('Solo se pueden borrar guiones que todavía no se mandaron a editar');
  escribir(lista.filter((x) => x.id !== id));
  return { ok: true };
}

// Proyecto de piezas de la marca (donde van los videos que se editan). Si no existe, se crea en la carpeta del cliente.
function proyectoDeMarca(marca) {
  const config = leerConfig();
  const todos = config.espacios.flatMap((e) => e.proyectos.map((p) => ({ ...p, espacio: e.id })));
  const existente = todos.find((p) => p.marca === marca.id && p.tipo === 'piezas');
  if (existente) return existente;
  const espacio = config.espacios.some((e) => e.id === marca.espacio) ? marca.espacio : config.espacios[0].id;
  return { ...crearProyecto(espacio, { nombre: `${marca.nombre} · Videos`, carpeta: marca.carpeta, marca: marca.id }), espacio };
}

// Sin marca: el video usa los colores y las letras del ejemplo del estilo y se guarda en «Videos sin marca».
const SIN_MARCA = 'estilo';
function proyectoSinMarca() {
  const config = leerConfig();
  for (const e of config.espacios) { const p = e.proyectos.find((x) => x.id === 'videos-sin-marca'); if (p) return { ...p, espacio: e.id }; }
  const carpeta = path.join(carpetasConfig().clientes, 'Videos sin marca');
  fs.mkdirSync(carpeta, { recursive: true });
  const espacio = config.espacios[0].id;
  return { ...crearProyecto(espacio, { nombre: 'Videos sin marca', carpeta }), espacio };
}

// Guion + estilo + marca → pedido para el agente editor. El editor elige herramientas según la ficha del estilo.
export function crearEdicion({ guion: guionId, estilo, marca: marcaId, notas, autor, crudos: crudosPedidos, usoCrudo, motion: motionPedido, motionResto, indicaciones: indicacionesPedidas, estilosMotion: estilosMotionPedidos, avatar: avatarPedido, stock: stockPedido, musica: musicaPedida, voz: vozPedida, vozNota: vozNotaPedida, camino, tituloVideo, guionVideo, presenta }) {
  const lista = leer();
  // Dos caminos: «guion» (texto → voz, avatar o motion) y «video» (la persona ya se filmó: se transcribe y se subtitula).
  const video = camino === 'video';
  if (video && !crudosPedidos?.length) throw new Error('Elegí tu video');
  const guion = video
    ? { id: crypto.randomUUID().slice(0, 8), titulo: texto(tituloVideo) || path.basename(String(crudosPedidos[0]), path.extname(String(crudosPedidos[0]))), texto: texto(guionVideo), autor: texto(autor) || QUIEN, notas: '', fecha: new Date().toISOString(), estado: 'sin-asignar', deVideo: true }
    : lista.find((g) => g.id === guionId);
  if (!guion) throw new Error('Elegí un guion de la bandeja');
  if (guion.estado !== 'sin-asignar') throw new Error('Ese guion ya se mandó a editar');
  const sinMarca = marcaId === SIN_MARCA;
  const marca = sinMarca ? null : listarMarcas().find((m) => m.id === marcaId);
  if (!marca && !sinMarca) throw new Error('Elegí la marca');
  // Alcanza con un estilo de edición o con estilos de motion: si solo hay motion, el pedido va con estilo 'motion'.
  const conMotion = Array.isArray(estilosMotionPedidos) && estilosMotionPedidos.length > 0;
  const estiloId = estilo && estilo !== 'proponer' ? estilo : conMotion && !estilo ? 'motion' : 'proponer';
  const estiloElegido = listarEstilos().find((e) => e.id === estiloId);
  if (!['proponer', 'motion'].includes(estiloId) && !estiloElegido) throw new Error('Estilo no encontrado');

  // Crudo grabado a cámara (opcional): archivos elegidos del disco, sin copiarlos.
  const crudos = (Array.isArray(crudosPedidos) ? crudosPedidos : []).map(archivoPermitido);
  if (crudos.some((c) => !c)) throw new Error('Algún crudo no existe o está fuera de las carpetas permitidas');
  const uso = crudos.length ? (!video && usoCrudo === 'partes' ? 'partes' : 'continua') : null;

  // Motion (opcional): recurso del catálogo por frase del guion. El resto lo propone el editor o va sin motion.
  const disponibles = new Map(listarMotion().map((r) => [r.id, r]));
  const motion = (Array.isArray(motionPedido) ? motionPedido : []).map((m) => {
    const r = disponibles.get(m?.recurso);
    if (!r || !['aprobado', 'en-prueba'].includes(r.estado)) throw new Error(`El recurso de motion «${m?.recurso}» no está disponible`);
    return { frase: Number(m.frase) + 1, texto: texto(m.texto), recurso: r.id, nombre: r.nombre, codigo: r.codigo };
  });
  const restoMotion = motionResto === 'nada' ? 'nada' : 'proponer';
  // Estilos de motion (subapartado del paso Estilo): familias del catálogo de Motion; vacío = las propone el editor.
  const pedidosMotion = Array.isArray(estilosMotionPedidos) ? estilosMotionPedidos.map(String) : [];
  const estilosMotionValidos = new Set(pedidosMotion.length ? listarMotion().map((r) => r.estilo || 'General') : []);
  const malMotion = pedidosMotion.find((e) => !estilosMotionValidos.has(e));
  if (malMotion) throw new Error(`El estilo de motion «${malMotion}» no existe`);
  const estilosMotion = [...new Set(pedidosMotion)];

  // Indicaciones del chat de Editar: mandan sobre lo elegido en los pasos cuando se contradicen.
  const indicaciones = limpiarIndicaciones(indicacionesPedidas);
  const textoIndicaciones = indicaciones.map((i) => i.texto || '(nota de voz sin transcribir: escuchar el audio)').join(' · ');

  const proyecto = sinMarca ? proyectoSinMarca() : proyectoDeMarca(marca);
  const prefs = marca?.preferencias || {};
  // Avatar, stock y música de ESTE video (paso de Editar): si no se eligen, van los de la marca.
  const avatarVideo = texto(avatarPedido);
  // Voz de ElevenLabs elegida en Editar para este video (voice_id); si no, la de la marca.
  const vozVideo = texto(vozPedida);
  if (vozVideo && !catalogos().voces.voces.some((v) => v.id === vozVideo)) throw new Error('Esa voz no está en el catálogo de ElevenLabs de la Sala');
  const stockVideo = Array.isArray(stockPedido) ? stockPedido.map(String) : null;
  if (stockVideo?.some((c) => !esLinkDrive(c) && (!dentroDeRaices(c) || !fs.existsSync(c) || !fs.statSync(c).isDirectory()))) throw new Error('Alguna carpeta de stock no existe o está fuera de las carpetas permitidas');
  const musicaVideo = musicaPedida ? archivoPermitido(musicaPedida) : null;
  if (musicaPedida && !musicaVideo) throw new Error('El tema de música no existe o está fuera de las carpetas permitidas');
  const pedido = agregarPedido({
    tipo: 'crear',
    origen: 'editar',
    modo: 'guion',
    // transcribir: el texto y los subtítulos salen del video; si vino un guion, es solo para escribir bien los nombres.
    ...(video ? { transcribir: true } : ['avatar', 'motion'].includes(presenta) ? { presenta } : {}),
    espacio: proyecto.espacio,
    proyecto: proyecto.id,
    // marca null + sinMarca: colores y letras del ejemplo del estilo elegido (nunca su logo, nombre ni datos).
    marca: marca?.id || null,
    ...(sinMarca ? { sinMarca: true } : {}),
    herramientas: estiloElegido ? estiloElegido.herramientas : 'proponer',
    guion: guion.id,
    nombre: guion.titulo,
    estilo: estiloId,
    // Voz y avatar: los que eligió la marca en Preferencias; si no eligió, los propone el editor.
    motorVoz: video ? 'propia' : vozVideo ? 'elevenlabs' : prefs.motorVoz || 'proponer',
    voz: video ? 'propia' : vozVideo ? vozVideo : prefs.motorVoz === 'elevenlabs' && prefs.vozElevenlabs ? prefs.vozElevenlabs : prefs.motorVoz === 'heygen' ? 'heygen' : prefs.motorVoz === 'propia' ? 'propia' : 'proponer',
    avatar: video || presenta === 'motion' ? 'ninguno' : presenta === 'avatar' && (avatarVideo || prefs.avatarHeygen) === 'ninguno' ? 'proponer' : avatarVideo || prefs.avatarHeygen || 'proponer',
    vozNota: vozVideo ? [texto(vozNotaPedida), 'Voz elegida en Editar para este video (ElevenLabs v4).'].filter(Boolean).join(' · ') : prefs.voz || '',
    avatarNota: prefs.avatar || '',
    // Colores y letras de la marca para los estilos con roles (Marcas → Preferencias). Vacío = los del estilo.
    tema: prefs.tema && Object.keys(prefs.tema).length ? prefs.tema : null,
    // Música: tema elegido para este video (archivo) o la nota de la marca; vacío = la elige el editor.
    musica: musicaVideo ? { archivo: musicaVideo } : { nota: prefs.musica || '' },
    // continua = la pieza se edita sobre la toma a cámara; partes = el crudo se intercala con el resto.
    crudos,
    usoCrudo: uso,
    // motion: [{ frase (1 = primera), texto, recurso, nombre, codigo }] · motionResto: 'proponer' (el editor elige en el resto) | 'nada'
    motion,
    motionResto: restoMotion,
    // estilosMotion: [] = que los proponga el editor; si hay, los recursos de motion salen de esas familias.
    estilosMotion,
    piezas: [{ titulo: guion.titulo, guion: guion.texto, estilo: 'set' }],
    // Stock: las carpetas de la marca (Marcas → Archivos). El editor busca ahí antes de generar con IA (regla g11).
    stock: { carpetas: stockVideo || (Array.isArray(prefs.stock) ? prefs.stock : []), obligatorias: [], excluidas: [] },
    referencia: null,
    indicaciones,
    pedidosExtra: [texto(notas), textoIndicaciones].filter(Boolean).join(' · '),
    pedidoPor: texto(autor) || QUIEN,
  });
  if (video) lista.push(guion);
  guion.estado = 'en-edicion';
  guion.edicion = { pedido: pedido.id, estilo: estiloId, marca: marca?.id || SIN_MARCA, proyecto: proyecto.id, fecha: pedido.fecha, notas: texto(notas), indicaciones, crudos, usoCrudo: uso, motion, motionResto: restoMotion, estilosMotion, voz: vozVideo || undefined, avatar: avatarVideo || undefined, stock: stockVideo || undefined, musica: musicaVideo || undefined };
  escribir(lista);
  return { guion, pedido };
}
