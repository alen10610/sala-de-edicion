// Versiones → Reglas: volver las reglas a una copia guardada o a las originales de la Sala.
import React, { useEffect, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { biblioteca } from '../../api.js';

const fecha = (iso) => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function VersionesReglas() {
  const [datos, setDatos] = useState(null);
  const [aviso, setAviso] = useState('');
  useEffect(() => { biblioteca.puntosReglas().then(setDatos).catch((e) => setAviso(e.message)); }, []);
  const volver = async (id, texto) => {
    if (!window.confirm(`¿Volver ${texto}? Las reglas de ahora quedan guardadas como una copia, así que podés deshacerlo.`)) return;
    try { setDatos(await biblioteca.volverReglas(id)); setAviso('Listo: las reglas volvieron a esa versión.'); } catch (e) { setAviso(e.message); }
  };
  if (!datos) return aviso ? <section><h2>Reglas</h2><p className="arranque-error">{aviso}</p></section> : null;
  return (
    <section>
      <h2>Reglas</h2>
      <p className="arranque-nota">Cada vez que activás el modo desarrollador se guarda una copia de las reglas. Si un cambio no te gustó, volvé desde acá.</p>
      {datos.hayOriginal && <button className="arranque-revisar" style={{ alignSelf: 'flex-start' }} onClick={() => volver('original', 'a las reglas originales de la Sala (las de tus marcas y estilos se mantienen)')}><RotateCcw size={14} /> Volver a las reglas originales</button>}
      {datos.puntos.length > 0 ? (
        <ul className="arranque-lista">
          {datos.puntos.map((p) => (
            <li key={p.id} style={{ alignItems: 'center' }}>
              <div style={{ flex: 1 }}><strong>{fecha(p.fecha)}</strong> <span className="arranque-detalle">{p.activas} reglas activas</span></div>
              <button className="arranque-revisar" onClick={() => volver(p.id, `las reglas a como estaban el ${fecha(p.fecha)}`)}><Undo2 size={14} /> Volver acá</button>
            </li>
          ))}
        </ul>
      ) : <p className="arranque-nota">Todavía no hay copias guardadas.</p>}
      {aviso && <p className="arranque-nota" role="status">{aviso}</p>}
    </section>
  );
}
