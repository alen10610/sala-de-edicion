import React, { useEffect, useMemo, useState } from 'react';
import { Check, Sparkles, X, Plus } from 'lucide-react';
import { motion as apiMotion } from '../../api.js';
import { ESTADOS, VistaMotion } from '../motion/Motion.jsx';
import './paso-motion.css';

// Motion (opcional): a cada frase del guion se le puede asignar un recurso del catálogo de Motion.
// Las frases sin recurso las decide el editor (o van sin motion, según "En el resto").
export const frasesDe = (texto = '') => texto
  .split(/\n+|(?<=[.!?…])\s+/)
  .map((f) => f.trim())
  .filter(Boolean);

const ELEGIBLES = new Set(['aprobado', 'en-prueba']);

function Elegir({ recursos, actual, onElegir, onCerrar }) {
  const [encima, setEncima] = useState(null);
  return (
    <div className="motion-elegir pozo">
      <div className="motion-elegir-lista">
        {recursos.map((r) => {
          const [texto, tono] = ESTADOS[r.estado];
          return (
            <button key={r.id} className={`motion-opcion ${r.id === actual ? 'elegida' : ''}`}
              onMouseEnter={() => setEncima(r.id)} onMouseLeave={() => setEncima(null)} onClick={() => onElegir(r.id)}>
              <span className="motion-opcion-vista"><VistaMotion recurso={r} reproducir={encima === r.id} /></span>
              <span className="motion-opcion-texto">
                <strong>{r.nombre}</strong>
                <span className="fila-sub">{r.cuandoUsar}</span>
                <span className={`chip ${tono}`}><span className="punto" />{texto}</span>
              </span>
              {r.id === actual && <Check size={16} className="fila-check" />}
            </button>
          );
        })}
      </div>
      <div className="motion-elegir-pie">
        {actual && <button className="btn-ghost chico" onClick={() => onElegir(null)}><X size={14} /> Sin recurso en esta frase</button>}
        <button className="btn-ghost chico" onClick={onCerrar}>Cerrar</button>
      </div>
    </div>
  );
}

export default function PasoMotion({ textoGuion, asignados, onAsignados, resto, onResto }) {
  const [recursos, setRecursos] = useState([]);
  const [abierta, setAbierta] = useState(null);
  useEffect(() => { apiMotion.listar().then((l) => setRecursos(l.filter((r) => ELEGIBLES.has(r.estado) && r.categoria !== 'Terminación'))).catch(() => {}); }, []);
  const frases = useMemo(() => frasesDe(textoGuion), [textoGuion]);
  useEffect(() => { setAbierta(null); }, [textoGuion]);

  const nombre = (id) => recursos.find((r) => r.id === id)?.nombre || id;
  const asignar = (i, recurso) => {
    const otros = asignados.filter((a) => a.frase !== i);
    onAsignados(recurso ? [...otros, { frase: i, texto: frases[i], recurso }].sort((a, b) => a.frase - b.frase) : otros);
    setAbierta(null);
  };

  return (
    <section className={`card paso-motion entrada ${asignados.length ? 'hecho' : ''}`}>
      <header className="paso-cabecera">
        <span className="paso-numero">{asignados.length ? <Check size={15} strokeWidth={2.5} /> : <Sparkles size={14} />}</span>
        <h2>Motion <span className="opcional">opcional</span></h2>
        {textoGuion && (
          <div className="segmentos">
            <button className={resto === 'proponer' ? 'activo' : ''} onClick={() => onResto('proponer')} title="En las frases sin recurso, el editor elige si va algo">El resto lo elige el editor</button>
            <button className={resto === 'nada' ? 'activo' : ''} onClick={() => onResto('nada')} title="Solo lo que asignaste">Solo lo que asigné</button>
          </div>
        )}
      </header>
      {!textoGuion && <p className="fila-sub">Elegí un guion para asignar recursos de motion a sus frases.</p>}
      {textoGuion && !recursos.length && <p className="fila-sub">Todavía no hay recursos aprobados o en prueba en Motion.</p>}
      {textoGuion && recursos.length > 0 && (
        <ol className="frases-motion">
          {frases.map((f, i) => {
            const a = asignados.find((x) => x.frase === i);
            return (
              <li key={i} className={`frase-motion ${a ? 'con-recurso' : ''}`}>
                <span className="frase-numero">{i + 1}</span>
                <span className="frase-texto">{f}</span>
                <button className={`frase-boton ${a ? 'chip azul' : 'btn-ghost chico'}`} onClick={() => setAbierta(abierta === i ? null : i)}>
                  {a ? <><span className="punto" />{nombre(a.recurso)}</> : <><Plus size={14} /> Motion</>}
                </button>
                {abierta === i && <Elegir recursos={recursos} actual={a?.recurso} onElegir={(id) => asignar(i, id)} onCerrar={() => setAbierta(null)} />}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
