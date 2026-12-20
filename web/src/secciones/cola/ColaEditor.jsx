// Panel «Cola del editor» (se abre desde el pie del riel): preguntas que dejó el editor mientras edita,
// para contestarlas con un botón de opción, texto o nota de voz, y el botón «Procesar cola».
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Play, Mic, Square, Loader2, MessageCircleQuestion, Send } from 'lucide-react';
import { api, editar } from '../../api.js';
import './cola.css';

const leerBase64 = (blob) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = mal;
  r.readAsDataURL(blob);
});
const nombrePedido = (p) => p.nombre || p.pieza || `${p.tipo || 'pedido'} · ${p.proyecto || ''}`;
const ESTADO = { pendiente: 'Pendiente', 'en proceso': 'Editándose', 'esperando-respuesta': 'Esperando tu respuesta' };

/** Respuesta de una pregunta: opciones como botones, texto libre y nota de voz. */
function Respuesta({ pregunta, valor, onValor }) {
  const [grabando, setGrabando] = useState(false);
  const [transcribiendo, setTranscribiendo] = useState(false);
  const [aviso, setAviso] = useState('');
  const grabador = useRef(null);

  const grabar = async () => {
    setAviso('');
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(flujo);
      const partes = [];
      rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
      rec.onstop = async () => {
        flujo.getTracks().forEach((p) => p.stop());
        const blob = new Blob(partes, { type: rec.mimeType || 'audio/webm' });
        setTranscribiendo(true);
        try {
          const r = await editar.notaDeVoz({ base64: await leerBase64(blob), tipo: blob.type });
          onValor({ texto: [valor.texto, r.texto].filter(Boolean).join(' '), audio: r.audio });
          if (!r.texto) setAviso('No se pudo transcribir: el audio queda guardado y el editor lo escucha.');
        } catch (e) {
          setAviso(e.message);
        } finally {
          setTranscribiendo(false);
        }
      };
      rec.start();
      grabador.current = rec;
      setGrabando(true);
    } catch {
      setAviso('No pude usar el micrófono: revisá el permiso del navegador.');
    }
  };
  const parar = () => { grabador.current?.stop(); setGrabando(false); };

  return (
    <div className="pregunta">
      <p className="pregunta-texto">{pregunta.texto}</p>
      {pregunta.contexto && <p className="pregunta-contexto">{pregunta.contexto}</p>}
      {pregunta.opciones?.length > 0 && (
        <div className="pregunta-opciones">
          {pregunta.opciones.map((o) => (
            <button key={o} className={`chip ${valor.texto === o ? 'activo' : ''}`} onClick={() => onValor({ ...valor, texto: o })}>{o}</button>
          ))}
        </div>
      )}
      <div className="pregunta-escribir">
        {transcribiendo
          ? <span className="transcribiendo pozo"><Loader2 size={14} className="gira" /> Transcribiendo la nota de voz…</span>
          : grabando
            ? <span className="grabando pozo"><span className="punto-rojo" /> Grabando…</span>
            : <textarea rows={2} placeholder="Escribí tu respuesta (o elegí una opción, o grabá una nota de voz)" value={valor.texto || ''} onChange={(e) => onValor({ ...valor, texto: e.target.value })} />}
        <button className={`btn-ghost microfono ${grabando ? 'activo' : ''}`} onClick={grabando ? parar : grabar} disabled={transcribiendo} title={grabando ? 'Terminar la nota de voz' : 'Responder con una nota de voz'}>
          {grabando ? <Square size={16} /> : <Mic size={17} />}
        </button>
      </div>
      {valor.audio && <audio controls src={`/indicacion-audio?ruta=${encodeURIComponent(valor.audio)}`} />}
      {aviso && <span className="aviso">{aviso}</span>}
    </div>
  );
}

