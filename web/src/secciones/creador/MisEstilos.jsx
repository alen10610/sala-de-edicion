// Seguimiento: pedidos de estilos, muestras de los propios y pedido de cambios.
import React, { useState } from 'react';
import { ArrowRight, Loader, Play, Send, WandSparkles } from 'lucide-react';
import { api, biblioteca, urlMiniaturaEstilo, urlMuestraEstilo } from '../../api.js';

const ESTADO = { pendiente: ['En espera', 'ambar'], 'en proceso': ['Claude lo está armando', 'azul'], 'esperando-respuesta': ['Te dejó preguntas', 'ambar'], hecho: ['Listo', 'verde'] };

export default function MisEstilos({ pedidos, estilos, onCambio, onEstilo, onCrear }) {
  const [cual, setCual] = useState('');
  const [cambio, setCambio] = useState('');
  const [aviso, setAviso] = useState('');
  const propios = estilos.filter((e) => e.familia === 'propios');
  const abiertos = pedidos.filter((p) => p.estado !== 'hecho');
  const lanzar = async () => {
    try { await api.procesarCola(); setAviso('Se abrió una ventana de Claude Code: aprobá los permisos que pida y dejala abierta.'); } catch (e) { setAviso(e.message); }
  };
  const pedir = async () => {
    try { await biblioteca.pedirCambioEstilo(cual, cambio); setCambio(''); setAviso('Cambio guardado. Tocá «Que Claude lo haga ahora».'); onCambio(); } catch (e) { setAviso(e.message); }
  };
  return (
    <div className="creador-form">
      <section className="card bloque-marca">
        <h3>En marcha</h3>
        {!abiertos.length && <p className="sub">No hay pedidos de estilos en curso.</p>}
        {abiertos.map((p) => {
          const [texto, tono] = ESTADO[p.estado] || [p.estado, ''];
          return (
            <div key={p.id} className="pozo creador-pedido">
              {p.estado === 'en proceso' ? <Loader size={16} className="girando" /> : <WandSparkles size={16} />}
              <span className="fila-texto"><span className="fila-titulo">{p.nombre}</span>{p.estado === 'esperando-respuesta' && <span className="fila-sub">Contestalas en «Cola del editor», abajo a la izquierda.</span>}{p.cambios && <span className="fila-sub">{p.cambios}</span>}</span>
              <span className={`chip ${tono}`}><span className="punto" />{texto}</span>
            </div>
          );
        })}
        {abiertos.some((p) => p.estado === 'pendiente') && <button className="btn chico creador-lanzar" onClick={lanzar}><Play size={14} /> Que Claude lo haga ahora</button>}
        {aviso && <p className="sub" role="status">{aviso}</p>}
      </section>

      <section className="card bloque-marca">
        <h3>Tus estilos</h3>
        {!propios.length && <p className="sub">Todavía no creaste ninguno. <button className="enlace" onClick={onCrear}>Crear el primero</button></p>}
        <div className="creador-propios">
          {propios.map((e) => (
            <article key={e.id} className="pozo">
              {e.muestras?.length > 0 ? <video src={urlMuestraEstilo(e.id, 0)} poster={urlMiniaturaEstilo(e.id)} controls preload="none" /> : <img src={urlMiniaturaEstilo(e.id)} alt="" />}
              <strong>{e.nombre}</strong><span className="fila-sub">{e.resumen}</span>
              <button className="btn-ghost chico" onClick={() => onEstilo(e.id)}>Ver la ficha <ArrowRight size={14} /></button>
            </article>
          ))}
        </div>
      </section>

      <section className="card bloque-marca">
        <h3>Pedir un cambio en un estilo</h3>
        <p className="sub">Sirve para los tuyos y para los que vienen con la Sala: en ese caso se crea tu propia versión.</p>
        <label>Estilo<select value={cual} onChange={(e) => setCual(e.target.value)}><option value="">Elegí un estilo</option>{[...propios, ...estilos.filter((e) => e.familia !== 'propios')].map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></label>
        <label>Qué cambiarías<textarea rows={3} value={cambio} onChange={(e) => setCambio(e.target.value)} placeholder="En qué segundo, qué pasa y cómo lo querés. Ej.: en el segundo 8 la foto entra de golpe; quiero que suba despacio" /></label>
        <button className="btn chico creador-lanzar" disabled={!cual || !cambio.trim()} onClick={pedir}><Send size={14} /> Guardar el pedido</button>
      </section>
    </div>
  );
}
