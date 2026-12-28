import React, { useEffect, useState } from 'react';
import { api, crudo, entregas, urlMiniatura } from '../api.js';
import { BarraAvance, useTrabajo } from './cola/Trabajo.jsx';

const MODO_PEDIDO = { corta: 'Pieza corta', variantes: 'Variantes de hooks', mentoria: 'Mentoría larga', guion: 'Desde guion', fragmentos: 'Fragmentos de la semana', carrusel: 'Carrusel' };

// Resumen del pedido para el globito de la tarjeta (cada tipo de pedido trae datos distintos).
function resumenPedido(p) {
  if (p.origen === 'guion') return `${p.piezas.length || p.escribirGuiones?.cantidad} guion(es) · estilo: ${p.estilo}`;
  if (p.origen === 'fragmentos') return `${p.fragmentos.length} fragmento(s): ${p.fragmentos.map((f) => f.id).join(', ')} · estilo: ${p.estilo}`;
  if (p.origen === 'tema') return `${p.tema.slice(0, 120)} · estilo: ${p.estilo}`;
  return `${p.crudos?.length || 0} crudo(s) · estilo: ${p.estilo}`;
}

export default function Tablero({ proyecto, estados, onAbrir, onNuevaPieza, onNuevaGuion, onFragmentos, onNuevoCarrusel }) {
  const [piezas, setPiezas] = useState(null);
  const [serie, setSerie] = useState('Todas');
  const [error, setError] = useState('');
  const [pedidos, setPedidos] = useState([]);
  const { trabajo } = useTrabajo();
  const avanceDe = (id) => trabajo.pedidos.find((p) => p.id === id);
  // Correcciones y pruebas de una pieza que ya existe.
  const cambioDe = (pieza) => trabajo.pedidos.find((p) => p.proyecto === proyecto.id && p.pieza === pieza && p.tipo !== 'crear');

  useEffect(() => {
    setPiezas(null);
    api.piezas(proyecto.id).then(setPiezas).catch((e) => setError(e.message));
  }, [proyecto.id]);

  // Pedidos de creación pendientes de este proyecto. Cuando Claude termina uno, se recargan las piezas.
  useEffect(() => {
    let anteriores = null;
    const actualizar = () => api.cola().then((cola) => {
      const mios = cola.filter((p) => p.tipo === 'crear' && p.proyecto === proyecto.id && p.estado !== 'hecho');
      if (anteriores !== null && mios.length < anteriores) api.piezas(proyecto.id).then(setPiezas);
      anteriores = mios.length;
      setPedidos(mios);
    }).catch(() => {});
    actualizar();
    const t = setInterval(actualizar, 5000);
    return () => clearInterval(t);
  }, [proyecto.id]);

  const cancelar = async (id) => {
    if (!confirm('¿Cancelar este pedido?')) return;
    try { await crudo.cancelarPedido(id); setPedidos((ps) => ps.filter((p) => p.id !== id)); }
    catch (e) { alert(e.message); }
  };

  if (error) return <div className="aviso-error">{error}</div>;
  if (!piezas) return <div className="cargando">Leyendo piezas…</div>;

  const series = ['Todas', ...new Set(piezas.map((p) => p.serie))];
  const visibles = serie === 'Todas' ? piezas : piezas.filter((p) => p.serie === serie);
  const listas = piezas.filter((p) => p.estado === 'Aprobado' || p.estado === 'Entregado').length;

  return (
    <main className="tablero">
      <div className="tablero-cabecera">
        <div className="series">
          {series.map((s) => (
            <button key={s} className={s === serie ? 'activo' : ''} onClick={() => setSerie(s)}>{s}</button>
          ))}
        </div>
        <div className="avance">
          <span>{listas} de {piezas.length} listas</span>
          <div className="avance-barra"><div style={{ width: `${(listas / (piezas.length || 1)) * 100}%` }} /></div>
          {onNuevaPieza && <button className="boton-nueva" onClick={onNuevaPieza}>+ Nueva pieza desde crudo</button>}
          {onNuevaGuion && <button className="boton-nueva" onClick={onNuevaGuion}>+ Nueva pieza desde guion</button>}
          {onNuevoCarrusel && <button className="boton-nueva" onClick={onNuevoCarrusel}>+ Nuevo carrusel</button>}
          {onFragmentos && <button className="boton-nueva" onClick={onFragmentos}>★ Fragmentos de la semana</button>}
        </div>
      </div>

      <div className="columnas">
        {estados.map((estado) => {
          const enEstado = visibles.filter((p) => p.estado === estado);
          // Entregado: las últimas entregas arriba, las más viejas al final.
          if (estado === 'Entregado') enEstado.sort((a, b) => (b.entregado || '').localeCompare(a.entregado || ''));
          return (
            <section key={estado} className="columna">
              <h2>{estado} <span>{enEstado.length + (estado === 'En edición' ? pedidos.length : 0)}</span></h2>
              <div className="tarjetas">
                {estado === 'En edición' && pedidos.map((p) => (
                  <div key={p.id} className="tarjeta-pedido" title={resumenPedido(p)}>
                    <span className="etiqueta">PEDIDO · {MODO_PEDIDO[p.modo] || p.modo}</span>
                    <div className="tarjeta-nombre">{p.nombre}</div>
                    <div className="fila-pedido">
                      <span>{p.estado === 'pendiente' ? 'En la cola del editor' : 'Claude lo está editando'}</span>
                      {p.estado === 'pendiente' && <button onClick={() => cancelar(p.id)}>Cancelar</button>}
                    </div>
                    {avanceDe(p.id) && <BarraAvance p={avanceDe(p.id)} />}
                  </div>
                ))}
                {enEstado.map((p) => {
                  const ultima = p.versiones[p.versiones.length - 1];
                  return (
                    <button key={p.id} className="tarjeta" onClick={() => onAbrir(p.id)} title={p.combinacion ? `Combinación: ${p.combinacion}` : undefined}>
                      {ultima ? (
                        <img src={urlMiniatura(proyecto.id, p.id, ultima)} alt="" loading="lazy" />
                      ) : (
                        <div className="sin-video">Sin exportar</div>
                      )}
                      <div className="tarjeta-texto">
                        <div className="tarjeta-nombre">{p.nombre}</div>
                        <div className="tarjeta-datos">
                          {ultima && <span>v{ultima}</span>}
                          {p.estilo && <span>{p.estilo}</span>}
                          {p.comentarios > 0 && <span>{p.comentarios} coment.</span>}
                        </div>
                        {cambioDe(p.id) && <BarraAvance p={cambioDe(p.id)} />}
                        {ultima && (p.estado === 'Aprobado' || p.estado === 'Entregado') && (
                          // span y no button: la tarjeta entera ya es un botón (abre el visor).
                          <span
                            role="button"
                            className="tarjeta-ubicacion"
                            title={`Abrir en el Explorador la carpeta del archivo original (v${ultima})`}
                            onClick={(e) => { e.stopPropagation(); entregas.mostrarArchivo(proyecto.id, p.id, ultima).catch((err) => alert(err.message)); }}
                          >📂 Abrir ubicación</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
