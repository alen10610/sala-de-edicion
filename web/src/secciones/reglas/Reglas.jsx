import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Check, X, ArrowRight, Inbox } from 'lucide-react';
import { biblioteca, formatoTiempo } from '../../api.js';
import { SelectorAlcance } from '../biblioteca/comunes.jsx';
import '../marcas/marcas.css';
import ModoDesarrollador, { useDesarrollador } from './ModoDesarrollador.jsx';
import './reglas.css';

// Reglas que valen para todas las ediciones (o para todo un tipo de trabajo).
// Las de cada marca y cada estilo se cargan en su propia pantalla; acá solo se listan con un acceso.
const ALCANCES = [['general', 'Todo'], ['clientes', 'Clientes'], ['reels', 'Reels (marca personal)'], ['carruseles', 'Carruseles']];
const NOMBRE_ALCANCE = Object.fromEntries(ALCANCES);
const TEMAS = [['audio', 'Voz y audio'], ['imagen', 'Imagen y color'], ['textos', 'Textos y subtítulos'], ['animacion', 'Animación y ritmo'], ['contenido', 'Contenido y guion'], ['entrega', 'Revisión y entrega']];
const NOMBRE_TEMA = Object.fromEntries(TEMAS);
// Un tema desconocido va a «Otras»: ninguna regla queda escondida.
const temaDe = (r) => (r.tema === 'texto' ? 'textos' : NOMBRE_TEMA[r.tema] ? r.tema : '');
const hoy = () => new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric', year: 'numeric' });

