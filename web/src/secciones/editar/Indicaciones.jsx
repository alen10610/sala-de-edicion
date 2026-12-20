import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Send, Trash2, MessageSquareText, Loader2 } from 'lucide-react';
import { editar } from '../../api.js';
import './indicaciones.css';

const BORRADOR = 'sala-edicion:indicaciones';
const leerBase64 = (blob) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = mal;
  r.readAsDataURL(blob);
});
const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Chat de indicaciones para el editor: mensajes escritos o notas de voz (se transcriben solas).
// Viajan con el pedido y mandan sobre lo elegido en los pasos si se contradicen.
export function useIndicaciones() {
  const [lista, setLista] = useState(() => { try { return JSON.parse(localStorage.getItem(BORRADOR)) || []; } catch { return []; } });
  useEffect(() => { localStorage.setItem(BORRADOR, JSON.stringify(lista.filter((m) => !m.cargando))); }, [lista]);
  return [lista, setLista];
}

export default function Indicaciones({ lista, onLista }) {
  const [texto, setTexto] = useState('');
  const [grabando, setGrabando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [aviso, setAviso] = useState('');
  const grabador = useRef(null);
  const fin = useRef(null);
  const listaRef = useRef(lista);
  listaRef.current = lista;

  useEffect(() => { fin.current?.scrollIntoView({ block: 'nearest' }); }, [lista.length]);
  useEffect(() => {
    if (!grabando) return undefined;
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [grabando]);

  const cambiar = (fn) => onLista(fn(listaRef.current));
  const enviarTexto = () => {
    const t = texto.trim();
    if (!t) return;
    cambiar((l) => [...l, { id: crypto.randomUUID(), texto: t, fecha: new Date().toISOString() }]);
    setTexto('');
  };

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
        const id = crypto.randomUUID();
        cambiar((l) => [...l, { id, texto: '', cargando: true, fecha: new Date().toISOString() }]);
        try {
          const r = await editar.notaDeVoz({ base64: await leerBase64(blob), tipo: blob.type });
          cambiar((l) => l.map((m) => (m.id === id ? { ...m, cargando: false, audio: r.audio, texto: r.texto } : m)));
          if (!r.texto) setAviso('No se pudo transcribir: el audio queda guardado y el editor lo escucha.');
        } catch (e) {
          cambiar((l) => l.filter((m) => m.id !== id));
          setAviso(e.message);
        }
      };
      rec.start();
      grabador.current = rec;
      setSegundos(0);
      setGrabando(true);
    } catch {
      setAviso('No pude usar el micrófono: revisá el permiso del navegador.');
    }
  };
  const parar = () => { grabador.current?.stop(); setGrabando(false); };

  return (
    <section className="card indicaciones entrada">
      <header className="paso-cabecera">
        <span className="paso-numero"><MessageSquareText size={14} /></span>
        <h2>Indicaciones para el editor <span className="opcional">opcional</span></h2>
        {lista.length > 0 && <button className="btn-ghost chico" onClick={() => onLista([])}><Trash2 size={14} /> Vaciar</button>}
      </header>
      <div className="chat-indicaciones pozo">
        {!lista.length && (
          <p className="chat-vacio">
            Escribí o grabá todo lo que el editor tiene que saber: qué hacer, qué evitar, qué estilo o avatar usar, ritmo, música…
            Si algo choca con lo que elegiste arriba, manda lo que digas acá.
          </p>
        )}
        {lista.map((m) => (
          <div key={m.id} className="mensaje-indicacion">
            {m.cargando
              ? <span className="transcribiendo"><Loader2 size={14} className="gira" /> Transcribiendo la nota de voz…</span>
              : (
                <>
                  {m.audio && <audio controls src={`/indicacion-audio?ruta=${encodeURIComponent(m.audio)}`} />}
                  <textarea
                    rows={Math.min(6, Math.max(1, Math.ceil((m.texto || '').length / 90)))}
                    value={m.texto}
                    placeholder={m.audio ? 'Sin transcripción: el editor escucha el audio' : ''}
                    onChange={(e) => cambiar((l) => l.map((x) => (x.id === m.id ? { ...x, texto: e.target.value } : x)))}
                  />
                </>
              )}
            {!m.cargando && <button className="quitar-indicacion" onClick={() => cambiar((l) => l.filter((x) => x.id !== m.id))} aria-label="Borrar"><Trash2 size={14} /></button>}
          </div>
        ))}
        <span ref={fin} />
      </div>
      <div className="escribir-indicacion">
        {grabando
          ? <div className="grabando pozo"><span className="punto-rojo" /> Grabando {reloj(segundos)}…</div>
          : (
            <textarea
              rows={2}
              placeholder="Ej.: usá el avatar de Gustavo solo en el hook; nada de música épica; cerrá con el logo grande…"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarTexto(); } }}
            />
          )}
        <button className={`btn-ghost microfono ${grabando ? 'activo' : ''}`} onClick={grabando ? parar : grabar} title={grabando ? 'Terminar la nota de voz' : 'Grabar una nota de voz'}>
          {grabando ? <Square size={16} /> : <Mic size={17} />}
        </button>
        {!grabando && <button className="btn chico" disabled={!texto.trim()} onClick={enviarTexto}><Send size={15} /> Agregar</button>}
      </div>
      {aviso && <span className="aviso">{aviso}</span>}
    </section>
  );
}
