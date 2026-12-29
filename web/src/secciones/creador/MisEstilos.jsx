// Seguimiento: pedidos de estilos, muestras de los propios y pedido de cambios.
import React, { useState } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import { biblioteca, urlMiniaturaEstilo, urlMuestraEstilo } from '../../api.js';
import { AvancePedido, useTrabajo } from '../cola/Trabajo.jsx';

export default function MisEstilos({ estilos, onCambio, onEstilo, onCrear }) {
  const [cual, setCual] = useState('');
  const [cambio, setCambio] = useState('');
  const [aviso, setAviso] = useState('');
  const [copia, setCopia] = useState('');
  const [enviando, setEnviando] = useState(false);
  const propios = estilos.filter((e) => e.familia === 'propios');
  const originales = estilos.filter((e) => e.original);
  const otros = estilos.filter((e) => e.familia !== 'propios' && !e.original);
  const original = originales.find((e) => e.id === cual);
  const elegir = (id) => { setCual(id); setAviso(''); const o = originales.find((e) => e.id === id); setCopia(o ? `${o.nombre} (copia)` : ''); };
  const { trabajo, error, seguir, detener } = useTrabajo();
  const abiertos = trabajo.pedidos.filter((p) => p.tipo === 'estilo');
  const pedir = async () => {
    setEnviando(true);
    try {
      // Un original no se toca: primero se duplica y el cambio va sobre la copia.
      let id = cual;
      if (original) { id = (await biblioteca.duplicarEstilo(cual, copia)).id; setCual(id); onCambio(); }
      await biblioteca.pedirCambioEstilo(id, cambio); setCambio(''); setAviso('Cambio pedido: el avance se ve arriba, en «En marcha».'); window.dispatchEvent(new Event('sala:trabajo')); onCambio();
    } catch (e) { setAviso(e.message); }
    setEnviando(false);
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
        <p className="sub">{originales.length ? 'Los que vienen con la Sala no se modifican: si elegís uno, se hace una copia tuya y el cambio va ahí.' : 'Elegí el estilo y contá qué cambiarías.'}</p>
        <label>Estilo<select value={cual} onChange={(e) => elegir(e.target.value)}><option value="">Elegí un estilo</option>
          {[['Tuyos', propios], ['De la Sala (se duplica)', originales], ['Otros', otros]].filter(([, l]) => l.length).map(([t, l]) => <optgroup key={t} label={t}>{l.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</optgroup>)}
        </select></label>
        {original && <label>Nombre de tu copia<input type="text" value={copia} onChange={(e) => setCopia(e.target.value)} maxLength={60} /></label>}
        <label>Qué cambiarías<textarea rows={3} value={cambio} onChange={(e) => setCambio(e.target.value)} placeholder="En qué segundo, qué pasa y cómo lo querés. Ej.: en el segundo 8 la foto entra de golpe; quiero que suba despacio" /></label>
        <button className="btn chico creador-lanzar" disabled={enviando || !cual || !cambio.trim() || (original && !copia.trim())} onClick={pedir}><Send size={14} /> {original ? 'Duplicar y pedir el cambio' : 'Pedir el cambio'}</button>
        {aviso && <p className="sub" role="status">{aviso}</p>}
      </section>
    </div>
  );
}
