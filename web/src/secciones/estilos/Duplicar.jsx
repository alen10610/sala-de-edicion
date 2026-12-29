import React, { useState } from 'react';
import { Copy, Lock } from 'lucide-react';
import { biblioteca } from '../../api.js';

// Los estilos originales no se modifican: se duplican, y se cambia la copia.
export default function Duplicar({ estilo, onListo }) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState(`${estilo.nombre} (copia)`);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  if (!estilo.duplicable) return null;

  const duplicar = async (e) => {
    e.preventDefault();
    setOcupado(true); setAviso('');
    try { onListo(await biblioteca.duplicarEstilo(estilo.id, nombre)); } catch (err) { setAviso(err.message); setOcupado(false); }
  };
  return (
    <section className={`card duplicar-estilo ${estilo.original ? 'es-original' : ''}`}>
      {estilo.original && <Lock size={18} strokeWidth={1.75} aria-hidden />}
      <p>{estilo.original
        ? <><strong>Estilo original de la Sala.</strong> No se modifica, así siempre lo tenés como referencia. Para cambiarle algo, duplicalo y trabajá sobre tu copia.</>
        : 'Podés duplicarlo para probar cambios sin tocar este.'}</p>
      {!abierto && <button className={estilo.original ? 'btn chico' : 'btn-ghost chico'} onClick={() => setAbierto(true)}><Copy size={14} /> Duplicar estilo</button>}
      {abierto && (
        <form onSubmit={duplicar}>
          <label>Nombre de tu copia<input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} autoFocus /></label>
          <button className="btn chico" disabled={ocupado || !nombre.trim()}><Copy size={14} /> {ocupado ? 'Duplicando…' : 'Crear copia'}</button>
          <button type="button" className="btn-ghost chico" onClick={() => setAbierto(false)}>Cancelar</button>
        </form>
      )}
      {aviso && <p className="aviso" role="alert">{aviso}</p>}
    </section>
  );
}
