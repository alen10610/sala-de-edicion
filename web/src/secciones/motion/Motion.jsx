import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Search, Save, Hammer } from 'lucide-react';
import { motion as apiMotion, urlVistaMotion } from '../../api.js';
import '../marcas/marcas.css';
import './motion.css';

// Catálogo de recursos de motion (<carpeta de reels>/recursos/catalogo.json): ver cada uno, su muestra y marcar su estado.
export const ESTADOS = {
  aprobado: ['Aprobado', 'verde'],
  'en-prueba': ['En prueba', 'azul'],
  'por-construir': ['Por construir', 'ambar'],
  idea: ['Idea', ''],
  descartado: ['Descartado', ''],
};
const ORDEN = ['aprobado', 'en-prueba', 'por-construir', 'idea', 'descartado'];
const esImagen = (r) => /\.(png|jpe?g|webp)$/i.test(r.vista?.archivo || '');
export const estiloDe = (r) => r.estilo || 'General';

/** Video de muestra que repite solo el tramo del recurso (desde → hasta). */
export function VistaMotion({ recurso, reproducir = true, controles = false, className = '' }) {
  const ref = useRef(null);
  const { desde = 0, hasta } = recurso.vista || {};
  // quieto, muestra un cuadro del medio del tramo (el arranque de los fragmentos suele ser negro)
  const cuadro = hasta ? desde + (hasta - desde) * 0.6 : desde;
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (reproducir) { v.currentTime = desde; v.play().catch(() => {}); } else { v.pause(); v.currentTime = cuadro; }
  }, [reproducir, desde, cuadro]);
  if (recurso.tieneVista && esImagen(recurso)) {
    return <img className={`vista-motion ${className}`} src={urlVistaMotion(recurso.id)} alt="" loading="lazy" />;
  }
  if (!recurso.tieneVista) {
    return <span className={`vista-motion sin-vista ${className}`}><Hammer size={20} strokeWidth={1.5} /><span>Sin muestra todavía</span></span>;
  }
  return (
    <video
      ref={ref}
      className={`vista-motion ${className}`}
      src={`${urlVistaMotion(recurso.id)}#t=${cuadro}`}
      muted={!controles}
      playsInline
      preload="metadata"
      controls={controles}
      onLoadedMetadata={(e) => { e.currentTarget.currentTime = reproducir ? desde : cuadro; }}
      onTimeUpdate={(e) => { if (hasta && e.currentTarget.currentTime >= hasta) e.currentTarget.currentTime = desde; }}
    />
  );
}

function Tarjeta({ r, i, onAbrir }) {
  const [encima, setEncima] = useState(false);
  const [texto, tono] = ESTADOS[r.estado] || [r.estado, ''];
  return (
    <button className={`card tarjeta-motion entrada ${r.estado}`} style={{ '--retraso': `${Math.min(i, 12) * 30}ms` }}
      onMouseEnter={() => setEncima(true)} onMouseLeave={() => setEncima(false)} onClick={onAbrir}>
      <span className="marco-motion"><VistaMotion recurso={r} reproducir={encima} /></span>
      <span className="tarjeta-motion-cuerpo">
        <span className="tile-codigo">{r.categoria}{r.referencia && r.referencia !== '—' ? ` · ${r.referencia}` : ''}</span>
        <strong>{r.nombre}</strong>
        <span className="sub">{r.descripcion}</span>
        <span className={`chip ${tono}`}><span className="punto" />{texto}</span>
      </span>
    </button>
  );
}

