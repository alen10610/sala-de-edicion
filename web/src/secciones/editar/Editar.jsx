import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Upload, Check, Sparkles, Send, Trash2, Inbox, Video } from 'lucide-react';
import { biblioteca, editar, motion as apiMotion, urlLogo, urlMiniaturaEstilo } from '../../api.js';
import { VistaMotion } from '../motion/Motion.jsx';
import { ElegirCamino, ElegirVideos, PasoVideo, PRESENTA } from './Camino.jsx';
import PasoRecursos from './PasoRecursos.jsx';
import PasoMotion from './PasoMotion.jsx';
import Indicaciones, { useIndicaciones } from './Indicaciones.jsx';
import { useBorrador, borrarBorrador } from './borrador.js';
import '../crudo/crudo.css';
import './editar.css';

// Cada estilo trae su formato (se cambia en Estilos → Ficha).
const formatoDe = (e) => e.formato || 'vertical';
const USO_PROPIO = new Set(['reels', 'carruseles']);
const FILTROS = [['todos', 'Todos'], ['vertical', 'Vertical'], ['horizontal', 'Horizontal'], ['carrusel', 'Carrusel']];
const ESTADO = { 'sin-asignar': ['Sin asignar', 'ambar'], 'en-edicion': ['En edición', 'azul'], editado: ['Editado', 'verde'] };

const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
const leerBase64 = (archivo) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = mal;
  r.readAsDataURL(archivo);
});

export function Paso({ n, titulo, hecho, children, extra }) {
  return (
    <section className={`card paso ${hecho ? 'hecho' : ''}`}>
      <header className="paso-cabecera">
        <span className="paso-numero">{hecho ? <Check size={15} strokeWidth={2.5} /> : n}</span>
        <h2>{titulo}</h2>
        {extra}
      </header>
      {children}
    </section>
  );
}

// ---------- 1. Guion ----------
function PasoGuion({ guiones, elegido, onElegir, onCreado, onBorrar, presenta, onPresenta }) {
  const sinAsignar = guiones.filter((g) => g.estado === 'sin-asignar');
  const [titulo, setTitulo] = useBorrador('tituloGuion', '');
  const [texto, setTexto] = useBorrador('textoGuion', '');
  const [modo, setModo] = useBorrador('modoGuion', sinAsignar.length && !texto ? 'bandeja' : 'cargar');
  const [archivo, setArchivo] = useState(null);
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const entrada = useRef(null);

  const guardar = async () => {
    setAviso(''); setGuardando(true);
    try {
      const datos = { titulo, texto };
      if (!texto.trim() && archivo) datos.archivo = { nombre: archivo.name, base64: await leerBase64(archivo) };
      const nuevo = await editar.crearGuion(datos);
      setTitulo(''); setTexto(''); setArchivo(null);
      onCreado(nuevo);
      setModo('bandeja');
    } catch (e) { setAviso(e.message); } finally { setGuardando(false); }
  };

  const actual = guiones.find((g) => g.id === elegido);
  return (
    <Paso n={1} titulo="Guion" hecho={Boolean(actual)} extra={
      <div className="segmentos">
        <button className={modo === 'cargar' ? 'activo' : ''} onClick={() => setModo('cargar')}>Escribir</button>
        <button className={modo === 'bandeja' ? 'activo' : ''} onClick={() => setModo('bandeja')}>Guardados · {sinAsignar.length}</button>
      </div>
    }>
      <div className="presenta" role="group" aria-label="Quién lo cuenta">
        {PRESENTA.map(([k, t, d]) => <button key={k} className={`pozo ${presenta === k ? 'elegida' : ''}`} aria-pressed={presenta === k} title={d} onClick={() => onPresenta(k)}>{t}</button>)}
      </div>
      <p className="ayuda-estilo">{PRESENTA.find(([k]) => k === presenta)[2]}</p>
      {modo === 'bandeja' && (
        <div className="lista-paso">
          {!sinAsignar.length && (
            <div className="vacio-paso">
              <Inbox size={22} strokeWidth={1.5} />
              <p>No tenés guiones guardados.</p>
              <button className="btn-ghost chico" onClick={() => setModo('cargar')}>Escribir un guion</button>
            </div>
          )}
          {sinAsignar.map((g) => (
            <button key={g.id} className={`fila pozo ${g.id === elegido ? 'elegida' : ''}`} onClick={() => onElegir(g.id === elegido ? null : g.id)}>
              <FileText size={17} strokeWidth={1.75} className="fila-icono" />
              <span className="fila-texto">
                <span className="fila-titulo">{g.titulo}</span>
                <span className="fila-sub">{g.autor} · {fecha(g.fecha)} · {g.texto.split(/\s+/).length} palabras</span>
              </span>
              {g.id === elegido && <Check size={17} className="fila-check" />}
            </button>
          ))}
          {actual && (
            <div className="guion-vista pozo">
              <div className="guion-vista-texto">{actual.texto}</div>
              <button className="btn-ghost chico peligro" onClick={() => onBorrar(actual.id)}><Trash2 size={14} /> Borrar guion</button>
            </div>
          )}
        </div>
      )}
      {modo === 'cargar' && (
        <div className="cargar-guion">
          <input type="text" placeholder="Título (ej.: Promo de verano)" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          <textarea rows={9} placeholder="Pegá o escribí el guion acá: es lo que se va a decir en el video…" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button
            className={`soltar pozo ${archivo ? 'con-archivo' : ''}`}
            onClick={() => entrada.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files[0]) setArchivo(e.dataTransfer.files[0]); }}
          >
            <Upload size={16} strokeWidth={1.75} />
            {archivo ? archivo.name : 'O subí el archivo (.docx, .txt, .md)'}
          </button>
          <input ref={entrada} type="file" accept=".docx,.txt,.md" hidden onChange={(e) => setArchivo(e.target.files[0] || null)} />
          <div className="pie-paso">
            {aviso && <span className="aviso">{aviso}</span>}
            <button className="btn chico" disabled={guardando || (!texto.trim() && !archivo)} onClick={guardar}>
              {guardando ? 'Guardando…' : 'Usar este guion'}
            </button>
          </div>
        </div>
      )}
    </Paso>
  );
}

