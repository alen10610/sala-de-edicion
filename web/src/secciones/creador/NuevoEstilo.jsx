// Formulario guiado de un estilo nuevo. Las respuestas se guardan como descripción del pedido que lee Claude.
import React, { useState } from 'react';
import { FolderOpen, Sparkles, X } from 'lucide-react';
import { api, biblioteca } from '../../api.js';
import { FORMATOS } from '../estilos/Estilos.jsx';
import { useBorrador } from '../editar/borrador.js';

const VACIO = { nombre: '', persona: 'Persona hablando a cámara', ritmo: 'Medio: cambia algo cada 3 a 5 segundos', subtitulos: '', graficos: '', gusta: '', noCopiar: '', links: '', formato: 'vertical', adaptable: true, archivos: [] };
const PERSONA = ['Persona hablando a cámara', 'Persona a cámara y gráficos a pantalla completa', 'Sin persona: voz, imágenes y gráficos'];
const RITMO = ['Tranquilo: cambia algo cada 6 segundos o más', 'Medio: cambia algo cada 3 a 5 segundos', 'Rápido: cambia algo cada 1 o 2 segundos'];
const TEXTOS = [
  ['subtitulos', 'Subtítulos', 'Ej.: dos palabras por vez, letra gruesa, la palabra clave en el color de la marca'],
  ['graficos', 'Gráficos y textos en pantalla', 'Ej.: placas oscuras con un número grande; fotos chicas que aparecen detrás de la cabeza'],
  ['gusta', 'Qué es lo que más te gusta', 'Ej.: cómo la cámara se acerca despacio cuando dice lo importante'],
  ['noCopiar', 'Qué no querés que copie', 'Ej.: los emojis, la música, el logo del final'],
];

export default function NuevoEstilo({ onListo, onTutorial }) {
  const [d, setD] = useBorrador('estiloNuevo', VACIO);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const poner = (k, v) => setD((x) => ({ ...x, [k]: v }));

  const elegir = async () => {
    setError(''); setEligiendo(true);
    try { const { rutas } = await api.elegirArchivos('Elegí los videos de referencia'); setD((x) => ({ ...x, archivos: [...new Set([...x.archivos, ...rutas])] })); } catch (e) { setError(e.message); }
    setEligiendo(false);
  };
  const referencias = [...d.archivos, ...d.links.split('\n').map((l) => l.trim()).filter(Boolean)];
  const cuenta = TEXTOS.some(([k]) => d[k].trim());

  const enviar = async (ahora) => {
    setError(''); setEnviando(true);
    const descripcion = [`Persona: ${d.persona}.`, `Ritmo: ${d.ritmo}.`, ...TEXTOS.filter(([k]) => d[k].trim()).map(([k, t]) => `${t}: ${d[k].trim()}`)].join('\n');
    try {
      await biblioteca.pedirEstiloNuevo({ nombre: d.nombre, descripcion, referencias, formato: d.formato, adaptable: d.adaptable });
      setD(VACIO);
      localStorage.removeItem('sala-edicion:editar:estiloNuevo');
    } catch (e) { setError(e.message); setEnviando(false); return; }
    // El pedido ya quedó guardado: si la ventana no abre, se puede abrir después desde «Mis estilos».
    if (ahora) await api.procesarCola().catch((e) => window.alert(`El pedido quedó guardado, pero no se abrió Claude: ${e.message}`));
    onListo();
  };

  return (
    <div className="creador-form">
      <section className="card bloque-marca">
        <h3><span className="paso-numero">1</span> Referencias</h3>
        <p className="sub">De 2 a 5 videos del mismo estilo. ¿No sabés cuáles sirven? <button className="enlace" onClick={onTutorial}>Mirá los ejemplos</button>.</p>
        <button className="btn-ghost chico elegir-videos" disabled={eligiendo} onClick={elegir}><FolderOpen size={15} /> {eligiendo ? 'Elegilos en la ventana que se abrió' : 'Elegir videos de mi PC'}</button>
        {d.archivos.length > 0 && <ul className="creador-archivos">{d.archivos.map((a) => <li key={a} className="pozo"><span title={a}>{a.split('/').pop()}</span><button className="quitar-chico" aria-label={`Quitar ${a.split('/').pop()}`} onClick={() => poner('archivos', d.archivos.filter((x) => x !== a))}><X size={14} /></button></li>)}</ul>}
        <label>Links (uno por renglón)<textarea rows={2} value={d.links} onChange={(e) => poner('links', e.target.value)} placeholder="https://…" /></label>
      </section>

      <section className="card bloque-marca">
        <h3><span className="paso-numero">2</span> Cómo es</h3>
        <label>Nombre del estilo<input type="text" value={d.nombre} onChange={(e) => poner('nombre', e.target.value)} placeholder="Que diga de qué va. Ej.: Titulares con recortes de diario" /></label>
        <div className="dos-campos">
          <label>Qué se ve<select value={d.persona} onChange={(e) => poner('persona', e.target.value)}>{PERSONA.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>Ritmo<select value={d.ritmo} onChange={(e) => poner('ritmo', e.target.value)}>{RITMO.map((x) => <option key={x}>{x}</option>)}</select></label>
        </div>
        {TEXTOS.map(([k, t, ej]) => <label key={k}>{t}<textarea rows={2} value={d[k]} onChange={(e) => poner(k, e.target.value)} placeholder={ej} /></label>)}
        <div className="dos-campos">
          <label>Formato<select value={d.formato} onChange={(e) => poner('formato', e.target.value)}>{Object.entries(FORMATOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="creador-casilla"><input type="checkbox" checked={d.adaptable} onChange={(e) => poner('adaptable', e.target.checked)} /> Que tome los colores y las letras de cada marca</label>
        </div>
      </section>

      <div className="card creador-enviar">
        <span className="sub">{!d.nombre.trim() ? 'Falta el nombre.' : !referencias.length && !cuenta ? 'Sumá al menos una referencia o contá cómo es.' : !referencias.length ? 'Sin referencias también se puede, pero sale menos parecido a lo que imaginás.' : `${referencias.length} ${referencias.length === 1 ? 'referencia' : 'referencias'}. Todo listo.`}</span>
        {error && <span className="aviso" role="alert">{error}</span>}
        <button className="btn-ghost" disabled={enviando || !d.nombre.trim() || (!referencias.length && !cuenta)} onClick={() => enviar(false)}>Guardar para después</button>
        <button className="btn" disabled={enviando || !d.nombre.trim() || (!referencias.length && !cuenta)} onClick={() => enviar(true)}><Sparkles size={16} /> Crear con mi Claude</button>
      </div>
    </div>
  );
}
