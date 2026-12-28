// Lo que Claude está haciendo de fondo, para mostrarlo en cualquier pantalla.
import React, { useEffect, useState } from 'react';
import { Clock, Loader2, MessageCircleQuestion, Play, Square, TriangleAlert } from 'lucide-react';
import { api } from '../../api.js';
import './cola.css';

// Estado del trabajo (se actualiza solo) + acciones. Todas las pantallas se enteran cuando una cambia algo.
export function useTrabajo() {
  const [trabajo, setTrabajo] = useState({ disponible: true, solo: true, frenada: '', trabajando: null, pedidos: [] });
  const [error, setError] = useState('');
  useEffect(() => {
    const leer = () => api.estadoProcesar().then(setTrabajo).catch(() => {});
    leer();
    const t = setInterval(leer, 3000);
    window.addEventListener('sala:trabajo', leer);
    return () => { clearInterval(t); window.removeEventListener('sala:trabajo', leer); };
  }, []);
  const hacer = async (accion) => {
    setError('');
    try { await accion(); window.dispatchEvent(new Event('sala:trabajo')); } catch (e) { setError(e.message); }
  };
  return { trabajo, error, seguir: (id) => hacer(() => api.procesarCola(id)), detener: () => hacer(() => api.detenerCola()), ajustar: (a) => hacer(() => api.ajustarCola(a)) };
}

const hace = (iso) => {
  const min = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  return min < 1 ? 'recién empieza' : min < 60 ? `hace ${min} min` : `hace ${Math.floor(min / 60)} h ${min % 60} min`;
};

const redondear = (min) => (min < 60 ? Math.ceil(min / 5) * 5 : Math.round(min / 10) * 10);
const faltan = (min) => {
  if (min < 5) return 'faltan menos de 5 min';
  const m = redondear(min);
  return m < 60 ? `faltan unos ${m} min` : `faltan unas ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
};

// Barra de progreso (estimada). Sin dato todavía, la barra se mueve sin porcentaje.
export function BarraAvance({ p, compacta }) {
  const a = p.avance;
  const corriendo = p.estado === 'corriendo' && p.cola !== 'esperando-respuesta';
  if (!a && !corriendo) return null;
  const video = a?.de ? `Video ${a.video} de ${a.de} · ` : '';
  const resto = !corriendo ? 'en pausa' : a?.falta ? faltan(a.falta) : 'calculando cuánto falta';
  return (
    <div className="barra-avance">
      <div className={`barra-riel ${a ? '' : 'sin-dato'}`} role="progressbar" aria-label={`Avance de ${p.nombre}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={a?.pct}>
        <div style={a ? { width: `${Math.max(2, a.pct)}%` } : undefined} />
      </div>
      <div className="barra-datos" title="Es una estimación: puede variar según el video.">
        <span>{a ? `${video}${a.pct} %` : 'Empezando'}</span>
        {!compacta && <span>{resto}</span>}
      </div>
      {compacta && <div className="barra-datos"><span>{resto}</span></div>}
    </div>
  );
}

export function AvancePedido({ p, seguir, detener, sinNombre }) {
  const preguntas = p.cola === 'esperando-respuesta';
  const corriendo = p.estado === 'corriendo' && !preguntas;
  const mal = p.cola === 'pendiente' && p.estado === 'fallo';
  const enFila = p.cola === 'pendiente' && p.estado === 'fila';
  const texto = preguntas ? 'Claude te dejó preguntas. Contestalas en «Cola del editor», abajo a la izquierda, y sigue solo.'
    : corriendo ? p.paso
      : enFila ? 'Espera su turno: empieza solo.'
        : p.cola === 'en proceso' ? 'Lo está haciendo Claude desde otra sesión.'
          : p.mensaje || 'Guardado, sin empezar.';
  const Icono = preguntas ? MessageCircleQuestion : corriendo || p.cola === 'en proceso' ? Loader2 : mal ? TriangleAlert : Clock;
  return (
    <div className={`avance-pedido pozo ${mal ? 'mal' : ''} ${corriendo ? 'corriendo' : ''}`}>
      <Icono size={17} className={Icono === Loader2 ? 'gira' : ''} />
      <div className="avance-texto">
        {!sinNombre && <strong>{p.nombre}</strong>}
        <span role={corriendo ? 'status' : undefined}>{texto}</span>
        <BarraAvance p={p} />
        {corriendo && p.inicio && <small>{hace(p.inicio)}</small>}
        {mal && p.detalle && <details><summary>Ver detalle</summary><pre>{p.detalle}</pre></details>}
      </div>
      {corriendo && <button className="btn-ghost chico" onClick={detener}><Square size={13} /> Detener</button>}
      {p.cola === 'pendiente' && !enFila && !corriendo && <button className="btn chico" onClick={() => seguir(p.id)}><Play size={13} /> {p.estado ? 'Seguir' : 'Empezar'}</button>}
    </div>
  );
}