// ---------- 2. Estilo ----------
// Subapartado "Estilos de motion": las familias del catálogo de Motion (Grano, Aberturas…). Se pueden elegir varias.
function EstilosMotion({ recursos, elegidos, onElegidos }) {
  const [encima, setEncima] = useState(null);
  const familias = useMemo(() => {
    const m = new Map();
    recursos.forEach((r) => { const k = r.estilo || 'General'; m.set(k, [...(m.get(k) || []), r]); });
    // Muestra: un recurso aprobado con vista, si hay.
    const orden = (r) => (r.estado === 'aprobado' ? 0 : r.estado === 'en-prueba' ? 1 : 2) + (r.tieneVista ? 0 : 3);
    return [...m.entries()].map(([nombre, lista]) => ({ nombre, lista, muestra: [...lista].sort((a, b) => orden(a) - orden(b))[0] }));
  }, [recursos]);
  const alternar = (n) => onElegidos(elegidos.includes(n) ? elegidos.filter((x) => x !== n) : [...elegidos, n]);
  return (
    <>
      <button className={`estilo-tile proponer pozo ${!elegidos.length ? 'elegida' : ''}`} onClick={() => onElegidos([])}>
        <Sparkles size={18} strokeWidth={1.75} />
        <span><strong>Que elija el editor</strong><br /><span className="fila-sub">Sin motion elegido. Podés elegir uno o varios.</span></span>
      </button>
      <div className="grilla-tiles">
        {familias.map((f) => {
          const aprobados = f.lista.filter((r) => r.estado === 'aprobado').length;
          return (
            <button key={f.nombre} className={`estilo-tile pozo motion-familia ${elegidos.includes(f.nombre) ? 'elegida' : ''}`} onClick={() => alternar(f.nombre)}
              onMouseEnter={() => setEncima(f.nombre)} onMouseLeave={() => setEncima(null)}>
              <span className="motion-familia-vista"><VistaMotion recurso={f.muestra} reproducir={encima === f.nombre} /></span>
              <span className="tile-texto">
                <span className="tile-codigo">{f.lista.length} recursos{aprobados ? ` · ${aprobados} aprobados` : ''}</span>
                <span className="tile-nombre">{f.nombre}</span>
              </span>
              {elegidos.includes(f.nombre) && <span className="tile-check"><Check size={14} strokeWidth={2.5} /></span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function PasoEstilo({ estilos, elegido, onElegir, recursosMotion, estilosMotion, onEstilosMotion }) {
  const [sub, setSub] = useBorrador('subEstilo', 'edicion');
  const [filtro, setFiltro] = useState('todos');
  const visibles = estilos.filter((e) => filtro === 'todos' || formatoDe(e) === filtro);
  const actual = estilos.find((e) => e.id === elegido);
  return (
    <Paso n={2} titulo="Estilo" hecho={Boolean(elegido || estilosMotion.length)} extra={sub === 'edicion' && (
      <div className="segmentos">
        {FILTROS.map(([k, v]) => <button key={k} className={k === filtro ? 'activo' : ''} onClick={() => setFiltro(k)}>{v}</button>)}
      </div>
    )}>
      <nav className="segmentos sub-estilo">
        <button className={sub === 'edicion' ? 'activo' : ''} onClick={() => setSub('edicion')}>Edición</button>
        <button className={sub === 'motion' ? 'activo' : ''} onClick={() => setSub('motion')}>Motion{estilosMotion.length ? ` · ${estilosMotion.length}` : ''}</button>
      </nav>
      <p className="ayuda-estilo">Alcanza con uno: un estilo de edición (video completo) o uno de motion (se arma con esos recursos). Si elegís motion, se usa sí o sí.</p>
      {sub === 'motion' && <div className="lista-paso"><EstilosMotion recursos={recursosMotion} elegidos={estilosMotion} onElegidos={onEstilosMotion} /></div>}
      {sub === 'edicion' && <div className="lista-paso">
        <button className={`estilo-tile proponer pozo ${elegido === 'proponer' ? 'elegida' : ''}`} onClick={() => onElegir(elegido === 'proponer' ? null : 'proponer')}>
          <Sparkles size={18} strokeWidth={1.75} />
          <span><strong>Que elija el editor</strong><br /><span className="fila-sub">El agente elige el estilo según el guion y la marca.</span></span>
        </button>
        <div className="grilla-tiles">
          {visibles.map((e) => (
            <button key={e.id} className={`estilo-tile pozo ${e.id === elegido ? 'elegida' : ''}`} onClick={() => onElegir(e.id === elegido ? null : e.id)} title={e.resumen}>
              <img src={urlMiniaturaEstilo(e.id)} alt="" loading="lazy" />
              <span className="tile-texto">
                <span className="tile-codigo">{e.familia === 'clientes' ? e.id : formatoDe(e)}{USO_PROPIO.has(e.familia) ? ' · uso propio' : ''}</span>
                <span className="tile-nombre">{e.nombre}</span>
              </span>
              {e.id === elegido && <span className="tile-check"><Check size={14} strokeWidth={2.5} /></span>}
            </button>
          ))}
        </div>
        {actual && <p className="resumen-elegido">{actual.resumen}</p>}
      </div>}
    </Paso>
  );
}

// ---------- 3. Marca ----------
// Sin marca: el video sale con los colores y las letras del ejemplo del estilo elegido.
const SIN_MARCA = { id: 'estilo', nombre: 'Sin marca', preferencias: {}, ficha: {} };
function PasoMarca({ marcas, reglas, elegido, onElegir }) {
  const actual = marcas.find((m) => m.id === elegido);
  const reglasMarca = (id) => reglas.filter((r) => r.activa && r.alcance.tipo === 'marca' && r.alcance.ref === id);
  return (
    <Paso n={3} titulo="Marca" hecho={Boolean(elegido)}>
      <div className="lista-paso">
        <button className={`fila pozo ${elegido === SIN_MARCA.id ? 'elegida' : ''}`} onClick={() => onElegir(elegido === SIN_MARCA.id && marcas.length ? null : SIN_MARCA.id)}>
          <span className="logo-marca inicial"><Sparkles size={16} /></span>
          <span className="fila-texto">
            <span className="fila-titulo">Sin marca</span>
            <span className="fila-sub">Usa los colores y las letras del ejemplo del estilo</span>
          </span>
          {elegido === SIN_MARCA.id && <Check size={17} className="fila-check" />}
        </button>
        {marcas.map((m) => (
          <button key={m.id} className={`fila pozo ${m.id === elegido ? 'elegida' : ''}`} onClick={() => onElegir(m.id === elegido ? null : m.id)}>
            {m.tieneLogo ? <img className="logo-marca" src={urlLogo(m.id)} alt="" /> : <span className="logo-marca inicial">{m.nombre[0]}</span>}
            <span className="fila-texto">
              <span className="fila-titulo">{m.nombre}</span>
              <span className="fila-sub">{m.ficha.rubro || 'Sin brand book todavía'}</span>
            </span>
            {m.id === elegido && <Check size={17} className="fila-check" />}
          </button>
        ))}
        {actual && (
          <div className="marca-resumen pozo">
            {actual.ficha.colores?.length > 0 && (
              <div className="muestras-color">
                {actual.ficha.colores.map((c) => <span key={c.hex + c.nombre} title={`${c.nombre} · ${c.hex}`} style={{ background: c.hex }} />)}
              </div>
            )}
            {actual.ficha.tipografias?.length > 0 && <p><span className="etiqueta">Tipografía</span>{actual.ficha.tipografias.map((t) => t.nombre).join(' · ')}</p>}
            {actual.ficha.tono && <p><span className="etiqueta">Tono</span>{actual.ficha.tono}</p>}
            {actual.preferencias?.estilos.length > 0 && <p><span className="etiqueta">Estilos aprobados</span>{actual.preferencias.estilos.join(' · ')}</p>}
            <p><span className="etiqueta">Reglas de la marca</span>
              {reglasMarca(actual.id).length
                ? reglasMarca(actual.id).map((r) => <span key={r.id} className="regla-marca">{r.texto}</span>)
                : 'Ninguna cargada todavía.'}
            </p>
          </div>
        )}
      </div>
    </Paso>
  );
}

// ---------- Crudo grabado (opcional) ----------
const USOS_CRUDO = [
  ['', 'Sin tomas mías', 'El video se arma con la voz, el avatar, los gráficos y el stock.'],
  ['partes', 'Sumar tomas mías', 'Tengo tomas filmadas que se intercalan con el resto del video.'],
];
function PasoCrudo({ uso, onUso, crudos, onCrudos }) {
  return (
    <section className={`card paso-crudo entrada ${uso && crudos.length ? 'hecho' : ''}`}>
      <header className="paso-cabecera">
        <span className="paso-numero">{uso && crudos.length ? <Check size={15} strokeWidth={2.5} /> : <Video size={14} />}</span>
        <h2>Tomas filmadas <span className="opcional">opcional</span></h2>
      </header>
      <div className="usos-crudo">
        {USOS_CRUDO.map(([k, titulo, detalle]) => (
          <button key={k || 'sin'} className={`fila pozo ${uso === k ? 'elegida' : ''}`} onClick={() => onUso(k)}>
            <span className="fila-texto"><span className="fila-titulo">{titulo}</span><span className="fila-sub">{detalle}</span></span>
            {uso === k && <Check size={17} className="fila-check" />}
          </button>
        ))}
      </div>
      {uso && (
        <div className="crudo-elegir">
          <ElegirVideos videos={crudos} onVideos={onCrudos} />
        </div>
      )}
    </section>
  );
}

// ---------- Pantalla ----------
export default function Editar({ onVerTablero }) {
  const [guiones, setGuiones] = useState(null);
  const [estilos, setEstilos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [reglas, setReglas] = useState([]);
  const [guion, setGuion] = useBorrador('guion', null);
  const [camino, setCamino] = useBorrador('camino', guion ? 'guion' : ''); // 'guion' (texto → avatar o motion) | 'video' (ya filmado)
  const [presenta, setPresenta] = useBorrador('presenta', '');
  const [video, setVideo] = useBorrador('video', { archivos: [], titulo: '', guion: '' });
  const esVideo = camino === 'video';
  const [estilo, setEstilo] = useBorrador('estilo', null);
  const [marcaElegida, setMarca] = useBorrador('marca', null);
  const [marcasListas, setMarcasListas] = useState(false);
  const [notas, setNotas] = useBorrador('notas', '');
  const [indicaciones, setIndicaciones] = useIndicaciones();
  const [recursosMotion, setRecursosMotion] = useState([]);
  const [estilosMotion, setEstilosMotion] = useBorrador('estilosMotion', []);
  const [usoCrudo, setUsoCrudo] = useBorrador('usoCrudo', '');
  const [crudos, setCrudos] = useBorrador('crudos', []);
  const [motion, setMotion] = useBorrador('motion', []);
  const [motionResto, setMotionResto] = useBorrador('motionResto', 'proponer');
  const [recursos, setRecursos] = useBorrador('recursos', {}); // avatar, stock y música solo para este video
  const [aviso, setAviso] = useState('');
  const [enviado, setEnviado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cargarGuiones = () => editar.guiones().then(setGuiones);
  useEffect(() => {
    cargarGuiones();
    biblioteca.estilos().then(setEstilos);
    biblioteca.marcas().then((m) => { setMarcas(m); setMarcasListas(true); });
    biblioteca.reglas().then((d) => setReglas(d.reglas));
    apiMotion.listar().then(setRecursosMotion).catch(() => setRecursosMotion([]));
    const t = setInterval(cargarGuiones, 8000); // los agentes pueden cargar guiones mientras la pantalla está abierta
    return () => clearInterval(t);
  }, []);

  // Si todavía no cargó ninguna marca, va directo con la del estilo.
  const marca = marcaElegida || (marcasListas && !marcas.length ? SIN_MARCA.id : null);

  const nombres = useMemo(() => ({
    guion: guiones?.find((g) => g.id === guion)?.titulo,
    estilo: estilo === 'proponer' ? 'Que elija el editor' : estilos.find((e) => e.id === estilo)?.nombre,
    marca: marca === SIN_MARCA.id ? 'Sin marca: la del estilo' : marcas.find((m) => m.id === marca)?.nombre,
  }), [guion, estilo, marca, guiones, estilos, marcas]);
  const faltaCrudo = Boolean(usoCrudo) && !crudos.length;
  const transcribiendo = indicaciones.some((m) => m.cargando);
  const hayEstilo = Boolean(estilo || estilosMotion.length);
  const listo = (esVideo ? video.archivos.length > 0 : guion && !faltaCrudo) && hayEstilo && marca && !transcribiendo;

  const mandar = async () => {
    setAviso(''); setEnviando(true);
    try {
      const r = await editar.mandar({ ...(esVideo ? { camino, crudos: video.archivos, tituloVideo: video.titulo, guionVideo: video.guion } : { guion, presenta: presenta || undefined, crudos: usoCrudo ? crudos : [], usoCrudo: usoCrudo || undefined }), estilo, marca, notas, motion, motionResto, estilosMotion, voz: recursos.voz || undefined, vozNota: recursos.voz ? recursos.vozNota || undefined : undefined, avatar: recursos.avatar || undefined, stock: recursos.stock, musica: recursos.musica || undefined, indicaciones: indicaciones.filter((m) => !m.cargando).map(({ texto, audio }) => ({ texto, audio })) });
      setEnviado({ ...nombres, ...(esVideo ? { guion: r.guion.titulo } : {}), crudo: !esVideo && usoCrudo ? crudos.length : 0 });
      window.dispatchEvent(new Event('sala:trabajo'));
      setGuion(null); setEstilo(null); setMarca(null); setNotas(''); setUsoCrudo(''); setCrudos([]); setMotion([]); setMotionResto('proponer'); setIndicaciones([]); setEstilosMotion([]); setRecursos({}); setVideo({ archivos: [], titulo: '', guion: '' }); setPresenta(''); setCamino('');
      await cargarGuiones();
      return r;
    } catch (e) { setAviso(e.message); } finally { setEnviando(false); }
  };

  const borrar = async (id) => {
    if (!confirm('¿Borrar este guion?')) return;
    await editar.borrarGuion(id);
    setGuion(null);
    cargarGuiones();
  };

  // Si el guion guardado en el borrador ya no está en la bandeja (lo mandó otro o se borró), se suelta.
  useEffect(() => {
    if (guiones && guion && !guiones.some((g) => g.id === guion && g.estado === 'sin-asignar')) { setGuion(null); setMotion([]); }
  }, [guiones, guion]);
  const hayBorrador = Boolean(guion || video.archivos.length || video.titulo || estilo || marcaElegida || estilosMotion.length || usoCrudo || motion.length || indicaciones.length
    || localStorage.getItem('sala-edicion:editar:textoGuion')?.length > 2);
  const empezarDeCero = () => {
    if (!confirm('¿Borrar todo lo cargado en Editar (guion, video, elecciones e indicaciones)?')) return;
    borrarBorrador();
    location.reload();
  };

  if (!guiones) return <div className="cargando">Cargando…</div>;
  const enCurso = guiones.filter((g) => g.estado !== 'sin-asignar');

  return (
    <div className="editar">
      <div className="pagina-titulo entrada">
        <div>
          <h1>Editar</h1>
          <p>Escribí un guion o subí tu video, elegí el estilo y la marca, y Claude lo edita.</p>
        </div>
        {hayBorrador && (
          <div className="borrador-editar">
            <span className="fila-sub">Lo que cargás queda guardado aunque vayas a otra sección.</span>
            <button className="btn-ghost chico" onClick={empezarDeCero}><Trash2 size={14} /> Empezar de cero</button>
          </div>
        )}
      </div>

      {enviado && (
        <div className="card enviado entrada">
          <Check size={18} strokeWidth={2.25} />
          <span><strong>{enviado.guion}</strong> se mandó a edición · {enviado.estilo} · {enviado.marca}{enviado.crudo ? ` · con ${enviado.crudo} ${enviado.crudo === 1 ? 'toma tuya' : 'tomas tuyas'}` : ''}. Claude empieza solo: mirá el avance en «Cola del editor». Cuando esté listo aparece en Revisar.</span>
          <button className="btn-ghost chico" onClick={() => setEnviado(null)}>Listo</button>
        </div>
      )}

      <ElegirCamino camino={camino} onCamino={setCamino} />

      {camino && <>
      <div className="pasos">
        {esVideo ? <PasoVideo video={video} onVideo={setVideo} /> : <PasoGuion presenta={presenta} onPresenta={setPresenta} guiones={guiones} elegido={guion} onElegir={(id) => { setGuion(id); setMotion([]); }} onCreado={(g) => { setGuiones((l) => [g, ...l]); setGuion(g.id); }} onBorrar={borrar} />}
        <PasoEstilo estilos={estilos} elegido={estilo} onElegir={setEstilo} recursosMotion={recursosMotion} estilosMotion={estilosMotion} onEstilosMotion={setEstilosMotion} />
        <PasoMarca marcas={marcas} reglas={reglas} elegido={marca} onElegir={(id) => { if (id !== marca) setRecursos({}); setMarca(id); }} />
      </div>

      <PasoRecursos marca={marca === SIN_MARCA.id ? SIN_MARCA : marcas.find((m) => m.id === marca)} valor={recursos} onValor={setRecursos} filmado={esVideo} sinAvatar={presenta === 'motion'} />

      <Indicaciones lista={indicaciones} onLista={setIndicaciones} />

      {(!esVideo || video.guion.trim()) && <PasoMotion textoGuion={esVideo ? video.guion : guiones.find((g) => g.id === guion)?.texto || ''} asignados={motion} onAsignados={setMotion} resto={motionResto} onResto={setMotionResto} />}

      {!esVideo && <PasoCrudo uso={usoCrudo} onUso={(k) => { setUsoCrudo(k); if (!k) setCrudos([]); }} crudos={crudos} onCrudos={setCrudos} />}

      <div className="card mandar entrada" style={{ '--retraso': '120ms' }}>
        <div className="mandar-resumen">
          {esVideo
            ? <span className={`chip ${video.archivos.length ? 'azul' : ''}`}><span className="punto" />{video.archivos.length ? `Mi video: ${video.titulo || video.archivos[0].split('/').pop()}` : 'Falta elegir tu video'}</span>
            : <span className={`chip ${guion ? 'azul' : ''}`}><span className="punto" />{nombres.guion || 'Falta el guion'}</span>}
          {!esVideo && presenta && <span className="chip azul"><span className="punto" />{PRESENTA.find(([k]) => k === presenta)[1]}</span>}
          {(estilo || !estilosMotion.length) && <span className={`chip ${estilo ? 'azul' : ''}`}><span className="punto" />{nombres.estilo || 'Falta el estilo'}</span>}
          <span className={`chip ${marca ? 'azul' : ''}`}><span className="punto" />{nombres.marca || 'Falta la marca'}</span>
          {estilosMotion.length > 0 && <span className="chip azul"><span className="punto" />Motion: {estilosMotion.join(' · ')}</span>}
          {motion.length > 0 && <span className="chip azul"><span className="punto" />{motion.length} {motion.length === 1 ? 'frase' : 'frases'} con motion</span>}
          {!esVideo && usoCrudo && <span className={`chip ${crudos.length ? 'azul' : ''}`}><span className="punto" />{crudos.length ? `${crudos.length} ${crudos.length === 1 ? 'toma tuya' : 'tomas tuyas'}` : 'Falta elegir las tomas'}</span>}
          {(recursos.voz || recursos.avatar || recursos.stock || recursos.musica) && <span className="chip azul"><span className="punto" />{[recursos.voz && 'voz', recursos.avatar && 'avatar', recursos.stock && 'stock', recursos.musica && 'música'].filter(Boolean).join(', ')} de este video</span>}
          {indicaciones.length > 0 && <span className="chip azul"><span className="punto" />{indicaciones.length} {indicaciones.length === 1 ? 'indicación' : 'indicaciones'}</span>}
        </div>
        <div className="mandar-accion">
          {aviso && <span className="aviso">{aviso}</span>}
          <button className="btn" disabled={!listo || enviando} onClick={mandar}><Send size={16} strokeWidth={2} />{enviando ? 'Mandando…' : 'Mandar a edición'}</button>
        </div>
      </div>

      </>}

      {enCurso.length > 0 && (
        <section className="en-curso">
          <h3>Mandados a edición</h3>
          <div className="card lista-en-curso">
            {enCurso.slice(0, 12).map((g) => {
              const [texto, tono] = ESTADO[g.estado];
              return (
                <div key={g.id} className="fila-en-curso">
                  <span className="fila-titulo">{g.titulo}</span>
                  <span className="fila-sub">
                    {estilos.find((e) => e.id === g.edicion?.estilo)?.nombre || (g.edicion?.estilo === 'proponer' ? 'Elige el editor' : g.edicion?.estilo === 'motion' ? `Motion: ${(g.edicion?.estilosMotion || []).join(' · ')}` : '—')}
                    {' · '}{(g.edicion?.marca === SIN_MARCA.id ? 'Sin marca' : marcas.find((m) => m.id === g.edicion?.marca)?.nombre) || '—'} · {fecha(g.edicion?.fecha || g.fecha)}
                  </span>
                  <span className={`chip ${tono}`}><span className="punto" />{texto}</span>
                  {g.estado === 'editado' && <button className="btn-ghost chico" onClick={() => onVerTablero(g.edicion?.proyecto)}>Ver</button>}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
