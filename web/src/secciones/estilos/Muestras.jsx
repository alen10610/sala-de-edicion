import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { biblioteca, urlMuestraEstilo } from '../../api.js';
import ExploradorArchivos from '../crudo/ExploradorArchivos.jsx';
import '../crudo/crudo.css';

const nombre = (r) => r.split('/').pop();
const esImagen = (r) => /\.(png|jpe?g|webp)$/i.test(r);

// Videos (o placas) de ejemplo del estilo: los mira la persona para comparar y el editor para copiar el ritmo.
export default function Muestras({ estilo, onCambio }) {
  const [actual, setActual] = useState(0);
  const [agregando, setAgregando] = useState(false);
  const [nuevas, setNuevas] = useState([]);
  const [aviso, setAviso] = useState('');
  const rutas = estilo.rutasMuestras;
  const ruta = rutas[Math.min(actual, rutas.length - 1)];

  const guardar = async (lista) => {
    setAviso('');
    try { onCambio(await biblioteca.actualizarEstilo(estilo.id, { muestras: lista })); return true; }
    catch (e) { setAviso(e.message); return false; }
  };
  const agregar = async () => { if (await guardar([...rutas, ...nuevas.filter((n) => !rutas.includes(n))])) { setNuevas([]); setAgregando(false); } };
  const quitar = async (i) => {
    if (!confirm(`¿Sacar “${nombre(rutas[i])}” de las muestras? (El archivo no se borra.)`)) return;
    if (await guardar(rutas.filter((_, j) => j !== i))) setActual(0);
  };

  return (
    <div className="pestana-estilo muestras-estilo">
      <section className="card bloque-marca visor-muestra">
        {ruta
          ? (esImagen(ruta)
            ? <img src={urlMuestraEstilo(estilo.id, actual)} alt={`Muestra de ${estilo.nombre}`} />
            : <video key={ruta} src={urlMuestraEstilo(estilo.id, actual)} controls />)
          : <p className="sub">Este estilo todavía no tiene muestras.</p>}
        {estilo.base && ruta && ruta.includes('/estilos-muestras/') && actual === 0 && <p className="sub">Hasta que pidas un cambio, la muestra es la del estilo que duplicaste.</p>}
      </section>
      <section className="card bloque-marca">
        <h3>Muestras <span className="contador-chico">{rutas.length}</span></h3>
        {rutas.map((r, i) => (
          <div key={r} className={`pozo fila-check fila-muestra ${i === actual ? 'elegida' : ''}`}>
            <button className="fila-texto" onClick={() => setActual(i)} title={r}>
              <span className="fila-titulo">{nombre(r)}</span>
              <span className="fila-sub">{r.split('/').slice(-2, -1)[0]}</span>
            </button>
            {!estilo.original && <button className="quitar-chico" onClick={() => quitar(i)} aria-label="Sacar muestra"><Trash2 size={14} /></button>}
          </div>
        ))}
        {!agregando && !estilo.original && <button className="btn-ghost chico agregar-muestra" onClick={() => setAgregando(true)}><Plus size={15} /> Agregar muestra</button>}
        {agregando && (
          <>
            <ExploradorArchivos modo="archivos" tipos={['video', 'imagen']} seleccion={nuevas} onChange={setNuevas} inicio={rutas[0] ? rutas[0].split('/').slice(0, -1).join('/') : undefined} />
            <div className="pie-bloque">
              {aviso && <span className="aviso">{aviso}</span>}
              <button className="btn-ghost chico" onClick={() => { setAgregando(false); setNuevas([]); }}><X size={15} /> Cancelar</button>
              <button className="btn chico" disabled={!nuevas.length} onClick={agregar}><Plus size={15} /> Agregar {nuevas.length || ''}</button>
            </div>
          </>
        )}
        {!agregando && aviso && <span className="aviso">{aviso}</span>}
      </section>
    </div>
  );
}
