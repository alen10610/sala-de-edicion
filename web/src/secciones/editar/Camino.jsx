// Primer paso de Editar: escribir un guion (voz, avatar o motion graphics) o subir un video ya filmado.
import React, { useState } from 'react';
import { Check, FileText, FolderOpen, Video, X } from 'lucide-react';
import { api } from '../../api.js';
import { Paso } from './Editar.jsx';

export const PRESENTA = [
  ['', 'Que elija el editor', 'Claude decide según el estilo y el guion.'],
  ['avatar', 'Avatar', 'Un avatar dice el guion a cámara, con voz generada.'],
  ['motion', 'Motion graphics', 'Una voz en off cuenta el guion sobre gráficos animados, sin nadie en cámara.'],
];

const YA_FILMADO = ['video', 'Mi video grabado', 'Ya grabaste el video: cargás el crudo y Claude lo transcribe, le pone los subtítulos y lo edita con el estilo que elijas. No hace falta el guion.'];

/** Fila del paso 1: cómo se hace el video. «Mi video grabado» pasa al camino del crudo; las otras, al del guion. */
export function ComoSeHace({ valor, onElegir }) {
  const opciones = [...PRESENTA, YA_FILMADO];
  return (
    <>
      <div className="presenta" role="group" aria-label="Cómo se hace el video">
        {opciones.map(([k, t, d]) => <button key={k} className={`pozo ${valor === k ? 'elegida' : ''}`} aria-pressed={valor === k} title={d} onClick={() => onElegir(k)}>{t}</button>)}
      </div>
      <p className="ayuda-estilo">{opciones.find(([k]) => k === valor)[2]}</p>
    </>
  );
}

const CAMINOS = [
  ['guion', FileText, 'Escribir el guion', 'No tengo nada filmado', 'Pegás el texto y Claude crea el video: genera la voz y lo cuenta un avatar o motion graphics.'],
  ['video', Video, 'Subir mi video', 'Ya me filmé', 'Elegís tu grabación. Claude escucha lo que decís, le pone los subtítulos y la edita con el estilo que elijas.'],
];

export function ElegirCamino({ camino, onCamino }) {
  return (
    <div className="caminos entrada" role="group" aria-label="Cómo querés empezar">
      {CAMINOS.map(([id, Icono, titulo, cuando, detalle]) => (
        <button key={id} className={`card camino ${camino === id ? 'elegida' : ''}`} aria-pressed={camino === id} onClick={() => onCamino(id)}>
          <span className="camino-icono"><Icono size={22} strokeWidth={1.75} /></span>
          <span className="camino-texto"><span className="fila-sub">{cuando}</span><strong>{titulo}</strong><span>{detalle}</span></span>
          {camino === id && <Check size={18} className="fila-check" />}
        </button>
      ))}
    </div>
  );
}

/** Botón que abre la ventana de Windows + lista de lo elegido. */
export function ElegirVideos({ videos, onVideos }) {
  const [abierta, setAbierta] = useState(false);
  const [error, setError] = useState('');
  const elegir = async () => {
    setError(''); setAbierta(true);
    try { const { rutas } = await api.elegirArchivos('Elegí tu video'); onVideos([...new Set([...videos, ...rutas])]); } catch (e) { setError(e.message); }
    setAbierta(false);
  };
  return (
    <>
      <button className={`soltar pozo ${videos.length ? 'con-archivo' : ''}`} disabled={abierta} onClick={elegir}>
        <FolderOpen size={18} strokeWidth={1.75} /> {abierta ? 'Elegilo en la ventana que se abrió' : videos.length ? 'Sumar otra toma' : 'Cargar mi video (crudo)'}
      </button>
      {videos.length > 0 && (
        <ul className="crudos-elegidos">
          {videos.map((c) => (
            <li key={c} className="pozo"><Video size={14} /><span title={c}>{c.split('/').pop()}</span>
              <button className="quitar-crudo" onClick={() => onVideos(videos.filter((x) => x !== c))} aria-label={`Quitar ${c.split('/').pop()}`}><X size={14} /></button>
            </li>
          ))}
        </ul>
      )}
      {error && <span className="aviso" role="alert">{error}</span>}
    </>
  );
}

export function PasoVideo({ video, onVideo, comoSeHace }) {
  const poner = (k, v) => onVideo((x) => ({ ...x, [k]: v }));
  return (
    <Paso n={1} titulo="Mi video" hecho={video.archivos.length > 0}>
      {comoSeHace}
      <div className="cargar-guion paso-video">
        <ElegirVideos videos={video.archivos} onVideos={(l) => poner('archivos', l)} />
        <p className="fila-sub">Se usa desde donde está: no se sube a internet ni se modifica el original. Si lo grabaste en varias partes, elegilas todas.</p>
        <label>Nombre del video<input type="text" value={video.titulo} placeholder="Si lo dejás vacío, va el nombre del archivo" onChange={(e) => poner('titulo', e.target.value)} /></label>
        <label>Guion que usaste (opcional)
          <textarea rows={5} value={video.guion} placeholder="Los subtítulos salen de lo que decís en el video. Si tenés el guion, pegalo: ayuda a escribir bien los nombres." onChange={(e) => poner('guion', e.target.value)} />
        </label>
      </div>
    </Paso>
  );
}