function FilaRegla({ r, onCambio, bloqueada }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(r.texto);
  const [alcance, setAlcance] = useState(r.alcance.tipo);
  const [tema, setTema] = useState(temaDe(r));
  const guardar = async () => { onCambio(await biblioteca.actualizarRegla(r.id, { texto, alcance: { tipo: alcance }, tema })); setEditando(false); };
  const alternar = async () => onCambio(await biblioteca.actualizarRegla(r.id, { activa: !r.activa }));
  const borrar = async () => { if (confirm('¿Borrar esta regla? Se puede recuperar desde Versiones → Reglas.')) onCambio(await biblioteca.borrarRegla(r.id)); };

  if (editando && !bloqueada) {
    return (
      <div className="fila-regla editando">
        <textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <div className="pie-bloque">
          <select value={alcance} onChange={(e) => setAlcance(e.target.value)}>{ALCANCES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select value={tema} onChange={(e) => setTema(e.target.value)}><option value="">Sin tema</option>{TEMAS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <span className="espacio" />
          <button className="btn-ghost chico" onClick={() => { setEditando(false); setTexto(r.texto); setAlcance(r.alcance.tipo); setTema(r.tema || ''); }}><X size={15} /> Cancelar</button>
          <button className="btn chico" disabled={!texto.trim()} onClick={guardar}><Check size={15} /> Guardar</button>
        </div>
      </div>
    );
  }
  return (
    <div className={`fila-regla ${r.activa ? '' : 'apagada'}`}>
      <label className="interruptor-panel" title={bloqueada ? 'Bloqueada: activá el modo desarrollador para cambiarla' : r.activa ? 'Activa' : 'Apagada'}>
        <input type="checkbox" disabled={bloqueada} aria-label={r.texto} checked={r.activa} onChange={alternar} /><span />
      </label>
      <span className="fila-texto">
        <span className="regla-texto">{r.texto}</span>
        <span className="fila-sub">{NOMBRE_ALCANCE[r.alcance.tipo]}{r.origen ? ` · ${r.origen}` : ''}</span>
      </span>
      {!bloqueada && <button className="quitar-chico" onClick={() => setEditando(true)} aria-label="Editar regla"><Pencil size={14} /></button>}
      {!bloqueada && <button className="quitar-chico" onClick={borrar} aria-label="Borrar regla"><Trash2 size={14} /></button>}
    </div>
  );
}

// Comentario de una revisión marcado "que sea regla": se acepta (eligiendo a qué aplica) o se descarta.
function Propuesta({ p, marcas, estilos, onListo, bloqueada }) {
  const [texto, setTexto] = useState(p.texto);
  const [alcance, setAlcance] = useState({ tipo: 'general' });
  const [aviso, setAviso] = useState('');
  const aceptar = async () => {
    try { await biblioteca.crearRegla({ texto, alcance, origen: `Comentario en ${p.piezaNombre} · ${hoy()}`, origenComentario: p.id }); onListo(); }
    catch (e) { setAviso(e.message); }
  };
  const descartar = async () => { await biblioteca.descartarPropuesta(p.id); onListo(); };
  return (
    <div className="pozo propuesta-panel">
      <span className="fila-sub">{p.tipo === 'bien' ? '✓ Conservar' : '✗ Corregir'} · {p.piezaNombre} · v{p.version} · {formatoTiempo(p.desde)}</span>
      <textarea rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="pie-bloque">
        <SelectorAlcance valor={alcance} onChange={setAlcance} marcas={marcas} estilos={estilos} />
        <span className="espacio" />
        {aviso && <span className="aviso">{aviso}</span>}
        <button className="btn-ghost chico" onClick={descartar}>Descartar</button>
        <button className="btn chico" disabled={bloqueada} title={bloqueada ? 'Activá el modo desarrollador para sumarla' : undefined} onClick={aceptar}><Check size={15} /> Aceptar como regla</button>
      </div>
    </div>
  );
}

export default function Reglas() {
  const [datos, setDatos] = useState(null);
  const [propuestas, setPropuestas] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [estilos, setEstilos] = useState([]);
  const [filtro, setFiltro] = useState('todas');
  const [texto, setTexto] = useState('');
  const [alcance, setAlcance] = useState('general');
  const [tema, setTema] = useState('');
  const [origen, setOrigen] = useState('');
  const [aviso, setAviso] = useState('');
  const [desarrollador, setDesarrollador] = useDesarrollador();

  const cargar = () => { biblioteca.reglas().then(setDatos); biblioteca.propuestas().then(setPropuestas); };
  useEffect(() => { cargar(); biblioteca.marcas().then(setMarcas); biblioteca.estilos().then(setEstilos); }, []);
  if (!datos) return <div className="cargando">Cargando reglas…</div>;

  const generales = datos.reglas.filter((r) => NOMBRE_ALCANCE[r.alcance.tipo]);
  const visibles = generales.filter((r) => filtro === 'todas' || r.alcance.tipo === filtro);
  const crear = async () => {
    setAviso('');
    try {
      setDatos(await biblioteca.crearRegla({ texto, alcance: { tipo: alcance }, tema, origen: `${origen.trim() || 'Cargada a mano'} · ${hoy()}` }));
      setTexto(''); setOrigen('');
    } catch (e) { setAviso(e.message); }
  };
  const grupos = [...TEMAS, ['', 'Otras']].map(([k, v]) => ({ k, v, reglas: visibles.filter((r) => temaDe(r) === k) })).filter((g) => g.reglas.length);
  const cuenta = (tipo) => datos.reglas.filter((r) => r.activa && r.alcance.tipo === tipo && r.alcance.ref);
  const porRef = (tipo, id) => cuenta(tipo).filter((r) => r.alcance.ref === id).length;
  const marcasConReglas = marcas.filter((m) => porRef('marca', m.id));
  const estilosConReglas = estilos.filter((e) => porRef('estilo', e.id));

  return (
    <div className="reglas-panel entrada">
      <ModoDesarrollador activo={desarrollador} onCambio={setDesarrollador} />
      {propuestas.length > 0 && (
        <section className="card bloque-marca">
          <h3><Inbox size={17} /> Propuestas desde tus comentarios <span className="contador-chico">{propuestas.length}</span></h3>
          <p className="sub">Comentarios de revisiones marcados como “que sea regla”. Elegí a qué aplican: todo, un tipo, una marca o un estilo.</p>
          {propuestas.map((p) => <Propuesta key={p.id} p={p} marcas={marcas} estilos={estilos} onListo={cargar} bloqueada={!desarrollador} />)}
        </section>
      )}

      {desarrollador && <section className="card bloque-marca">
        <h3>Nueva regla general</h3>
        <p className="sub">Para cosas que valen en toda edición: tonos de voz, volúmenes, errores a evitar. Si es de un cliente, cargala en su marca; si es de un estilo, en el estilo.</p>
        <textarea rows={3} placeholder="Ej.: La música nunca entra antes del segundo 2." value={texto} onChange={(e) => setTexto(e.target.value)} />
        <div className="pie-bloque">
          <label className="campo-linea">Aplica a
            <select value={alcance} onChange={(e) => setAlcance(e.target.value)}>{ALCANCES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label className="campo-linea">Tema
            <select value={tema} onChange={(e) => setTema(e.target.value)}><option value="">Sin tema</option>{TEMAS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <input type="text" className="origen" placeholder="De dónde sale (opcional)" value={origen} onChange={(e) => setOrigen(e.target.value)} />
          {aviso && <span className="aviso">{aviso}</span>}
          <button className="btn chico" disabled={!texto.trim()} onClick={crear}><Plus size={15} /> Agregar regla</button>
        </div>
      </section>}

      <div className="filtros-reglas">
        <nav className="segmentos">
          <button className={filtro === 'todas' ? 'activo' : ''} onClick={() => setFiltro('todas')}>Todas <span className="cuenta">{generales.length}</span></button>
          {ALCANCES.map(([k, v]) => (
            <button key={k} className={filtro === k ? 'activo' : ''} onClick={() => setFiltro(k)}>{v} <span className="cuenta">{generales.filter((r) => r.alcance.tipo === k).length}</span></button>
          ))}
        </nav>
        <span className="sub">Si dos reglas chocan, manda la más específica: marca › estilo › tipo › todo.</span>
      </div>

      {grupos.map((g) => (
        <section key={g.k} className="card bloque-marca">
          <h3>{g.v} <span className="contador-chico">{g.reglas.filter((r) => r.activa).length}</span></h3>
          <div>{g.reglas.map((r) => <FilaRegla key={r.id + r.texto + r.activa + (r.tema || '') + r.alcance.tipo} r={r} onCambio={setDatos} bloqueada={!desarrollador} />)}</div>
        </section>
      ))}
      {!grupos.length && <p className="sub">No hay reglas para este tipo.</p>}

      <section className="card bloque-marca">
        <h3>Reglas de marcas y estilos</h3>
        <p className="sub">Se cargan y se editan en la pantalla de cada marca o estilo. Mandan sobre las de arriba.</p>
        <div className="accesos-reglas">
          {marcasConReglas.map((m) => (
            <a key={m.id} className="pozo fila-check" href={`?vista=marcas&marca=${m.id}&pestana=reglas`}>
              <span className="fila-texto"><span className="fila-titulo">{m.nombre}</span><span className="fila-sub">Marca · {porRef('marca', m.id)} {porRef('marca', m.id) === 1 ? 'regla' : 'reglas'}</span></span>
              <ArrowRight size={15} className="fila-check-icono" />
            </a>
          ))}
          {estilosConReglas.map((e) => (
            <a key={e.id} className="pozo fila-check" href={`?vista=estilos&estilo=${e.id}&pestana=reglas`}>
              <span className="fila-texto"><span className="fila-titulo">{e.familia === 'clientes' ? `${e.id} · ` : ''}{e.nombre}</span><span className="fila-sub">Estilo · {porRef('estilo', e.id)} {porRef('estilo', e.id) === 1 ? 'regla' : 'reglas'}</span></span>
              <ArrowRight size={15} className="fila-check-icono" />
            </a>
          ))}
          {!marcasConReglas.length && !estilosConReglas.length && <span className="sub">Ninguna marca ni estilo tiene reglas propias todavía.</span>}
        </div>
      </section>
    </div>
  );
}
