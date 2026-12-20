// Revisar → «Comparar versiones»: dos versiones lado a lado, reproduciéndose juntas.
// Se escucha una sola (la que elijas) y con «Quedarme con esta» se vuelve al visor en esa versión.
import React, { useEffect, useRef, useState } from 'react';
import { urlVideo, formatoTiempo } from '../../api.js';
import './variantes.css';

export default function Comparar({ proyecto, pieza, inicial, onElegir, onCerrar }) {
  const versiones = pieza.versiones;
  const otra = versiones.filter((n) => n !== inicial).at(-1) ?? inicial;
  const [a, setA] = useState(Math.min(inicial, otra));
  const [b, setB] = useState(Math.max(inicial, otra));
  const [audio, setAudio] = useState('a');
  const [tocando, setTocando] = useState(false);
  const [tiempo, setTiempo] = useState(0);
  const [duracion, setDuracion] = useState(0);
  const va = useRef(null);
  const vb = useRef(null);
  const ambos = () => [va.current, vb.current].filter(Boolean);

  const reproducir = () => {
    if (tocando) { ambos().forEach((v) => v.pause()); setTocando(false); return; }
    if (vb.current && va.current) vb.current.currentTime = va.current.currentTime;
    ambos().forEach((v) => v.play().catch(() => {}));
    setTocando(true);
  };
  const ir = (t) => ambos().forEach((v) => { v.currentTime = Math.min(t, v.duration || t); });

  // Si una se adelanta (duraciones distintas o carga lenta), se vuelve a alinear con la A.
  useEffect(() => {
    if (!tocando) return undefined;
    const t = setInterval(() => {
      if (va.current && vb.current && !vb.current.ended && Math.abs(va.current.currentTime - vb.current.currentTime) > 0.15) {
        vb.current.currentTime = va.current.currentTime;
      }
    }, 500);
    return () => clearInterval(t);
  }, [tocando]);

  useEffect(() => {
    const tecla = (e) => {
      if (['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === ' ') { e.preventDefault(); reproducir(); }
      else if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const lado = (clave, n, setN, ref) => (
    <div className="comparar-lado">
      <div className="comparar-cabeza">
        <select value={n} onChange={(e) => { setN(Number(e.target.value)); setTocando(false); }}>
          {versiones.map((v) => <option key={v} value={v}>v{v}</option>)}
        </select>
        <button className={`comparar-audio ${audio === clave ? 'activo' : ''}`} onClick={() => setAudio(clave)} title="Escuchar esta">
          {audio === clave ? '🔊 Se escucha' : '🔈 Escuchar'}
        </button>
      </div>
      <video
        ref={ref}
        key={`${clave}-${n}`}
        src={urlVideo(proyecto.id, pieza.id, n)}
        muted={audio !== clave}
        onTimeUpdate={clave === 'a' ? (e) => setTiempo(e.target.currentTime) : undefined}
        onLoadedMetadata={(e) => setDuracion((d) => Math.max(d, e.target.duration))}
        onEnded={() => clave === 'a' && setTocando(false)}
        onClick={reproducir}
      />
      <button className="boton-guardar" onClick={() => onElegir(n)}>Quedarme con v{n}</button>
    </div>
  );

  return (
    <main className="comparar">
      <div className="comparar-barra">
        <button className="volver" onClick={onCerrar}>← Volver al visor</button>
        <strong>{pieza.nombre}</strong>
        <span className="sub">Espacio reproduce las dos · Esc vuelve</span>
      </div>
      <div className="comparar-videos">
        {lado('a', a, setA, va)}
        {lado('b', b, setB, vb)}
      </div>
      <div className="comparar-controles">
        <button className="boton-guardar" onClick={reproducir}>{tocando ? '❚❚ Pausa' : '▶ Reproducir las dos'}</button>
        <input type="range" min={0} max={duracion || 0} step={0.05} value={tiempo} onChange={(e) => { const t = Number(e.target.value); setTiempo(t); ir(t); }} />
        <span className="sub">{formatoTiempo(tiempo)} / {formatoTiempo(duracion)}</span>
      </div>
    </main>
  );
}