function PedidoConPreguntas({ pedido, onListo }) {
  const abiertas = (pedido.preguntas || []).filter((q) => !q.respuesta);
  const [respuestas, setRespuestas] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const completas = abiertas.every((q) => respuestas[q.id]?.texto?.trim() || respuestas[q.id]?.audio);

  const enviar = async () => {
    setEnviando(true);
    setError('');
    try {
      await api.responderPreguntas(pedido.id, respuestas);
      onListo();
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <article className="card pedido-preguntas">
      <header>
        <MessageCircleQuestion size={16} />
        <strong>{nombrePedido(pedido)}</strong>
        <span className="chip">{pedido.proyecto}</span>
      </header>
      {abiertas.map((q) => (
        <Respuesta key={q.id} pregunta={q} valor={respuestas[q.id] || {}} onValor={(v) => setRespuestas((r) => ({ ...r, [q.id]: v }))} />
      ))}
      <footer>
        {error && <span className="aviso">{error}</span>}
        <button className="btn chico" disabled={!completas || enviando} onClick={enviar}>
          {enviando ? <Loader2 size={15} className="gira" /> : <Send size={15} />} Responder y que siga
        </button>
      </footer>
    </article>
  );
}

export default function ColaEditor({ onCerrar }) {
  const [cola, setCola] = useState([]);
  const [procesar, setProcesar] = useState({ disponible: true });
  const [aviso, setAviso] = useState('');
  const [abriendo, setAbriendo] = useState(false);

  const cargar = () => api.cola().then(setCola).catch(() => {});
  useEffect(() => {
    cargar();
    api.estadoProcesar().then(setProcesar).catch(() => {});
    const t = setInterval(cargar, 5000);
    const esc = (e) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', esc);
    return () => { clearInterval(t); window.removeEventListener('keydown', esc); };
  }, []);

  const conPreguntas = cola.filter((p) => p.estado === 'esperando-respuesta');
  const activos = cola.filter((p) => p.estado === 'pendiente' || p.estado === 'en proceso');
  const pendientes = cola.filter((p) => p.estado === 'pendiente').length;

  const lanzar = async () => {
    setAbriendo(true);
    setAviso('');
    try {
      const r = await api.procesarCola();
      setAviso(`Se abrió una ventana de Claude Code con ${r.pendientes} ${r.pendientes === 1 ? 'pedido' : 'pedidos'}. Los permisos los aprobás ahí.`);
    } catch (e) {
      setAviso(e.message);
    } finally {
      setAbriendo(false);
    }
  };

  // Va fuera del riel: el riel es «sticky» y dentro de él el panel quedaría debajo del contenido.
  return createPortal(
    <div className="cola-velo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <aside className="cola-panel card" role="dialog" aria-label="Cola del editor">
        <header className="cola-cabecera">
          <h2>Cola del editor</h2>
          <button className="btn-ghost chico" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
        </header>

        <section className="cola-procesar pozo">
          <button className="btn" disabled={!pendientes || !procesar.disponible || abriendo} onClick={lanzar}>
            {abriendo ? <Loader2 size={16} className="gira" /> : <Play size={16} />} Procesar cola
          </button>
          <span className="sub">
            {!procesar.disponible
              ? 'No encontré Claude Code en esta PC.'
              : pendientes
                ? `Abre Claude Code en una ventana nueva y edita ${pendientes === 1 ? 'el pedido pendiente' : `los ${pendientes} pedidos pendientes`}.`
                : 'No hay pedidos pendientes.'}
          </span>
          {aviso && <span className="aviso">{aviso}</span>}
        </section>

        {conPreguntas.length > 0 && (
          <section className="cola-bloque">
            <h3>Preguntas del editor</h3>
            {conPreguntas.map((p) => <PedidoConPreguntas key={p.id} pedido={p} onListo={cargar} />)}
          </section>
        )}

        <section className="cola-bloque">
          <h3>En la cola</h3>
          {!activos.length && <p className="sub">No hay pedidos pendientes ni editándose.</p>}
          {activos.map((p) => (
            <div key={p.id} className="cola-fila">
              <span className={`punto ${p.estado === 'en proceso' ? 'vivo' : ''}`} />
              <span className="cola-nombre" title={nombrePedido(p)}>{nombrePedido(p)}</span>
              <span className="chip">{ESTADO[p.estado] || p.estado}</span>
            </div>
          ))}
        </section>
      </aside>
    </div>,
    document.querySelector('.app-panel') || document.body, // dentro de .app-panel para que los campos tomen su estilo
  );
}
