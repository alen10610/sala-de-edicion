import React, { useEffect, useState } from 'react';
import { ArrowLeft, FileText, SlidersHorizontal, Wrench, ScrollText, Film, Save, Search, Plus, Lock } from 'lucide-react';
import { biblioteca, urlMiniaturaEstilo } from '../../api.js';
import Configuracion from './Configuracion.jsx';
import Herramientas from './Herramientas.jsx';
import ReglasEstilo from './ReglasEstilo.jsx';
import Muestras from './Muestras.jsx';
import Duplicar from './Duplicar.jsx';
import '../marcas/marcas.css';
import './estilos.css';

export const FAMILIAS = { propios: 'Mis estilos', clientes: 'Clientes (SIMS)', reels: 'Marca personal', carruseles: 'Carruseles', instructivos: 'Instructivos', 'otros-clientes': 'Otros clientes' };
export const FORMATOS = { vertical: 'Vertical 9:16', horizontal: 'Horizontal 16:9', carrusel: 'Carrusel', cuadrado: 'Cuadrado 1:1' };
export const codigoEstilo = (e) => (e.familia === 'clientes' ? `${e.id} · ` : '');

// Catálogo único de estilos + página "Editar estilo" (ficha, configuración, herramientas, reglas y muestras).
export default function Estilos({ onCrear }) {
  const [estilos, setEstilos] = useState(null);
  const [catalogo, setCatalogo] = useState([]);
  const [reglas, setReglas] = useState([]);
  const [familia, setFamilia] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [elegido, setElegido] = useState(() => new URLSearchParams(location.search).get('estilo'));
  const [pestana, setPestana] = useState(() => new URLSearchParams(location.search).get('pestana') || 'ficha');

  useEffect(() => {
    biblioteca.estilos().then(setEstilos);
    biblioteca.herramientas().then(setCatalogo);
    biblioteca.reglas().then((d) => setReglas(d.reglas));
  }, []);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (elegido) p.set('estilo', elegido); else p.delete('estilo');
    p.delete('pestana'); // la pestaña pedida por enlace se usa una vez
    history.replaceState(null, '', `?${p}`);
  }, [elegido]);

  if (!estilos) return <div className="cargando">Cargando estilos…</div>;
  const estilo = estilos.find((e) => e.id === elegido);
  const reemplazar = (nuevo) => setEstilos((es) => es.map((e) => (e.id === nuevo.id ? nuevo : e)));
  const reglasDe = (id) => reglas.filter((r) => r.activa && r.alcance.tipo === 'estilo' && r.alcance.ref === id).length;
  const nombreHerramienta = (id) => catalogo.find((h) => h.id === id)?.nombre || id;

  if (estilo) {
    const pestanas = [
      ['ficha', 'Ficha', FileText],
      ...(estilo.parametros ? [['configuracion', 'Configuración', SlidersHorizontal]] : []),
      ['herramientas', 'Herramientas', Wrench],
      ['reglas', 'Reglas del estilo', ScrollText],
      ['muestras', 'Muestras', Film],
    ];
    const activa = pestanas.some(([id]) => id === pestana) ? pestana : 'ficha';
    return (
      <div className="marca-detalle entrada">
        <button className="btn-ghost chico volver-marcas" onClick={() => setElegido(null)}><ArrowLeft size={15} /> Estilos</button>
        <header className="card estilo-cabecera">
          <img src={urlMiniaturaEstilo(estilo.id)} alt="" />
          <div className="marca-cabecera-texto">
            <h2>{codigoEstilo(estilo)}{estilo.nombre}</h2>
            <p>{estilo.resumen}</p>
          </div>
          <div className="marca-cabecera-chips">
            <span className="chip azul"><span className="punto" />{FAMILIAS[estilo.familia]}</span>
            <span className="chip"><span className="punto" />{FORMATOS[estilo.formato]}</span>
            <span className="chip"><span className="punto" />{reglasDe(estilo.id)} {reglasDe(estilo.id) === 1 ? 'regla' : 'reglas'}</span>
          </div>
          {estilo.herramientas.length > 0 && (
            <div className="estilo-cabecera-herramientas">
              {estilo.herramientas.map((h) => <span key={h.id} className="etiqueta-herramienta" title={h.uso}>{nombreHerramienta(h.id)}</span>)}
            </div>
          )}
        </header>

        <Duplicar key={`dup-${estilo.id}`} estilo={estilo} onListo={(copia) => { setEstilos((es) => [copia, ...es]); biblioteca.reglas().then((d) => setReglas(d.reglas)); setElegido(copia.id); setPestana('ficha'); }} />

        <nav className="segmentos pestanas-marca">
          {pestanas.map(([id, texto, Icono]) => (
            <button key={id} className={activa === id ? 'activo' : ''} onClick={() => setPestana(id)}><Icono size={14} strokeWidth={1.9} /> {texto}</button>
          ))}
        </nav>

        {activa === 'ficha' && <Ficha key={estilo.id} estilo={estilo} onCambio={reemplazar} />}
        {activa === 'configuracion' && <Configuracion key={estilo.id} estilo={estilo} onCambio={reemplazar} />}
        {activa === 'herramientas' && <Herramientas key={estilo.id} estilo={estilo} catalogo={catalogo} onCambio={reemplazar} />}
        {activa === 'reglas' && <ReglasEstilo estilo={estilo} reglas={reglas} onReglas={setReglas} />}
        {activa === 'muestras' && <Muestras key={estilo.id} estilo={estilo} onCambio={reemplazar} />}
      </div>
    );
  }

  const texto = busqueda.trim().toLowerCase();
  const visibles = estilos.filter((e) => (familia === 'todos' || e.familia === familia)
    && (!texto || `${e.id} ${e.nombre} ${e.resumen}`.toLowerCase().includes(texto)));
  const cuenta = (f) => estilos.filter((e) => e.familia === f).length;

  return (
    <div className="catalogo-estilos">
      <div className="filtros-estilos">
        <nav className="segmentos">
          <button className={familia === 'todos' ? 'activo' : ''} onClick={() => setFamilia('todos')}>Todos <span className="cuenta">{estilos.length}</span></button>
          {Object.entries(FAMILIAS).filter(([k]) => cuenta(k) > 0).map(([k, v]) => (
            <button key={k} className={k === familia ? 'activo' : ''} onClick={() => setFamilia(k)}>{v} <span className="cuenta">{cuenta(k)}</span></button>
          ))}
        </nav>
        <label className="buscar-estilo"><Search size={15} /><input type="search" placeholder="Buscar estilo" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></label>
        <button className="btn chico" onClick={onCrear}><Plus size={14} /> Crear estilo</button>
      </div>
      <div className="grilla-estilos-panel">
        {visibles.map((e, i) => (
          <button key={e.id} className="card tarjeta-estilo-panel entrada" style={{ '--retraso': `${Math.min(i, 12) * 30}ms` }} onClick={() => { setElegido(e.id); setPestana('ficha'); }}>
            <span className={`marco-miniatura ${e.formato}`}><img src={urlMiniaturaEstilo(e.id)} alt="" loading="lazy" /></span>
            <span className="tarjeta-estilo-cuerpo">
              <span className="tile-codigo">{e.original && <Lock size={11} aria-label="Original" />}{e.familia === 'clientes' ? e.id : FAMILIAS[e.familia]} · {FORMATOS[e.formato]}</span>
              <strong>{e.nombre}</strong>
              <span className="sub">{e.resumen}</span>
              <span className="tarjeta-estilo-herramientas">
                {e.herramientas.slice(0, 4).map((h) => <span key={h.id} className="etiqueta-herramienta">{nombreHerramienta(h.id)}</span>)}
                {e.herramientas.length > 4 && <span className="etiqueta-herramienta">+{e.herramientas.length - 4}</span>}
              </span>
            </span>
          </button>
        ))}
        {!visibles.length && <p className="sub">No hay estilos con “{busqueda}”.</p>}
      </div>
    </div>
  );
}

