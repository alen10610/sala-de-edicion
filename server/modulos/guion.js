// Nueva pieza desde guion: catálogos (avatares, voces, favoritas), stock del cliente y pedidos.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buscarProyecto } from './proyectos.js';
import { archivoPermitido, dentroDeRaices, esLinkDrive } from './archivos.js';
import { agregarPedido } from './cola.js';

import { enDatos } from './ajustes.js';
const CATALOGOS = enDatos('catalogos');
const leer = (archivo, porDefecto) => {
  const ruta = path.join(CATALOGOS, archivo);
  return fs.existsSync(ruta) ? JSON.parse(fs.readFileSync(ruta, 'utf8')) : porDefecto;
};
const escribir = (archivo, datos) => fs.writeFileSync(path.join(CATALOGOS, archivo), JSON.stringify(datos, null, 2) + '\n', 'utf8');

export function catalogos() {
  return {
    avatares: leer('avatares.json', { avatares: [] }),
    voces: leer('voces.json', { voces: [] }),
    favoritas: leer('favoritas.json', []),
  };
}

export function guardarFavorita({ nombre, avatar, voz, estilo }) {
  if (!String(nombre || '').trim()) throw new Error('Poné un nombre a la combinación');
  if (!voz && !avatar) throw new Error('Elegí al menos una voz o un avatar');
  const favoritas = leer('favoritas.json', []);
  favoritas.push({ id: crypto.randomUUID().slice(0, 8), nombre: nombre.trim(), avatar: avatar || null, voz: voz || null, estilo: estilo || null });
  escribir('favoritas.json', favoritas);
  return favoritas;
}

export function borrarFavorita(id) {
  const favoritas = leer('favoritas.json', []).filter((f) => f.id !== id);
  escribir('favoritas.json', favoritas);
  return favoritas;
}

// Fotos y videos de las carpetas de stock (con subcarpetas, hasta 3 niveles y 600 archivos).
const MEDIOS = { '.jpg': 'imagen', '.jpeg': 'imagen', '.png': 'imagen', '.webp': 'imagen', '.mp4': 'video', '.mov': 'video', '.m4v': 'video', '.webm': 'video' };

export function listarStock(carpetas) {
  const salida = [];
  const recorrer = (dir, base, nivel) => {
    if (nivel > 3 || salida.length >= 600) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name.startsWith('.') || ent.name === 'node_modules') continue;
      const completa = path.join(dir, ent.name);
      if (ent.isDirectory()) recorrer(completa, base, nivel + 1);
      else if (MEDIOS[path.extname(ent.name).toLowerCase()] && salida.length < 600) {
        salida.push({
          ruta: completa.replace(/\\/g, '/'),
          nombre: ent.name,
          tipo: MEDIOS[path.extname(ent.name).toLowerCase()],
          subcarpeta: path.relative(base, dir).replace(/\\/g, '/'),
        });
      }
    }
  };
  for (const c of carpetas) {
    if (esLinkDrive(c)) continue; // los links de Drive no se exploran: el editor los baja al procesar el pedido
    if (!dentroDeRaices(c) || !fs.existsSync(c)) throw new Error(`Carpeta no permitida: ${c}`);
    recorrer(c, c, 0);
  }
  return salida;
}

export const claveMiniatura = (ruta) => `stock-${crypto.createHash('md5').update(ruta).digest('hex').slice(0, 16)}`;

const texto = (v) => String(v || '').trim();

export function crearPedidoDesdeGuion(proyectoId, datos) {
  const proyecto = buscarProyecto(proyectoId);
  if (!proyecto) throw new Error('Proyecto no encontrado');
  if (proyecto.tipo !== 'piezas') throw new Error('El modo desde guion es para proyectos de piezas (no para los reels de mentorías)');
  const nombre = texto(datos.nombre);
  if (!nombre) throw new Error('Poné un nombre al set');

  const escribirGuiones = datos.escribirGuiones
    ? {
        estructura: texto(datos.escribirGuiones.estructura) || 'proponer',
        cantidad: Math.min(6, Math.max(1, Number.parseInt(datos.escribirGuiones.cantidad, 10) || 3)),
        brief: texto(datos.escribirGuiones.brief),
      }
    : null;
  const piezas = escribirGuiones
    ? []
    : (datos.piezas || [])
        .map((p, i) => ({ titulo: texto(p.titulo) || `${nombre} ${i + 1}`, guion: texto(p.guion), estilo: p.estilo || 'set' }))
        .filter((p) => p.guion);
  if (!escribirGuiones && !piezas.length) throw new Error('Pegá al menos un guion (o pedile a Claude que los escriba)');
  if (escribirGuiones && !escribirGuiones.brief && !texto(datos.angulo)) throw new Error('Contale a Claude de qué tienen que tratar los guiones (ángulo o brief)');

  const stock = datos.stock || {};
  const carpetas = (stock.carpetas || []).filter((c) => esLinkDrive(c) || (dentroDeRaices(c) && fs.existsSync(c)));
  const filtrar = (lista) => (lista || []).map(archivoPermitido).filter(Boolean);

  return agregarPedido({
    tipo: 'crear',
    origen: 'guion',
    modo: 'guion',
    espacio: proyecto.espacio,
    proyecto: proyecto.id,
    nombre,
    angulo: texto(datos.angulo),
    estilo: datos.estilo || 'proponer',
    voz: datos.voz || 'proponer',
    avatar: datos.avatar || 'ninguno',
    // Avatar elegido pegando su link de HeyGen (reemplaza a la selección de la grilla) + aclaración de la persona.
    ...(texto(datos.avatarLink) ? { avatar: 'link', avatarLink: texto(datos.avatarLink) } : {}),
    ...(texto(datos.avatarNota) ? { avatarNota: texto(datos.avatarNota) } : {}),
    escribirGuiones,
    piezas,
    stock: { carpetas, obligatorias: filtrar(stock.obligatorias), excluidas: filtrar(stock.excluidas) },
    referencia: datos.referencia ? archivoPermitido(datos.referencia) : null,
    pedidosExtra: texto(datos.pedidosExtra),
  });
}

// Favoritos públicos de HeyGen: la persona pega el link o el ID del look desde la app.
export function agregarAvatarFavorito({ enlace, nombre }) {
  const ids = String(enlace || '').match(/[0-9a-f]{32}/gi);
  if (!ids) throw new Error('No encontré un ID de avatar en lo que pegaste (tiene 32 letras y números)');
  if (!String(nombre || '').trim()) throw new Error('Poné un nombre para reconocerlo');
  const id = ids[ids.length - 1].toLowerCase();
  const datos = leer('avatares.json', { avatares: [] });
  if (datos.avatares.some((a) => a.id === id)) throw new Error('Ese avatar ya está en el catálogo');
  datos.avatares.push({ id, nombre: nombre.trim(), grupo: 'favoritos', tipo: 'público', orientacion: '', uso: '', imagen: null, video: null });
  escribir('avatares.json', datos);
  return datos;
}

export function quitarAvatarFavorito(id) {
  const datos = leer('avatares.json', { avatares: [] });
  const a = datos.avatares.find((x) => x.id === id);
  if (!a || a.grupo !== 'favoritos') throw new Error('Solo se pueden quitar los favoritos agregados a mano');
  datos.avatares = datos.avatares.filter((x) => x.id !== id);
  escribir('avatares.json', datos);
  return datos;
}
