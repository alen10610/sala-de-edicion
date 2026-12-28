// Avisos del riel: «Conectar Claude» (si falta) y «Hay una actualización».
import React, { useEffect, useRef, useState } from 'react';
import { Download, Plug } from 'lucide-react';
import { versiones } from '../../api.js';
import { useClaude } from './useClaude.js';
import { ListaNovedades } from '../versiones/Novedades.jsx';
import { esperarReinicio } from './reinicio.js';
import './conexiones.css';

export default function Avisos({ nueva, onConexiones }) {
  const { claude } = useClaude();
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      {claude?.publica && !claude.conectado && <button className="aviso-riel" onClick={onConexiones}><Plug size={16} /> Conectar Claude</button>}
      {nueva && <button className="aviso-riel" onClick={() => setAbierto(true)}><Download size={16} /> Hay una nueva actualización disponible</button>}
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
  return (
    <dialog ref={dialogo} className="actualizacion" onCancel={(e) => { if (instalando) e.preventDefault(); }} onClose={onCerrar} aria-labelledby="titulo-actualizacion">
      <h2 id="titulo-actualizacion">Hay una nueva actualización disponible</h2>
      <ListaNovedades nueva={nueva} />
      {aviso && <p className="conexion-nota" role="status">{aviso}</p>}
      {instalando && <p role="status">Descargando e instalando. Puede tardar unos minutos; la Sala se reinicia sola.</p>}
      <div className="conexion-acciones">
        <button className="btn" disabled={instalando} onClick={instalar}><Download size={16} /> {instalando ? 'Instalando…' : 'Descargar e instalar'}</button>
        <button className="btn-ghost" disabled={instalando} onClick={() => dialogo.current.close()}>Ahora no</button>
      </div>
    </dialog>
  );
}
