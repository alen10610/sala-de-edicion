import React, { useState } from 'react';
import { PlayCircle, X } from 'lucide-react';
import './tutorial.css';

// Tutorial en video (Sala pública). Está en la web para que la descarga siga siendo liviana.
const WEB = 'https://digitalia.education/sala-de-edicion/video/';
const VISTO = 'sala-tutorial-visto';
const marcarVisto = () => { try { localStorage.setItem(VISTO, '1'); } catch { /* sin almacenamiento */ } };
const yaVisto = () => { try { return !!localStorage.getItem(VISTO); } catch { return true; } };

export default function Tutorial() {
  const [falla, setFalla] = useState(false);
  return (
    <div className="tutorial entrada">
      <video controls playsInline preload="none" poster={`${WEB}tutorial.jpg`} src={`${WEB}tutorial.mp4`} onPlay={marcarVisto} onLoadedData={() => setFalla(false)} onError={() => setFalla(true)} />
      {falla && <p role="alert">No se pudo cargar el video. Revisá tu internet y volvé a entrar a esta sección.</p>}
    </div>
  );
}

// Invitación en Editar: se muestra hasta que la persona mira el tutorial o la cierra.
export function InvitacionTutorial({ onVer }) {
  const [visible, setVisible] = useState(() => !yaVisto());
  if (!visible) return null;
  const cerrar = () => { marcarVisto(); setVisible(false); };
  return (
    <div className="card tutorial-invitacion entrada">
      <PlayCircle size={26} strokeWidth={1.6} aria-hidden />
      <div><strong>¿Primera vez en la Sala?</strong><p>Mirá el tutorial de tres minutos y medio y hacé tu primer video.</p></div>
      <button className="btn btn-pri" onClick={() => { cerrar(); onVer(); }}>Ver el tutorial</button>
      <button className="tutorial-cerrar" onClick={cerrar} aria-label="Cerrar"><X size={18} /></button>
    </div>
  );
}
