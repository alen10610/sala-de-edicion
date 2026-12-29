// Fragmentos de las mentorías de la semana: lee los .md que arma la tarea de los viernes
// (trabajo/fragmentos *.md del proyecto de reels) y crea pedidos con los que la persona elige.
import fs from 'node:fs';
import path from 'node:path';
import { buscarProyecto, leerConfig } from './proyectos.js';
import { agregarPedido, leerCola } from './cola.js';

import { enDatos } from './ajustes.js';
const ELEGIDOS = enDatos('fragmentos-elegidos.json');

// Registro { archivo: { idFragmento: { pedido, fecha, pieza } } }.
// Si un pedido se canceló (ya no está en la cola) y todavía no tiene pieza, el fragmento vuelve a estar libre.
function leerElegidos() {
  if (!fs.existsSync(ELEGIDOS)) return {};
  const registro = JSON.parse(fs.readFileSync(ELEGIDOS, 'utf8'));
  const pedidos = new Set(leerCola().map((p) => p.id));
  for (const archivo of Object.keys(registro)) {
    for (const [id, r] of Object.entries(registro[archivo])) if (!r.pieza && !pedidos.has(r.pedido)) delete registro[archivo][id];
  }
  return registro;
}

function proyectoReels(proyectoId) {
  const p = buscarProyecto(proyectoId);
  if (!p || p.tipo !== 'reels') throw new Error('Los fragmentos son del proyecto de reels');
  return p;
}

function archivoValido(proyecto, archivo) {
  if (!/^fragmentos [^/\\]+\.md$/.test(archivo || '')) throw new Error('Archivo de fragmentos inválido');
  const ruta = path.join(proyecto.carpeta, 'trabajo', archivo);
  if (!fs.existsSync(ruta)) throw new Error('No encontré ese archivo de fragmentos');
  return ruta;
}

