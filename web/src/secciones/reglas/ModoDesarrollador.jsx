// Modo desarrollador de Reglas: de fábrica está apagado y las reglas quedan bloqueadas.
// Al activarlo avisa qué implica y guarda una copia de las reglas (se recupera en Versiones). Se apaga al cerrar la Sala.
import React, { useEffect, useRef, useState } from 'react';
import { Lock, LockOpen, TriangleAlert } from 'lucide-react';
import { biblioteca } from '../../api.js';
import '../conexiones/conexiones.css';

const CLAVE = 'sala-edicion:desarrollador';

export function useDesarrollador() {
  const [activo, setActivo] = useState(sessionStorage.getItem(CLAVE) === '1');
  const cambiar = (v) => { if (v) sessionStorage.setItem(CLAVE, '1'); else sessionStorage.removeItem(CLAVE); setActivo(v); };
  return [activo, cambiar];
}

export default function ModoDesarrollador({ activo, onCambio }) {
  const [avisando, setAvisando] = useState(false);
  return (
    <section className={`card modo-desarrollador ${activo ? 'activo' : ''}`}>
      {activo ? <LockOpen size={18} /> : <Lock size={18} />}
      <div>
        <strong>Modo desarrollador: {activo ? 'activado' : 'apagado'}</strong>
        <p className="sub">{activo ? 'Podés activar, apagar, cambiar y borrar reglas. Lo que cambies vale para las próximas ediciones.' : 'Las reglas están bloqueadas para que las ediciones salgan parejas. Activalo si querés cambiarlas.'}</p>
      </div>
      <button className={activo ? 'btn-ghost chico' : 'btn chico'} onClick={() => (activo ? onCambio(false) : setAvisando(true))}>{activo ? 'Apagar' : 'Activar'}</button>
      {avisando && <Advertencia onCerrar={() => setAvisando(false)} onActivar={() => { setAvisando(false); onCambio(true); }} />}
    </section>
  );
}

function Advertencia({ onCerrar, onActivar }) {
  const dialogo = useRef(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { dialogo.current?.showModal(); }, []);
  const activar = async () => {
    setGuardando(true); setError('');
    try { await biblioteca.guardarPuntoReglas(); onActivar(); } catch (e) { setError(e.message); setGuardando(false); }
  };
  return (
    <dialog ref={dialogo} className="actualizacion" onClose={onCerrar} aria-labelledby="titulo-desarrollador">
      <h2 id="titulo-desarrollador" className="titulo-advertencia"><TriangleAlert size={20} /> Atención: estás entrando en modo desarrollador</h2>
      <p>Vas a poder modificar las reglas que siguen todos los estilos: cómo se escriben los textos, los sonidos, los zooms, el color. Un cambio acá se nota en todos los videos que edites después.</p>
      <p>Si algo no sale como esperabas, podés volver atrás desde <strong>Versiones → Reglas</strong>. Ahora guardamos una copia de cómo están.</p>
      {error && <p className="conexion-error" role="alert">{error}</p>}
      <div className="conexion-acciones">
        <button className="btn" disabled={guardando} onClick={activar}>Entendido, activar</button>
        <button className="btn-ghost" onClick={() => dialogo.current.close()}>Cancelar</button>
      </div>
    </dialog>
  );
}
