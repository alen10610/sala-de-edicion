import React, { useEffect, useState } from 'react';
import { crudo, urlCrudo } from '../../api.js';

const tamano = (b) => (b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${Math.round(b / 1e6)} MB` : b ? `${Math.round(b / 1e3)} KB` : '');
const ICONO = { video: '🎞', audio: '🎙', imagen: '🖼', documento: '📄' };

// modo "archivos": elegir uno o varios archivos. modo "carpeta": elegir una carpeta.
export default function ExploradorArchivos({ modo = 'archivos', multiple = true, tipos = ['video'], seleccion = [], onChange, inicio }) {
  const [vista, setVista] = useState(null);
  const [error, setError] = useState('');
  const [previa, setPrevia] = useState(null);

  const ir = (ruta) => {
    setError('');
    crudo.explorar(ruta).then(setVista).catch((e) => setError(e.message));
  };
  // Si la carpeta de inicio no existe, se arranca desde las carpetas permitidas.
  useEffect(() => { crudo.explorar(inicio).then(setVista).catch(() => ir()); }, []);

  const alternar = (ruta) => {
    if (!multiple) return onChange(seleccion.includes(ruta) ? [] : [ruta]);
    onChange(seleccion.includes(ruta) ? seleccion.filter((r) => r !== ruta) : [...seleccion, ruta]);
  };

  if (!vista) return <div className="explorador cargando-chico">{error || 'Abriendo carpetas…'}</div>;
  const archivos = modo === 'archivos' ? vista.archivos.filter((a) => tipos.includes(a.tipo)) : [];

  return (
    <div className="explorador">
      <div className="explorador-ruta">
        <button disabled={!vista.ruta} onClick={() => ir(vista.padre || undefined)} title="Subir una carpeta">↑</button>
        <span>{vista.ruta || 'Carpetas permitidas'}</span>
        {modo === 'carpeta' && vista.ruta && (
          <button className={`usar ${seleccion[0] === vista.ruta ? 'activo' : ''}`} onClick={() => onChange([vista.ruta])}>
            {seleccion[0] === vista.ruta ? '✓ Carpeta elegida' : 'Usar esta carpeta'}
          </button>
        )}
      </div>
      {error && <div className="mensaje-corto">{error}</div>}
      <ul className="explorador-lista">
        {vista.carpetas.map((c) => (
          <li key={c.ruta}>
            <button className="carpeta" onClick={() => ir(c.ruta)}>📁 {c.nombre}</button>
          </li>
        ))}
        {archivos.map((a) => (
          <li key={a.ruta} className={seleccion.includes(a.ruta) ? 'elegido' : ''}>
            <label className="archivo">
              <input type={multiple ? 'checkbox' : 'radio'} checked={seleccion.includes(a.ruta)} onChange={() => alternar(a.ruta)} />
              <span>{ICONO[a.tipo]} {a.nombre}</span>
              <span className="peso">{tamano(a.tamano)}</span>
            </label>
            {a.tipo === 'video' && <button className="ver" onClick={() => setPrevia(previa === a.ruta ? null : a.ruta)}>{previa === a.ruta ? 'Cerrar' : 'Ver'}</button>}
          </li>
        ))}
        {!vista.carpetas.length && !archivos.length && <li className="vacio-chico">Carpeta vacía (o sin archivos de este tipo).</li>}
      </ul>
      {previa && <video className="explorador-previa" src={urlCrudo(previa)} controls autoPlay muted />}
    </div>
  );
}
