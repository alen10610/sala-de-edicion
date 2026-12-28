// Seguimiento: pedidos de estilos, muestras de los propios y pedido de cambios.
import React, { useState } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import { biblioteca, urlMiniaturaEstilo, urlMuestraEstilo } from '../../api.js';
import { AvancePedido, useTrabajo } from '../cola/Trabajo.jsx';

export default function MisEstilos({ estilos, onCambio, onEstilo, onCrear }) {
  const [cual, setCual] = useState('');
  const [cambio, setCambio] = useState('');
  const [aviso, setAviso] = useState('');
  const propios = estilos.filter((e) => e.familia === 'propios');
  const { trabajo, error, seguir, detener } = useTrabajo();
  const abiertos = trabajo.pedidos.filter((p) => p.tipo === 'estilo');
  const pedir = async () => {
    try { await biblioteca.pedirCambioEstilo(cual, cambio); setCambio(''); setAviso('Cambio pedido: el avance se ve arriba, en «En marcha».'); window.dispatchEvent(new Event('sala:trabajo')); onCambio(); } catch (e) { setAviso(e.message); }
  };
  return (
    <div className="creador-form">
      <section className="card bloque-marca">
        <h3>En marcha</h3>
        {!abiertos.length && <p className="sub">No hay pedidos de estilos en curso.</p>}
        {abiertos.map((p) => <AvancePedido key={p.id} p={p} seguir={seguir} detener={detener} />)}
        {error && <p className="aviso" role="alert">{error}</p>}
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
        <button className="btn chico creador-lanzar" disabled={!cual || !cambio.trim()} onClick={pedir}><Send size={14} /> Pedir el cambio</button>
        {aviso && <p className="sub" role="status">{aviso}</p>}
      </section>
    </div>
  );
}
