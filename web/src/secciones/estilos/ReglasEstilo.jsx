import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { biblioteca } from '../../api.js';

const hoy = () => new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric', year: 'numeric' });

// Reglas que valen cada vez que se usa este estilo, con cualquier marca. Las de la marca mandan sobre estas.
export default function ReglasEstilo({ estilo, reglas, onReglas }) {
  const [texto, setTexto] = useState('');
  const [origen, setOrigen] = useState('');
  const [aviso, setAviso] = useState('');
  const propias = reglas.filter((r) => r.alcance.tipo === 'estilo' && r.alcance.ref === estilo.id);

  const agregar = async () => {
    setAviso('');
    try {
      const d = await biblioteca.crearRegla({ texto: texto.trim(), alcance: { tipo: 'estilo', ref: estilo.id }, origen: `${origen.trim() || 'Cargada a mano'} · ${hoy()}` });
      onReglas(d.reglas); setTexto(''); setOrigen('');
    } catch (e) { setAviso(e.message); }
  };
  const alternar = async (r) => onReglas((await biblioteca.actualizarRegla(r.id, { activa: !r.activa })).reglas);
  const borrar = async (r) => { if (confirm('¿Borrar esta regla del estilo?')) onReglas((await biblioteca.borrarRegla(r.id)).reglas); };

  if (estilo.original) return <div className="pestana-estilo"><section className="card bloque-marca"><h3>Reglas del estilo</h3><p className="sub">Las de este estilo están en su ficha. Para sumar reglas propias, duplicalo y agregalas en tu copia.</p></section></div>;

  return (
    <div className="pestana-estilo">
      <section className="card bloque-marca">
        <h3>Nueva regla para {estilo.nombre}</h3>
        <p className="sub">Vale siempre que se use este estilo. Manda sobre las reglas generales; las de cada marca mandan sobre esta.</p>
        <textarea rows={3} placeholder="Ej.: Las placas de dolor duran como mínimo 2 segundos." value={texto} onChange={(e) => setTexto(e.target.value)} />
        <div className="pie-bloque">
          <input type="text" className="origen" placeholder="De dónde sale (ej. revisión de un video)" value={origen} onChange={(e) => setOrigen(e.target.value)} />
          {aviso && <span className="aviso">{aviso}</span>}
          <button className="btn chico" disabled={!texto.trim()} onClick={agregar}><Plus size={15} /> Agregar regla</button>
        </div>
      </section>

      <section className="card bloque-marca">
        <h3>Reglas del estilo <span className="contador-chico">{propias.filter((r) => r.activa).length}</span></h3>
        {!propias.length && <p className="sub">Todavía no hay reglas propias de este estilo. Lo que ya está en la ficha también se aplica.</p>}
        {propias.map((r) => (
          <div key={r.id} className={`fila-regla ${r.activa ? '' : 'apagada'}`}>
            <label className="interruptor-panel" title={r.activa ? 'Activa' : 'Apagada'}>
              <input type="checkbox" checked={r.activa} onChange={() => alternar(r)} /><span />
            </label>
            <span className="fila-texto">
              <span className="regla-texto">{r.texto}</span>
              {r.origen && <span className="fila-sub">{r.origen}</span>}
            </span>
            <button className="quitar-chico" onClick={() => borrar(r)} aria-label="Borrar regla"><Trash2 size={14} /></button>
          </div>
        ))}
      </section>
    </div>
  );
}