function Detalle({ r, onVolver, onCambio }) {
  const [notas, setNotas] = useState(r.notas || '');
  const [aviso, setAviso] = useState('');
  const guardar = async (cambios) => {
    setAviso('');
    try { onCambio(await apiMotion.actualizar(r.id, cambios)); setAviso('Guardado'); } catch (e) { setAviso(e.message); }
  };
  return (
    <div className="motion-detalle entrada">
      <button className="btn-ghost chico volver-marcas" onClick={onVolver}><ArrowLeft size={15} /> Motion</button>
      <div className="motion-detalle-grilla">
        <div className="card motion-detalle-video"><VistaMotion recurso={r} controles /></div>
        <div className="motion-detalle-info">
          <header className="card">
            <span className="tile-codigo">{r.categoria}{r.referencia && r.referencia !== '—' ? ` · referencia: ${r.referencia}` : ''}</span>
            <h2>{r.nombre}</h2>
            <p className="sub">{r.descripcion}</p>
            <nav className="segmentos estados-motion">
              {ORDEN.map((k) => (
                <button key={k} className={r.estado === k ? 'activo' : ''} onClick={() => guardar({ estado: k })}>{ESTADOS[k][0]}</button>
              ))}
            </nav>
          </header>
          <section className="card motion-campos">
            <p><span className="etiqueta">Cuándo usarlo</span>{r.cuandoUsar}</p>
            {r.datos?.length > 0 && (
              <div><span className="etiqueta">Qué datos necesita</span><ul>{r.datos.map((d) => <li key={d}>{d}</li>)}</ul></div>
            )}
            <p><span className="etiqueta">Material real</span>{r.material}</p>
            <p><span className="etiqueta">Render</span>{r.render}</p>
            {r.codigo && <p><span className="etiqueta">Código</span><code>{r.codigo}</code>{r.composicion && <> · vista previa <code>{r.composicion}</code></>}</p>}
          </section>
          <section className="card motion-notas">
            <span className="etiqueta">Notas</span>
            <textarea rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Qué ajustar, en qué videos funcionó, etc." />
            <div className="pie-paso">
              {aviso && <span className="aviso">{aviso}</span>}
              <button className="btn chico" disabled={notas === (r.notas || '')} onClick={() => guardar({ notas })}><Save size={14} /> Guardar notas</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function Motion() {
  const [recursos, setRecursos] = useState(null);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [estilo, setEstilo] = useState(() => new URLSearchParams(location.search).get('estiloMotion') || 'todos');
  const [busqueda, setBusqueda] = useState('');
  const [elegido, setElegido] = useState(() => new URLSearchParams(location.search).get('recurso'));

  useEffect(() => { apiMotion.listar().then(setRecursos).catch((e) => setError(e.message)); }, []);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (elegido) p.set('recurso', elegido); else p.delete('recurso');
    if (estilo !== 'todos') p.set('estiloMotion', estilo); else p.delete('estiloMotion');
    history.replaceState(null, '', `?${p}`);
  }, [elegido, estilo]);

  if (error) return <div className="aviso-error">{error}</div>;
  if (!recursos) return <div className="cargando">Cargando recursos…</div>;
  const actual = recursos.find((r) => r.id === elegido);
  if (actual) {
    return <Detalle key={actual.id} r={actual} onVolver={() => setElegido(null)}
      onCambio={(nuevo) => setRecursos((l) => l.map((x) => (x.id === nuevo.id ? nuevo : x)))} />;
  }

  const texto = busqueda.trim().toLowerCase();
  const visibles = recursos
    .filter((r) => (filtro === 'todos' || r.estado === filtro) && (estilo === 'todos' || estiloDe(r) === estilo)
      && (!texto || `${r.nombre} ${r.categoria} ${r.descripcion} ${r.cuandoUsar}`.toLowerCase().includes(texto)))
    .sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
  const enEstilo = recursos.filter((r) => estilo === 'todos' || estiloDe(r) === estilo);
  const cuenta = (k) => enEstilo.filter((r) => r.estado === k).length;
  const estilos = [...new Set(recursos.map(estiloDe))];

  return (
    <div className="catalogo-motion">
      <div className="filtros-estilos">
        <nav className="segmentos" aria-label="Estilo">
          <button className={estilo === 'todos' ? 'activo' : ''} onClick={() => setEstilo('todos')}>Todos los estilos <span className="cuenta">{recursos.length}</span></button>
          {estilos.map((e) => (
            <button key={e} className={estilo === e ? 'activo' : ''} onClick={() => setEstilo(e)}>{e} <span className="cuenta">{recursos.filter((r) => estiloDe(r) === e).length}</span></button>
          ))}
        </nav>
      </div>
      <div className="filtros-estilos">
        <nav className="segmentos" aria-label="Estado">
          <button className={filtro === 'todos' ? 'activo' : ''} onClick={() => setFiltro('todos')}>Todos <span className="cuenta">{enEstilo.length}</span></button>
          {ORDEN.map((k) => (
            <button key={k} className={filtro === k ? 'activo' : ''} onClick={() => setFiltro(k)}>{ESTADOS[k][0]} <span className="cuenta">{cuenta(k)}</span></button>
          ))}
        </nav>
        <label className="buscar-estilo"><Search size={15} /><input type="search" placeholder="Buscar recurso" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></label>
      </div>
      <div className="grilla-motion">
        {visibles.map((r, i) => <Tarjeta key={r.id} r={r} i={i} onAbrir={() => setElegido(r.id)} />)}
        {!visibles.length && <p className="sub">No hay recursos con ese filtro.</p>}
      </div>
    </div>
  );
}
