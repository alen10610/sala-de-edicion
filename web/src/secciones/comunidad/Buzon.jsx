// Comunidad en la Sala principal: los comentarios que llegan desde la Sala pública.
import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { comunidad } from '../../api.js';
import { TIPOS } from './tipos.js';
import './comunidad.css';

const ESTADOS = [
  { id: 'nuevo', texto: 'Nuevos', accion: 'Volver a nuevos' },
  { id: 'anotado', texto: 'Anotados', accion: 'Anotar' },
  { id: 'hecho', texto: 'Hechos', accion: 'Ya está hecho' },
  { id: 'descartado', texto: 'Descartados', accion: 'Descartar' },
];
const fecha = (iso) => new Date(iso).toLocaleString('es-AR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false });

export default function Buzon({ onCambio }) {
  const [lista, setLista] = useState(null);
  const [estado, setEstado] = useState('nuevo');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  const hacer = async (fn) => {
    setOcupado(true); setError('');
    try { setLista((await fn()).comentarios); onCambio?.(); } catch (e) { setError(e.message); }
    setOcupado(false);
  };
  useEffect(() => { hacer(comunidad.buzon); }, []);
  const visibles = (lista || []).filter((c) => c.estado === estado);

  return (
    <div className="comunidad">
      <div className="buzon-filtros" role="group" aria-label="Filtrar comentarios">
        {ESTADOS.map((e) => (
          <button key={e.id} className="btn-ghost chico" aria-pressed={estado === e.id} onClick={() => setEstado(e.id)}>
            {e.texto} · {(lista || []).filter((c) => c.estado === e.id).length}
          </button>
        ))}
        <button className="btn-ghost chico buzon-actualizar" disabled={ocupado} onClick={() => hacer(comunidad.buzon)}><RefreshCw size={14} /> Actualizar</button>
      </div>
      {error && <p className="comunidad-error" role="alert">{error}</p>}
      {!lista && !error && <p className="cargando">Buscando comentarios…</p>}
      {lista && !visibles.length && <p className="card">{lista.length ? 'No hay comentarios en esta lista.' : 'Todavía no llegó ningún comentario.'}</p>}
      {visibles.map((c) => (
        <article key={c.id} className="card buzon-comentario">
          <small><span className="chip">{TIPOS.find((t) => t.id === c.tipo)?.corto}</span> {fecha(c.creado_en)}{c.version && ` · versión ${c.version}`}</small>
          <p>{c.mensaje}</p>
          <small>{[c.nombre || 'Sin nombre', c.contacto].filter(Boolean).join(' · ')}</small>
          <div className="buzon-filtros">
            {ESTADOS.filter((e) => e.id !== c.estado).map((e) => (
              <button key={e.id} className="btn-ghost chico" disabled={ocupado} onClick={() => hacer(() => comunidad.marcar(c.id, e.id))}>{e.accion}</button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
