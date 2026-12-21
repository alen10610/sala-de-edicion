// Versiones del programa: guardar un punto, volver a uno anterior o a la original y actualizar.
// Tus datos (marcas, cola, guiones, reglas) no cambian con nada de esto.
import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Download, RefreshCw, Undo2 } from 'lucide-react';
import { versiones as api } from '../../api.js';
import '../arranque/arranque.css';

const fecha = (iso) => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Versiones() {
  const [estado, setEstado] = useState(null);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = () => api.estado().then(setEstado).catch((e) => setError(e.message));
  useEffect(() => { cargar(); }, []);

  const hacer = async (fn, confirmar) => {
    if (confirmar && !window.confirm(confirmar)) return;
    setError(''); setAviso(''); setOcupado(true);
    try {
      const r = await fn();
      if (r.reiniciando) {
        setAviso('Listo. La Sala se está reiniciando con esa versión: en unos segundos se recarga sola.');
        setTimeout(() => location.reload(), 9000);
      } else { setEstado(r); if (r.aviso) setAviso(r.aviso); }
    } catch (e) { setError(e.message); }
    finally { setOcupado(false); }
  };

  if (!estado) return <div className="arranque"><p className="arranque-sub">{error || 'Cargando…'}</p></div>;
  if (!estado.disponible) return <div className="arranque"><h1>Versiones</h1><p className="arranque-sub">{estado.motivo}</p></div>;

  return (
    <div className="arranque">
      <h1>Versiones</h1>
      <p className="arranque-sub">
        Si tu Claude cambia algo de la Sala y no te gusta, volvé a un punto anterior o a la versión original.
        Tus marcas, cola, guiones y reglas no cambian con nada de esto. Los estilos que creaste se mantienen al volver a la original.
      </p>
      {error && <p className="arranque-error">{error}</p>}
      {aviso && <p className="arranque-nota">{aviso}</p>}

      <section>
        <h2>Guardar un punto</h2>
        <p className="arranque-nota">
          {estado.cambiosSinGuardar.length
            ? `Hay ${estado.cambiosSinGuardar.length} archivo(s) cambiados desde el último punto.`
            : 'No hay cambios desde el último punto.'}
          {' '}Conviene guardar antes de pedirle a Claude un cambio grande.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input style={{ flex: 1, padding: '8px 10px', border: '1px solid var(--borde)', borderRadius: 6, background: 'var(--fondo)', color: 'var(--texto)' }}
            value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: antes de cambiar los subtítulos" />
          <button className="boton-guardar" disabled={ocupado || !estado.cambiosSinGuardar.length} onClick={() => hacer(() => api.guardar(nombre)).then(() => setNombre(''))}><Save size={14} /> Guardar</button>
        </div>
      </section>

      <section>
        <div className="arranque-titulo">
          <h2>Versión oficial</h2>
          <button className="arranque-revisar" disabled={ocupado} onClick={() => hacer(api.buscar)}><RefreshCw size={14} /> Buscar actualizaciones</button>
        </div>
        <p className="arranque-nota">
          {estado.actualizacionesDisponibles
            ? `Hay ${estado.actualizacionesDisponibles} cambio(s) nuevos en la versión oficial (estilos o arreglos).`
            : 'Tenés todo lo de la versión oficial.'}
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {estado.actualizacionesDisponibles > 0 && (
            <button className="boton-guardar" disabled={ocupado} onClick={() => hacer(api.actualizar)}><Download size={14} /> Actualizar (conserva tus cambios)</button>
          )}
          <button className="arranque-revisar" disabled={ocupado || !estado.original}
            onClick={() => hacer(() => api.volver('original'), '¿Volver la Sala a la versión original? Lo que tenés ahora queda guardado como un punto, así que podés deshacerlo.')}>
            <RotateCcw size={14} /> Volver a la versión original
          </button>
        </div>
      </section>

      <section>
        <h2>Historial</h2>
        <ul className="arranque-lista">
          {estado.historial.map((v, i) => (
            <li key={v.hash} style={{ alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <strong>{v.mensaje}</strong>{' '}
                <span className="arranque-detalle">{fecha(v.fecha)} · {v.oficial ? 'oficial' : 'tuya'}{i === 0 ? ' · actual' : ''}</span>
              </div>
              {i > 0 && (
                <button className="arranque-revisar" disabled={ocupado}
                  onClick={() => hacer(() => api.volver(v.hash), `¿Volver a «${v.mensaje}»? Lo que tenés ahora queda guardado como un punto.`)}>
                  <Undo2 size={14} /> Volver acá
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
