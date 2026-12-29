// Comunidad: ideas, comentarios y fallas que le llegan a quien creó la Sala (versión pública).
import React, { useEffect, useRef, useState } from 'react';
import { Check, Send } from 'lucide-react';
import { comunidad } from '../../api.js';
import { TIPOS } from './tipos.js';
import './comunidad.css';

const BORRADOR = 'sala-comunidad-borrador';
const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
const nuevoId = () => crypto.randomUUID();
const leerBorrador = () => { try { return JSON.parse(localStorage.getItem(BORRADOR)) || {}; } catch { return {}; } };

export default function Comunidad() {
  const [borrador] = useState(leerBorrador);
  const [tipo, setTipo] = useState(borrador.tipo || 'idea');
  const [mensaje, setMensaje] = useState(borrador.mensaje || '');
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [datos, setDatos] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState('');
  const id = useRef(borrador.id || nuevoId());

  useEffect(() => { comunidad.estado().then((d) => { setDatos(d); setNombre(d.nombre); setContacto(d.contacto); }).catch((e) => setError(e.message)); }, []);
  // Lo escrito no se pierde al cambiar de sección
  useEffect(() => { try { localStorage.setItem(BORRADOR, JSON.stringify({ id: id.current, tipo, mensaje })); } catch { /* sin espacio */ } }, [tipo, mensaje]);

  const enviar = async (e) => {
    e.preventDefault();
    setError(''); setListo(false); setEnviando(true);
    try {
      setDatos(await comunidad.enviar({ id: id.current, tipo, mensaje, nombre, contacto }));
      id.current = nuevoId(); setMensaje(''); setListo(true);
    } catch (err) { setError(err.message); }
    setEnviando(false);
  };
  const elegido = TIPOS.find((t) => t.id === tipo) || TIPOS[0];

  return (
    <div className="comunidad">
      <p className="comunidad-equipo">¿Querés usar la Sala con tu equipo? Escribinos por acá y dejá tu contacto: vemos una solución para tu caso.</p>
      <form className="card" onSubmit={enviar}>
        <fieldset className="comunidad-tipos" disabled={enviando}>
          <legend>¿Qué nos querés contar?</legend>
          {TIPOS.map(({ id: t, texto, icono: Icono }) => (
            <button key={t} type="button" aria-pressed={tipo === t} onClick={() => { setTipo(t); setListo(false); }}><Icono size={18} strokeWidth={1.75} /> {texto}</button>
          ))}
        </fieldset>
        <label>Tu comentario
          <textarea value={mensaje} onChange={(e) => { setMensaje(e.target.value); setListo(false); }} placeholder={elegido.guia} maxLength={datos?.maximo || 3000} rows={6} disabled={enviando} />
        </label>
        <div className="comunidad-datos">
          <label><span>Tu nombre <small>(opcional)</small></span><input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} autoComplete="name" disabled={enviando} /></label>
          <label><span>Instagram o correo <small>(opcional, por si te queremos responder)</small></span><input type="text" value={contacto} onChange={(e) => setContacto(e.target.value)} maxLength={160} disabled={enviando} /></label>
        </div>
        {error && <p className="comunidad-error" role="alert">{error}</p>}
        {listo && <p className="comunidad-ok" role="status"><Check size={16} /> ¡Gracias! Tu comentario ya llegó.</p>}
        <div className="comunidad-pie">
          <button className="btn" disabled={enviando || mensaje.trim().length < 3}><Send size={16} /> {enviando ? 'Enviando…' : 'Enviar comentario'}</button>
          <p>Se envía lo que escribís acá, la versión de tu Sala y un número al azar para evitar abusos. Tus marcas, guiones y videos no se mandan.</p>
        </div>
      </form>
      {datos?.enviados.length > 0 && (
        <section className="card">
          <h2>Lo que ya mandaste</h2>
          <ul className="comunidad-enviados">
            {datos.enviados.map((c) => (
              <li key={c.id}><small>{TIPOS.find((t) => t.id === c.tipo)?.corto} · {fecha(c.fecha)}</small><p>{c.mensaje}</p></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
