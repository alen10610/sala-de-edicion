// Avisos del riel: «Conectar Claude» (si falta) y «Hay una actualización».
import React, { useEffect, useRef, useState } from 'react';
import { Download, Plug } from 'lucide-react';
import { versiones } from '../../api.js';
import { useClaude } from './useClaude.js';
import { esperarReinicio } from './reinicio.js';
import './conexiones.css';

export default function Avisos({ onConexiones }) {
  const { claude } = useClaude();
  const [nueva, setNueva] = useState(null);
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const mirar = () => versiones.novedades().then((n) => setNueva(n.disponible ? n : null)).catch(() => {});
    mirar();
    const pronto = setTimeout(mirar, 15_000); // al abrir la Sala, la búsqueda tarda unos segundos
    const t = setInterval(mirar, 30 * 60_000);
    return () => { clearTimeout(pronto); clearInterval(t); };
  }, []);
  return (
    <>
      {claude?.publica && !claude.conectado && <button className="aviso-riel" onClick={onConexiones}><Plug size={16} /> Conectar Claude</button>}
      {nueva && <button className="aviso-riel" onClick={() => setAbierto(true)}><Download size={16} /> Hay una actualización</button>}
      {abierto && nueva && <Actualizacion nueva={nueva} onCerrar={() => setAbierto(false)} />}
    </>
  );
}

function Actualizacion({ nueva, onCerrar }) {
  const dialogo = useRef(null);
  const [instalando, setInstalando] = useState(false);
  const [aviso, setAviso] = useState('');
  useEffect(() => { dialogo.current?.showModal(); }, []);
  const instalar = async () => {
    setInstalando(true); setAviso('');
    try {
      const r = await versiones.actualizar();
      if (r.reiniciando) return esperarReinicio();
      setAviso(r.aviso || 'Listo.');
    } catch (e) { setAviso(e.message); }
    setInstalando(false);
  };
  const vacia = !nueva.estilos.length && !nueva.novedades.length;
  return (
    <dialog ref={dialogo} className="actualizacion" onCancel={(e) => { if (instalando) e.preventDefault(); }} onClose={onCerrar} aria-labelledby="titulo-actualizacion">
      <h2 id="titulo-actualizacion">Hay una actualización de la Sala</h2>
      {nueva.estilos.length > 0 && (
        <section>
          <h3>{nueva.estilos.length === 1 ? 'Estilo nuevo' : 'Estilos nuevos'}</h3>
          <ul>{nueva.estilos.map((e) => <li key={e.nombre}><strong>{e.nombre}</strong>{e.resumen && <p>{e.resumen}</p>}</li>)}</ul>
        </section>
      )}
      {nueva.novedades.length > 0 && <section><h3>Mejoras</h3><ul>{nueva.novedades.map((n) => <li key={n}>{n}</li>)}</ul></section>}
      {vacia && <p>Trae arreglos y mejoras internas.</p>}
      <p className="conexion-nota">Tus marcas, videos, guiones y los estilos que creaste o modificaste no cambian.</p>
      {aviso && <p className="conexion-nota" role="status">{aviso}</p>}
      {instalando && <p role="status">Descargando e instalando. Puede tardar unos minutos; la Sala se reinicia sola.</p>}
      <div className="conexion-acciones">
        <button className="btn" disabled={instalando} onClick={instalar}><Download size={16} /> {instalando ? 'Instalando…' : 'Descargar e instalar'}</button>
        <button className="btn-ghost" disabled={instalando} onClick={() => dialogo.current.close()}>Ahora no</button>
      </div>
    </dialog>
  );
}
