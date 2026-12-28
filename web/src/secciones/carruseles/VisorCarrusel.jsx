import React, { useEffect, useRef, useState } from 'react';
import { api, entregas, carruseles, urlPlaca } from '../../api.js';
import './carruseles.css';

// Visor de carruseles: las placas en lugar de la línea de tiempo; cada comentario va pegado a una placa (0 = general).
export default function VisorCarrusel({ proyecto, piezaId, estados, onVolver }) {
  const texto = useRef(null);
  const [pieza, setPieza] = useState(null);
  const [revision, setRevision] = useState(null);
  const [version, setVersion] = useState(null);
  const [placas, setPlacas] = useState([]);
  const [actual, setActual] = useState(1);
  const [paraPlaca, setParaPlaca] = useState(1);
  const [tipo, setTipo] = useState('mal');
  const [regla, setRegla] = useState(false);
  const [borrador, setBorrador] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    api.piezas(proyecto.id).then((lista) => {
      const p = lista.find((x) => x.id === piezaId);
      setPieza(p);
      setVersion(p?.versiones.at(-1) ?? null);
    });
    api.revision(proyecto.id, piezaId).then(setRevision);
  }, [proyecto.id, piezaId]);

  useEffect(() => {
    if (version == null) return;
    carruseles.placas(proyecto.id, piezaId, version).then((l) => { setPlacas(l); setActual(1); setParaPlaca(1); });
  }, [version]);

  const avisar = (m) => { setMensaje(m); setTimeout(() => setMensaje(''), 6000); };
  const ir = (n) => { const k = Math.min(Math.max(1, n), placas.length); setActual(k); setParaPlaca(k); };

  useEffect(() => {
    const tecla = (e) => {
      if (['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement?.tagName)) {
        if (e.key === 'Escape') document.activeElement.blur();
        return;
      }
      if (e.key === 'ArrowRight') ir(actual + 1);
      else if (e.key === 'ArrowLeft') ir(actual - 1);
      else if (e.key.toLowerCase() === 'c') { e.preventDefault(); texto.current?.focus(); }
      else if (e.key === 'Escape') onVolver();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [actual, placas.length, onVolver]);

  const guardar = async () => {
    if (!borrador.trim()) return;
    try {
      setRevision(await api.comentar(proyecto.id, piezaId, { version, desde: 0, placa: paraPlaca, tipo, regla, texto: borrador }));
      setBorrador(''); setRegla(false);
    } catch (e) { avisar(e.message); }
  };
  const borrar = async (id) => setRevision(await api.borrarComentario(proyecto.id, piezaId, id));
  const estado = async (nuevo) => { try { setRevision(await api.cambiarEstado(proyecto.id, piezaId, nuevo)); } catch (e) { avisar(e.message); } };
  const rehacer = async () => {
    try {
      await api.rehacer(proyecto.id, piezaId, version);
      setRevision(await api.revision(proyecto.id, piezaId));
      avisar('Pedido enviado. Claude empieza solo; el avance se ve en «Cola del editor».');
    } catch (e) { avisar(e.message); }
  };
  const aprobar = async () => {
    try {
      const r = await entregas.aprobar(proyecto.id, piezaId, version);
      setRevision(r);
      avisar(`Aprobado y entregado: ${r.entregas.at(-1).archivo}`);
    } catch (e) { setRevision(await api.revision(proyecto.id, piezaId)); avisar(e.message); }
  };

  if (!pieza || !revision) return <div className="cargando">Abriendo carrusel…</div>;
  const comentarios = revision.comentarios.filter((c) => c.version === version).sort((a, b) => (a.placa ?? 0) - (b.placa ?? 0));
  const porPlaca = (n) => comentarios.filter((c) => c.placa === n);

  return (
    <main className="visor visor-carrusel">
      <div className="carrusel-zona">
        <button className="volver" onClick={onVolver}>← Tablero</button>
        <div className="placa-grande">
          <button className="flecha" disabled={actual <= 1} onClick={() => ir(actual - 1)}>‹</button>
          {placas[actual - 1] && <img src={urlPlaca(proyecto.id, piezaId, version, placas[actual - 1])} alt={`Placa ${actual}`} />}
          <button className="flecha" disabled={actual >= placas.length} onClick={() => ir(actual + 1)}>›</button>
        </div>
        <div className="contador-placa">Placa {actual} de {placas.length}</div>
        <div className="tira-placas">
          {placas.map((pl, i) => (
            <button key={pl} className={`miniplaca ${actual === i + 1 ? 'activa' : ''}`} onClick={() => ir(i + 1)}>
              <img src={urlPlaca(proyecto.id, piezaId, version, pl)} alt="" loading="lazy" />
              <span>{i + 1}</span>
              {porPlaca(i + 1).length > 0 && (
                <span className={`punto ${porPlaca(i + 1).some((c) => c.tipo === 'mal') ? 'mal' : 'bien'}`}>{porPlaca(i + 1).length}</span>
              )}
            </button>
          ))}
        </div>
        <div className="atajos">←/→ cambiar de placa · C comentar · Esc volver</div>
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
        <div className="acciones">
          <button className="boton-rehacer" onClick={rehacer}>↻ Hacer de nuevo</button>
          <button className="boton-aprobar" onClick={aprobar}>✓ Aprobar y entregar</button>
        </div>
        {mensaje && <div className="mensaje">{mensaje}</div>}
        {!mensaje && revision.entregas?.length > 0 && (
          <div className="entrega-info">Entregado v{revision.entregas.at(-1).version}: {revision.entregas.at(-1).archivo.split('/').slice(-2).join('/')}</div>
        )}

        <div className="nuevo-comentario">
          <div className="tipo">
            <button className={tipo === 'bien' ? 'bien activo' : 'bien'} onClick={() => setTipo('bien')}>✓ Bien</button>
            <button className={tipo === 'mal' ? 'mal activo' : 'mal'} onClick={() => setTipo('mal')}>✗ Mal</button>
            <select className="donde-placa" value={paraPlaca} onChange={(e) => setParaPlaca(Number(e.target.value))}>
              <option value={0}>Todo el carrusel</option>
              {placas.map((_, i) => <option key={i} value={i + 1}>Placa {i + 1}</option>)}
            </select>
          </div>
          <textarea ref={texto} value={borrador}
            placeholder={tipo === 'bien' ? '¿Qué está bien y por qué?' : '¿Qué está mal y cómo lo querés?'}
            onChange={(e) => setBorrador(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) guardar(); }} />
          <div className="fila">
            <label className="check"><input type="checkbox" checked={regla} onChange={(e) => setRegla(e.target.checked)} /> Que sea regla para próximos carruseles</label>
          </div>
          <div className="fila"><span /><button className="boton-guardar" onClick={guardar}>Guardar (Ctrl+Enter)</button></div>
        </div>

        <h2>Comentarios v{version} <span>{comentarios.length}</span></h2>
        <ul className="comentarios">
          {comentarios.length === 0 && <li className="sin-comentarios">Todavía no hay comentarios en esta versión.</li>}
          {comentarios.map((c) => (
            <li key={c.id} className={c.tipo}>
              <button className="ir" onClick={() => c.placa && ir(c.placa)}>{c.placa ? `Placa ${c.placa}` : 'General'}</button>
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