export function listarSemanas(proyectoId) {
  const proyecto = proyectoReels(proyectoId);
  const dir = path.join(proyecto.carpeta, 'trabajo');
  const elegidos = leerElegidos();
  return fs.readdirSync(dir)
    .filter((a) => /^fragmentos .+\.md$/.test(a))
    .map((archivo) => {
      const titulo = (fs.readFileSync(path.join(dir, archivo), 'utf8').match(/^# (.+)$/m) || [])[1] || archivo;
      return {
        archivo,
        titulo,
        fecha: fs.statSync(path.join(dir, archivo)).mtime.toISOString(),
        elegidos: Object.keys(elegidos[archivo] || {}).length,
      };
    })
    .sort((a, b) => b.archivo.localeCompare(a.archivo));
}

const celdas = (linea) => linea.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const buscarCol = (cab, ...claves) => cab.findIndex((c) => claves.some((k) => c.toLowerCase().startsWith(k)));

// Convierte el .md en { titulo, fuentes (markdown), pilares: [{ nombre, fragmentos: [...] }] }.
function parsear(texto) {
  const lineas = texto.split(/\r?\n/);
  const titulo = (texto.match(/^# (.+)$/m) || [])[1] || '';
  const iniPilar = lineas.findIndex((l) => /^## /.test(l));
  const iniTabla = lineas.findIndex((l) => /^\| *# *\|/.test(l));
  const corte = [iniPilar, iniTabla].filter((i) => i >= 0);
  const fuentes = lineas.slice(1, corte.length ? Math.min(...corte) : lineas.length).join('\n').trim();

  const pilares = [];
  let pilar = null;
  let cab = null;
  for (const linea of lineas) {
    if (/^## /.test(linea)) {
      pilar = { nombre: linea.replace(/^## /, '').trim(), fragmentos: [] };
      pilares.push(pilar);
      cab = null;
      continue;
    }
    if (!linea.trim().startsWith('|')) { cab = null; continue; }
    const fila = celdas(linea);
    if (fila.every((c) => /^:?-+:?$/.test(c))) continue;
    if (fila[0] === '#') { cab = fila; continue; }
    if (!cab) continue;
    if (!pilar) { pilar = { nombre: 'Fragmentos', fragmentos: [] }; pilares.push(pilar); }
    const col = (i) => (i >= 0 ? fila[i] || '' : '');
    const iTramo = buscarCol(cab, 'tramo');
    const tramo = iTramo >= 0 ? col(iTramo) : [col(buscarCol(cab, 'entrada')), col(buscarCol(cab, 'salida'))].filter(Boolean).join('–');
    const iDesc = buscarCol(cab, 'qué', 'que', 'pregunta', 'concepto', 'título', 'titulo', 'pantalla');
    const estrellas = (col(buscarCol(cab, '★')).match(/★/g) || []).length;
    pilar.fragmentos.push({
      id: fila[0],
      fecha: col(buscarCol(cab, 'fecha')),
      tramo,
      descripcion: col(iDesc),
      estrellas,
      estadoArchivo: col(buscarCol(cab, 'estado')),
      extra: cab.map((c, i) => [c, fila[i]]).filter(([c], i) => i > 0 && ![iTramo, iDesc].includes(i) && !/^(fecha|★|entrada|salida|estado)/i.test(c) && fila[i]),
    });
  }
  return { titulo, fuentes, pilares: pilares.filter((p) => p.fragmentos.length) };
}

export function leerSemana(proyectoId, archivo) {
  const proyecto = proyectoReels(proyectoId);
  const datos = parsear(fs.readFileSync(archivoValido(proyecto, archivo), 'utf8'));
  return { archivo, ...datos, elegidos: leerElegidos()[archivo] || {} };
}

// destino "reel" (proyecto de reels) o "carrusel" (proyecto de carruseles del mismo espacio).
// En el registro, los reels se anotan como "T1" y los carruseles como "T1:carrusel".
export function pedirFragmentos(proyectoId, { archivo, ids, estilo, pedidosExtra, destino, unir }) {
  const proyecto = proyectoReels(proyectoId);
  const semana = parsear(fs.readFileSync(archivoValido(proyecto, archivo), 'utf8'));
  const todos = semana.pilares.flatMap((p) => p.fragmentos.map((f) => ({ ...f, pilar: p.nombre })));
  const carrusel = destino === 'carrusel';
  const clave = (id) => (carrusel ? `${id}:carrusel` : id);
  const yaPedidos = leerElegidos()[archivo] || {};
  const elegidos = (ids || []).map((id) => todos.find((f) => f.id === id)).filter((f) => f && !yaPedidos[clave(f.id)]);
  if (!elegidos.length) throw new Error(carrusel ? 'Elegí al menos un fragmento que no se haya pedido como carrusel' : 'Elegí al menos un fragmento que no se haya pedido como reel');

  let destinoProyecto = proyecto;
  if (carrusel) {
    destinoProyecto = leerConfig().espacios.flatMap((e) => e.proyectos.map((p) => ({ ...p, espacio: e.id })))
      .find((p) => p.tipo === 'carruseles' && p.espacio === proyecto.espacio);
    if (!destinoProyecto) throw new Error('No hay un proyecto de carruseles en este espacio');
  }
  const periodo = semana.titulo.replace(/^Fragmentos para reels: /, '');
  const cantidad = carrusel && unir ? 1 : elegidos.length;

  const pedido = agregarPedido({
    tipo: 'crear',
    origen: 'fragmentos',
    modo: carrusel ? 'carrusel' : 'fragmentos',
    espacio: destinoProyecto.espacio,
    proyecto: destinoProyecto.id,
    nombre: `${cantidad} ${carrusel ? (cantidad === 1 ? 'carrusel' : 'carruseles') : 'reels'} · ${periodo}`,
    archivoFragmentos: `${proyecto.carpeta}/trabajo/${archivo}`,
    fragmentos: elegidos.map(({ id, fecha, tramo, descripcion, pilar }) => ({ id, fecha, tramo, descripcion, pilar })),
    ...(carrusel ? { unir: Boolean(unir) } : {}),
    estilo: estilo || 'proponer',
    pedidosExtra: String(pedidosExtra || '').trim(),
  });

  const registro = leerElegidos();
  registro[archivo] = registro[archivo] || {};
  for (const f of elegidos) registro[archivo][clave(f.id)] = { pedido: pedido.id, fecha: pedido.fecha, pieza: null };
  fs.writeFileSync(ELEGIDOS, JSON.stringify(registro, null, 2) + '\n', 'utf8');
  return pedido;
}
