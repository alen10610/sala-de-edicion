import React, { useState } from 'react';
import { Plus, Trash2, ArrowRight } from 'lucide-react';
import { biblioteca } from '../../api.js';

const hoy = () => new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric', year: 'numeric' });

// Reglas propias de la marca (aclaraciones del cliente) + reglas generales que no aplican a esta marca.
export default function ReglasMarca({ marca, reglas, onReglas, onCambio }) {
  const [tipo, setTipo] = useState('libre');
  const [texto, setTexto] = useState('');
  const [no, setNo] = useState('');
  const [si, setSi] = useState('');
  const [origen, setOrigen] = useState('');
  const [aviso, setAviso] = useState('');

  const propias = reglas.filter((r) => r.alcance.tipo === 'marca' && r.alcance.ref === marca.id);
  const generales = reglas.filter((r) => r.activa && ['general', 'clientes'].includes(r.alcance.tipo));
  const apagadas = marca.preferencias.reglasDesactivadas;
  const nuevoTexto = tipo === 'palabra' ? (no.trim() && si.trim() ? `No decir «${no.trim()}»: decir «${si.trim()}».` : '') : texto.trim();

  const agregar = async () => {
    setAviso('');
    try {
      const d = await biblioteca.crearRegla({ texto: nuevoTexto, alcance: { tipo: 'marca', ref: marca.id }, origen: `${origen.trim() || 'Cargada a mano'} · ${hoy()}` });
      onReglas(d.reglas);
      setTexto(''); setNo(''); setSi(''); setOrigen('');
    } catch (e) { setAviso(e.message); }
  };
  const alternar = async (r) => onReglas((await biblioteca.actualizarRegla(r.id, { activa: !r.activa })).reglas);
  const borrar = async (r) => { if (confirm('¿Borrar esta regla de la marca?')) onReglas((await biblioteca.borrarRegla(r.id)).reglas); };
  const alternarGeneral = async (id) => {
    const lista = apagadas.includes(id) ? apagadas.filter((x) => x !== id) : [...apagadas, id];
    onCambio(await biblioteca.guardarPreferencias(marca.id, { reglasDesactivadas: lista }));
  };

  return (
    <div className="reglas-marca">
      <section className="card bloque-marca">
        <h3>Nueva regla para {marca.nombre}</h3>
        <p className="sub">Lo que pide el cliente en una reunión o un mensaje. Manda sobre las reglas del estilo y las generales.</p>
        <div className="segmentos">
          <button className={tipo === 'libre' ? 'activo' : ''} onClick={() => setTipo('libre')}>Regla</button>
          <button className={tipo === 'palabra' ? 'activo' : ''} onClick={() => setTipo('palabra')}>Cambiar una palabra</button>
        </div>
        {tipo === 'libre'
          ? <textarea rows={3} placeholder="Ej.: No mostrar la fachada del local viejo." value={texto} onChange={(e) => setTexto(e.target.value)} />
          : (
            <div className="cambio-palabra">
              <input type="text" placeholder="No decir…" value={no} onChange={(e) => setNo(e.target.value)} />
              <ArrowRight size={16} className="flecha" />
              <input type="text" placeholder="Decir…" value={si} onChange={(e) => setSi(e.target.value)} />
            </div>
          )}
        <div className="pie-bloque">
          <input type="text" className="origen" placeholder="De dónde sale (ej. reunión con el cliente)" value={origen} onChange={(e) => setOrigen(e.target.value)} />
          {aviso && <span className="aviso">{aviso}</span>}
          <button className="btn chico" disabled={!nuevoTexto} onClick={agregar}><Plus size={15} /> Agregar regla</button>
        </div>
      </section>

      <section className="card bloque-marca">
        <h3>Reglas de la marca <span className="contador-chico">{propias.filter((r) => r.activa).length}</span></h3>
        {!propias.length && <p className="sub">Todavía no hay reglas propias.</p>}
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

      <section className="card bloque-marca">
        <h3>Reglas generales en esta marca</h3>
        <p className="sub">Se aplican a todos los clientes. Apagá las que no correspondan para {marca.nombre} (no se apagan para los demás).</p>
        {generales.map((r) => (
          <div key={r.id} className={`fila-regla ${apagadas.includes(r.id) ? 'apagada' : ''}`}>
            <label className="interruptor-panel">
              <input type="checkbox" checked={!apagadas.includes(r.id)} onChange={() => alternarGeneral(r.id)} /><span />
            </label>
            <span className="fila-texto">
              <span className="regla-texto">{r.texto}</span>
              <span className="fila-sub">{r.alcance.tipo === 'general' ? 'General' : 'Todos los clientes'}</span>
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
