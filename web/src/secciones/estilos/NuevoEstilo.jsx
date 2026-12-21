// Creador de estilos: la persona cuenta cómo es el estilo y suma videos de referencia.
// Queda como pedido en la cola; su Claude lo arma (ficha, motor y muestra) al procesar la cola.
import React, { useState } from 'react';
import { Plus, X, Sparkles } from 'lucide-react';
import { biblioteca } from '../../api.js';
import ExploradorArchivos from '../crudo/ExploradorArchivos.jsx';
import { carpetas } from '../../carpetas.js';
import { FORMATOS } from './Estilos.jsx';

export default function NuevoEstilo({ onCerrar }) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [archivos, setArchivos] = useState([]);
  const [links, setLinks] = useState('');
  const [formato, setFormato] = useState('vertical');
  const [adaptable, setAdaptable] = useState(true);
  const [elegir, setElegir] = useState(false);
  const [sel, setSel] = useState([]);
  const [error, setError] = useState('');
  const [listo, setListo] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    const referencias = [...archivos, ...links.split('\n').map((l) => l.trim()).filter(Boolean)];
    try {
      await biblioteca.pedirEstiloNuevo({ nombre, descripcion, referencias, formato, adaptable });
      setListo(true);
    } catch (err) { setError(err.message); }
  };

  if (listo) {
    return (
      <div className="card nuevo-estilo">
        <h2><Sparkles size={18} /> Pedido guardado</h2>
        <p className="sub">
          «{nombre}» quedó en la cola. Tocá <strong>Procesar cola</strong> (abajo a la izquierda) y tu Claude arma el estilo:
          mira las referencias, escribe la ficha, programa el motor y renderiza una muestra. Cuando termine, aparece en este catálogo
          y lo podés probar, comentar y ajustar como cualquier otro.
        </p>
        <button className="btn" onClick={onCerrar}>Volver al catálogo</button>
      </div>
    );
  }

  return (
    <form className="card nuevo-estilo" onSubmit={enviar}>
      <div className="nuevo-estilo-titulo">
        <h2><Sparkles size={18} /> Crear un estilo nuevo</h2>
        <button type="button" className="btn-ghost chico" onClick={onCerrar}><X size={14} /> Cancelar</button>
      </div>
      <p className="sub">
        Tu Claude arma el estilo a partir de lo que cuentes acá y de los videos de referencia. También podés pedírselo directo en Claude:
        «creá un estilo nuevo para la Sala con estos videos».
      </p>
      <label>Nombre (que diga de qué va)<input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Titulares con recortes de diario" required /></label>
      <label>Cómo es el estilo
        <textarea rows={5} value={descripcion} onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Qué te gusta de las referencias: cómo entran los textos, el ritmo de los cortes, los colores, dónde va el subtítulo, qué gráficos aparecen…" />
      </label>

      <div className="nuevo-estilo-bloque">
        <strong>Videos de referencia de tu PC</strong>
        {archivos.map((a) => (
          <span key={a} className="etiqueta-herramienta">{a.split('/').pop()} <button type="button" className="btn-ghost chico" onClick={() => setArchivos(archivos.filter((x) => x !== a))}><X size={12} /></button></span>
        ))}
        {!elegir && <button type="button" className="btn-ghost chico" onClick={() => { setSel([]); setElegir(true); }}><Plus size={14} /> Sumar videos</button>}
        {elegir && (
          <div className="elegir-archivo">
            <ExploradorArchivos modo="archivos" multiple tipos={['video', 'imagen']} seleccion={sel} onChange={setSel} inicio={carpetas.referencias} />
            <div className="pie-bloque">
              <button type="button" className="btn-ghost chico" onClick={() => setElegir(false)}>Cancelar</button>
              <button type="button" className="btn chico" disabled={!sel.length} onClick={() => { setArchivos([...new Set([...archivos, ...sel])]); setElegir(false); }}>Sumar</button>
            </div>
          </div>
        )}
      </div>
      <label>Links de referencia (uno por renglón: Instagram, YouTube, Drive…)
        <textarea rows={3} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://…" />
      </label>

      <div className="nuevo-estilo-fila">
        <label>Formato
          <select value={formato} onChange={(e) => setFormato(e.target.value)}>
            {Object.entries(FORMATOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="casilla"><input type="checkbox" checked={adaptable} onChange={(e) => setAdaptable(e.target.checked)} /> Que tome los colores y la letra de cada marca</label>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit">Guardar pedido del estilo</button>
    </form>
  );
}
