import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, entregas, urlVideo, formatoTiempo } from '../api.js';
import ProbarCon from './variantes/ProbarCon.jsx';
import Comparar from './variantes/Comparar.jsx';

const CUADRO = 1 / 30;

export default function Visor({ proyecto, piezaId, estados, onVolver }) {
  const video = useRef(null);
  const texto = useRef(null);
  const [pieza, setPieza] = useState(null);
  const [revision, setRevision] = useState(null);
  const [version, setVersion] = useState(null);
  const [tiempo, setTiempo] = useState(0);
  const [duracion, setDuracion] = useState(0);
  const [entrada, setEntrada] = useState(null);
  const [salida, setSalida] = useState(null);
  const [tipo, setTipo] = useState('mal');
  const [regla, setRegla] = useState(false);
  const [borrador, setBorrador] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [dictando, setDictando] = useState(false);
  const [comparando, setComparando] = useState(false);
  const dictado = useRef(null);

  useEffect(() => {
    api.piezas(proyecto.id).then((lista) => {
      const p = lista.find((x) => x.id === piezaId);
      setPieza(p);
      setVersion(p?.versiones[p.versiones.length - 1] ?? null);
    });
    api.revision(proyecto.id, piezaId).then(setRevision);
  }, [proyecto.id, piezaId]);

  const avisar = (m) => { setMensaje(m); setTimeout(() => setMensaje(''), 5000); };

  const ir = useCallback((t) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(t, v.duration || t));
  }, []);

  // Atajos de teclado (no se activan mientras se escribe).
  useEffect(() => {
    const tecla = (e) => {
      const escribiendo = ['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement?.tagName);
      if (escribiendo) {
        if (e.key === 'Escape') document.activeElement.blur();
        return;
      }
      const v = video.current;
      if (!v || comparando) return;
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); v.paused ? v.play() : v.pause(); }
      else if (k === 'k') v.pause();
      else if (k === 'j') ir(v.currentTime - 2);
      else if (k === 'l') ir(v.currentTime + 2);
      else if (e.key === 'ArrowLeft') { v.pause(); ir(v.currentTime - CUADRO); }
      else if (e.key === 'ArrowRight') { v.pause(); ir(v.currentTime + CUADRO); }
      else if (k === 'i') setEntrada(v.currentTime);
      else if (k === 'o') setSalida(v.currentTime);
      else if (k === 'x') { setEntrada(null); setSalida(null); }
      else if (k === 'c') { e.preventDefault(); v.pause(); texto.current?.focus(); }
      else if (e.key === 'Escape') onVolver();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [ir, onVolver, comparando]);

  const guardar = async () => {
    if (!borrador.trim()) return;
    const desde = entrada ?? video.current?.currentTime ?? 0;
    const hasta = salida != null && salida > desde ? salida : null;
    try {
      setRevision(await api.comentar(proyecto.id, piezaId, { version, desde, hasta, tipo, regla, texto: borrador }));
      setBorrador(''); setRegla(false); setEntrada(null); setSalida(null);
    } catch (e) { avisar(e.message); }
  };

  const borrar = async (id) => setRevision(await api.borrarComentario(proyecto.id, piezaId, id));

  const estado = async (nuevo) => {
    try { setRevision(await api.cambiarEstado(proyecto.id, piezaId, nuevo)); } catch (e) { avisar(e.message); }
  };

  // Aprobar = copiar la versión a la carpeta de entrega y dejar la pieza en "Entregado".
  const aprobar = async () => {
    try {
      const r = await entregas.aprobar(proyecto.id, piezaId, version);
      setRevision(r);
      avisar(`Aprobada y entregada: ${r.entregas[r.entregas.length - 1].archivo}`);
    } catch (e) {
      setRevision(await api.revision(proyecto.id, piezaId));
      avisar(e.message);
    }
  };

  const rehacer = async () => {
    try {
      await api.rehacer(proyecto.id, piezaId, version);
      setRevision(await api.revision(proyecto.id, piezaId));
      avisar('Pedido enviado. Claude empieza solo; el avance se ve en «Cola del editor».');
    } catch (e) { avisar(e.message); }
  };

  const alternarDictado = () => {
    const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Reconocedor) return avisar('El dictado funciona en Chrome o Edge.');
    if (dictando) { dictado.current?.stop(); return; }
    video.current?.pause();
    const r = new Reconocedor();
    r.lang = 'es-AR'; r.continuous = true; r.interimResults = false;
    r.onresult = (ev) => {
      const dicho = Array.from(ev.results).slice(ev.resultIndex).map((x) => x[0].transcript).join(' ');
      setBorrador((b) => (b ? `${b} ${dicho.trim()}` : dicho.trim()));
    };
    r.onend = () => setDictando(false);
    r.start(); dictado.current = r; setDictando(true);
  };

  if (!pieza || !revision) return <div className="cargando">Abriendo pieza…</div>;

  const comentarios = revision.comentarios
    .filter((c) => c.version === version)
    .sort((a, b) => a.desde - b.desde);
  const pct = (t) => `${(t / (duracion || 1)) * 100}%`;

  if (comparando) {
    return <Comparar proyecto={proyecto} pieza={pieza} inicial={version} onCerrar={() => setComparando(false)} onElegir={(n) => { setVersion(n); setComparando(false); }} />;
  }

  return (
    <main className="visor">
      <div className="visor-video">
        <button className="volver" onClick={onVolver}>← Tablero</button>
        {version ? (
          <video
            ref={video}
            key={version}
            src={urlVideo(proyecto.id, piezaId, version)}
            onTimeUpdate={(e) => setTiempo(e.target.currentTime)}
            onLoadedMetadata={(e) => setDuracion(e.target.duration)}
            onClick={(e) => (e.target.paused ? e.target.play() : e.target.pause())}
          />
        ) : (
          <div className="sin-video grande">Esta pieza todavía no tiene video exportado.</div>
        )}

        <div
          className="linea"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            ir(((e.clientX - r.left) / r.width) * duracion);
          }}
        >
          {entrada != null && (
            <div className="rango-marcado" style={{ left: pct(entrada), width: salida != null && salida > entrada ? pct(salida - entrada) : '2px' }} />
          )}
          {comentarios.map((c) => (
            <div
              key={c.id}
              className={`marca-comentario ${c.tipo}`}
              style={{ left: pct(c.desde), width: c.hasta ? pct(c.hasta - c.desde) : undefined }}
              title={c.texto}
            />
          ))}
          <div className="cabezal" style={{ left: pct(tiempo) }} />
        </div>
        <div className="tiempos">
          <span>{formatoTiempo(tiempo)} / {formatoTiempo(duracion)}</span>
          <span>Entrada {formatoTiempo(entrada)} · Salida {formatoTiempo(salida)}</span>
        </div>
        <div className="atajos">
          Espacio reproducir · J/L ±2 s · ←/→ cuadro · I/O entrada/salida · X borrar marcas · C comentar · Esc volver
        </div>
      </div>

      <aside className="panel">
        <h1>{pieza.nombre}</h1>

        <div className="fila">
          <label>Versión
            <select value={version ?? ''} onChange={(e) => setVersion(Number(e.target.value))}>
              {pieza.versiones.map((n) => <option key={n} value={n}>v{n}</option>)}
            </select>
          </label>
          <label>Estado
            <select value={revision.estado} onChange={(e) => estado(e.target.value)}>
              {estados.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
        {pieza.versiones.length > 1 && <button className="boton-comparar" onClick={() => setComparando(true)}>⇆ Comparar versiones lado a lado</button>}

        <div className="acciones">
          <button className="boton-rehacer" onClick={rehacer}>↻ Hacer de nuevo</button>
          <button className="boton-aprobar" onClick={aprobar}>✓ Aprobar y entregar</button>
        </div>
        {mensaje && <div className="mensaje">{mensaje}</div>}
        {!mensaje && revision.entregas?.length > 0 && (
          <div className="entrega-info">Entregada v{revision.entregas.at(-1).version}: {revision.entregas.at(-1).archivo.split('/').slice(-2).join('/')}</div>
        )}
        {version && ['Aprobado', 'Entregado'].includes(revision.estado) && (
          <button className="boton-ubicacion" onClick={() => entregas.mostrarArchivo(proyecto.id, piezaId, version).catch((e) => avisar(e.message))}>
            📂 Abrir ubicación del archivo original (v{version})
          </button>
        )}

        {version && <ProbarCon proyecto={proyecto} pieza={pieza} version={version} />}

        <div className="nuevo-comentario">
          <div className="tipo">
            <button className={tipo === 'bien' ? 'bien activo' : 'bien'} onClick={() => setTipo('bien')}>✓ Bien</button>
            <button className={tipo === 'mal' ? 'mal activo' : 'mal'} onClick={() => setTipo('mal')}>✗ Mal</button>
            <span className="donde">
              en {formatoTiempo(entrada ?? tiempo)}{salida != null && entrada != null && salida > entrada ? ` → ${formatoTiempo(salida)}` : ''}
            </span>
          </div>
          <textarea
            ref={texto}
            value={borrador}
            placeholder={tipo === 'bien' ? '¿Qué hizo bien y por qué?' : '¿Qué está mal y cómo lo querés?'}
            onChange={(e) => setBorrador(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) guardar(); }}
          />
          <div className="fila">
            <label className="check">
              <input type="checkbox" checked={regla} onChange={(e) => setRegla(e.target.checked)} />
              Que sea regla para próximas ediciones
            </label>
          </div>
          <div className="fila">
            <button className={dictando ? 'dictado activo' : 'dictado'} onClick={alternarDictado}>
              {dictando ? '■ Parar dictado' : '🎙 Dictar'}
            </button>
            <button className="boton-guardar" onClick={guardar}>Guardar (Ctrl+Enter)</button>
          </div>
        </div>

        <h2>Comentarios v{version} <span>{comentarios.length}</span></h2>
        <ul className="comentarios">
          {comentarios.length === 0 && <li className="sin-comentarios">Todavía no hay comentarios en esta versión.</li>}
          {comentarios.map((c) => (
            <li key={c.id} className={c.tipo}>
              <button className="ir" onClick={() => { ir(c.desde); video.current?.pause(); }}>
                {formatoTiempo(c.desde)}{c.hasta ? `→${formatoTiempo(c.hasta)}` : ''}
              </button>
              <div className="cuerpo">
                <span className="icono">{c.tipo === 'bien' ? '✓' : '✗'}</span> {c.texto}
                {c.regla && <span className="etiqueta-regla">Regla</span>}
              </div>
              <button className="borrar" title="Borrar comentario" onClick={() => borrar(c.id)}>×</button>
            </li>
          ))}
        </ul>
      </aside>
    </main>
  );
}
