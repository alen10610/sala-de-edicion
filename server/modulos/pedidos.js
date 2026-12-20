// Pedidos de creación ("Nueva pieza → Desde crudo"). Se validan y se suman a la cola.
import { buscarProyecto } from './proyectos.js';
import { archivoPermitido } from './archivos.js';
import { agregarPedido } from './cola.js';

const MODOS = {
  reels: ['mentoria'],
  piezas: ['corta', 'variantes'],
};

const entero = (v, min, max, porDefecto) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : porDefecto;
};

export function crearPedidoDesdeCrudo(proyectoId, datos) {
  const proyecto = buscarProyecto(proyectoId);
  if (!proyecto) throw new Error('Proyecto no encontrado');
  const modo = datos.modo;
  if (!(MODOS[proyecto.tipo] || []).includes(modo)) throw new Error('Ese modo no está disponible en este proyecto');

  const crudos = (datos.crudos || []).map(archivoPermitido);
  if (!crudos.length || crudos.some((c) => !c)) throw new Error('Elegí al menos un crudo (y que exista)');
  const nombre = String(datos.nombre || '').trim();
  if (!nombre) throw new Error('Poné un nombre');

  const pedido = {
    tipo: 'crear',
    origen: 'crudo',
    modo,
    espacio: proyecto.espacio,
    proyecto: proyecto.id,
    nombre,
    crudos,
    estilo: datos.estilo || 'proponer',
    referencia: datos.referencia ? archivoPermitido(datos.referencia) : null,
    pedidosExtra: String(datos.pedidosExtra || '').trim(),
  };

  if (modo === 'variantes') {
    const v = datos.variantes || {};
    pedido.variantes = {
      detectar: Boolean(v.detectar),
      hooks: entero(v.hooks, 1, 10, 3),
      cuerpos: entero(v.cuerpos, 1, 5, 1),
      cierres: entero(v.cierres, 1, 5, 1),
      combinar: v.combinar === 'todas' ? 'todas' : 'hooks',
    };
  }
  if (modo === 'mentoria') {
    const m = datos.mentoria || {};
    pedido.mentoria = {
      cantidad: entero(m.cantidad, 1, 40, 6),
      duracion: String(m.duracion || '30-60 s'),
      temas: String(m.temas || '').trim(),
      revisarFragmentos: m.revisarFragmentos !== false,
      grabacionMeet: m.grabacionMeet ? archivoPermitido(m.grabacionMeet) : null,
    };
  }
  return agregarPedido(pedido);
}
