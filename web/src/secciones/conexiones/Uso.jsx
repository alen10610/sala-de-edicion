// Uso de Claude: límites del plan y lo que gastó la Sala. Resumen en el riel y detalle en Conexiones.
import React, { useEffect, useState } from 'react';
import { Gauge, RefreshCw } from 'lucide-react';
import { api } from '../../api.js';

function useUso() {
  const [uso, setUso] = useState(null);
  const [error, setError] = useState('');
  const [leyendo, setLeyendo] = useState(false);
  useEffect(() => {
    const leer = () => { if (!document.hidden) api.uso().then((u) => u?.cinco && u?.semana && setUso(u)).catch(() => {}); };
    leer();
    const t = setInterval(leer, 30_000);
    const pronto = setTimeout(leer, 14_000); // la primera lectura del día tarda unos segundos
    window.addEventListener('sala:uso', leer);
    return () => { clearInterval(t); clearTimeout(pronto); window.removeEventListener('sala:uso', leer); };
  }, []);
  const actualizar = async () => {
    setLeyendo(true); setError('');
    try { const u = await api.uso(true); if (!u?.cinco) throw new Error('No pude leer el uso de Claude. Probá de nuevo en un rato.'); setUso(u); window.dispatchEvent(new Event('sala:uso')); } catch (e) { setError(e.message); }
    setLeyendo(false);
  };
  return { uso, error, leyendo, actualizar };
}

const nivel = (pct) => (pct >= 90 ? 'lleno' : pct >= 70 ? 'alto' : '');
const cuando = (ms) => {
  const f = new Date(ms);
  const hora = f.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false });
  return f.toDateString() === new Date().toDateString() ? `hoy a las ${hora}` : `el ${f.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'short' })} a las ${hora}`;
};
const dolares = (n) => `US$ ${n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tokens = (n) => (n >= 1e6 ? `${(n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} millones de tokens` : n >= 1000 ? `${Math.round(n / 1000)} mil tokens` : `${n} tokens`);

function Barra({ nombre, pct }) {
  return (
    <div className="uso-riel" role="progressbar" aria-label={nombre} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div className={nivel(pct)} style={{ width: `${Math.min(100, Math.max(1, pct))}%` }} />
    </div>
  );
}

/** Resumen en la barra izquierda. */
export function UsoRiel({ onAbrir }) {
  const { uso } = useUso();
  if (!uso || (uso.cinco.pct === null && uso.semana.pct === null)) return null;
  return (
    <button className="uso-resumen" onClick={onAbrir} title="Uso de tu plan de Claude. Tocá para ver el detalle y lo que gastó la Sala.">
      <span className="uso-nombre"><Gauge size={14} /> Uso de Claude</span>
      {[['5 horas', uso.cinco], ['Semana', uso.semana]].filter(([, v]) => v.pct !== null).map(([nombre, v]) => (
        <span className="uso-linea" key={nombre}><span>{nombre}</span><Barra nombre={`Uso de ${nombre.toLowerCase()}`} pct={v.pct} /><b>{v.pct} %</b></span>
      ))}
    </button>
  );
}

function Ventana({ nombre, v }) {
  const s = v.sala;
  return (
    <div className="uso-ventana pozo">
      <h3>{nombre}</h3>
      {v.pct !== null ? (
        <>
          <p className="uso-grande">{v.pct} % <span>usado de tu plan</span></p>
          <Barra nombre={`Uso de tu plan, ${nombre.toLowerCase()}`} pct={v.pct} />
          <p className="conexion-nota">{v.reinicia ? `Se renueva ${cuando(v.reinicia)}` : 'Ya se renovó'}</p>
        </>
      ) : <p className="conexion-nota">Todavía no hay datos de tu plan.</p>}
      <div className="uso-sala">
        <strong>De eso, la Sala</strong>
        {s.trabajos ? (
          <>
            <p>{dolares(s.usd)} · {tokens(s.tokens)}</p>
            {v.pct !== null && <p>{s.puntos >= 1 ? `Hasta ${Math.round(s.puntos)} % de tu plan` : 'Menos de 1 % de tu plan'}, en {s.trabajos === 1 ? '1 trabajo' : `${s.trabajos} trabajos`}</p>}
            {s.sinPrecio > 0 && <p className="conexion-nota">{s.sinPrecio === 1 ? 'Un trabajo se cortó: sus dólares no están sumados.' : `${s.sinPrecio} trabajos se cortaron: sus dólares no están sumados.`}</p>}
          </>
        ) : <p>Sin gastos en este período</p>}
      </div>
    </div>
  );
}

/** Detalle, en Conexiones. */
export default function Uso() {
  const { uso, error, leyendo, actualizar } = useUso();
  if (!uso) return null;
  return (
    <section className="card">
      <div className="conexion-titulo">
        <h2>Uso de Claude</h2>
        <button className="btn-ghost chico" disabled={leyendo} onClick={actualizar}><RefreshCw size={14} /> {leyendo ? 'Actualizando…' : 'Actualizar'}</button>
      </div>
      <div className="uso-ventanas">
        <Ventana nombre="Últimas 5 horas" v={uso.cinco} />
        <Ventana nombre="Esta semana" v={uso.semana} />
      </div>
      {uso.ultimos.length > 0 && (
        <div>
          <h3 className="uso-subtitulo">Últimos trabajos de la Sala</h3>
          <ul className="uso-trabajos">
            {uso.ultimos.map((g) => <li key={g.fecha}><span>{g.nombre}</span><span>{g.usd === null ? 'Se cortó' : dolares(g.usd)} · {tokens(g.tokens)}</span></li>)}
          </ul>
        </div>
      )}
      {error && <p className="conexion-error" role="alert">{error}</p>}
      <p className="conexion-nota">El porcentaje es de toda tu cuenta: incluye lo que uses de Claude fuera de la Sala. Los trabajos se suman cuando terminan y se cuentan solo los de esta PC. Los dólares son una referencia de lo que costaría pagando por uso: con un plan de Claude no se cobran aparte.</p>
    </section>
  );
}