// Datos del estilo (nombre, resumen, formato) + la ficha .md que lee Claude.
function Ficha({ estilo, onCambio }) {
  const [nombre, setNombre] = useState(estilo.nombre);
  const [resumen, setResumen] = useState(estilo.resumen);
  const [formato, setFormato] = useState(estilo.formato);
  const [ficha, setFicha] = useState(estilo.ficha ?? '');
  const [aviso, setAviso] = useState({});
  const fijo = estilo.original;
  const datosCambiados = nombre !== estilo.nombre || resumen !== estilo.resumen || formato !== estilo.formato;

  const guardarDatos = async () => {
    try { onCambio(await biblioteca.actualizarEstilo(estilo.id, { nombre, resumen, formato })); setAviso({ datos: 'Guardado.' }); }
    catch (e) { setAviso({ datos: e.message }); }
  };
  const guardarFicha = async () => {
    try { onCambio(await biblioteca.guardarFichaEstilo(estilo.id, ficha)); setAviso({ ficha: 'Guardado.' }); }
    catch (e) { setAviso({ ficha: e.message }); }
  };
  const Aviso = ({ k }) => (aviso[k] ? <span className={aviso[k] === 'Guardado.' ? 'ok-chico' : 'aviso'}>{aviso[k]}</span> : null);

  return (
    <div className="pestana-estilo">
      <section className="card bloque-marca">
        <h3>Datos del estilo</h3>
        <div className="dos-campos">
          <label>Nombre<input type="text" value={nombre} readOnly={fijo} onChange={(e) => setNombre(e.target.value)} /></label>
          <label>Formato
            <select value={formato} disabled={fijo} onChange={(e) => setFormato(e.target.value)}>
              {Object.entries(FORMATOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        <label>Resumen (lo que se ve en el catálogo y en Editar)<textarea rows={2} value={resumen} readOnly={fijo} onChange={(e) => setResumen(e.target.value)} /></label>
        {!fijo && <div className="pie-bloque">
          <Aviso k="datos" />
          <button className="btn chico" disabled={!datosCambiados || !nombre.trim()} onClick={guardarDatos}><Save size={15} /> Guardar datos</button>
        </div>}
      </section>

      <section className="card bloque-marca">
        <h3>Ficha del estilo</h3>
        {estilo.ficha != null
          ? (
            <>
              <p className="sub">Es la misma que lee el editor: cómo se arma, medidas, ritmo, qué evitar. {!fijo && <>Vive en <code>{estilo.rutaFicha}</code> (antes de guardar se hace una copia).</>}</p>
              <textarea className="texto-codigo alta" value={ficha} readOnly={fijo} onChange={(e) => setFicha(e.target.value)} />
              {!fijo && <div className="pie-bloque">
                <Aviso k="ficha" />
                <button className="btn chico" disabled={ficha === estilo.ficha} onClick={guardarFicha}><Save size={15} /> Guardar ficha</button>
              </div>}
            </>
          )
          : (
            <p className="sub">
              {estilo.parametros
                ? 'Este estilo no tiene ficha aparte: sus pasos están en EDICION CLOUDE/CLAUDE.md y sus medidas en la pestaña Configuración.'
                : 'Este estilo no tiene ficha aparte: sus pasos están en EDICION CLOUDE/CLAUDE.md (sección Carruseles).'}
            </p>
          )}
      </section>
    </div>
  );
}
