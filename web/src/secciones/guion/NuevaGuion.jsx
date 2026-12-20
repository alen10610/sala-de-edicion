import React, { useEffect, useRef, useState } from 'react';
import { biblioteca, guion, urlMiniaturaArchivo } from '../../api.js';
import ExploradorArchivos from '../crudo/ExploradorArchivos.jsx';
import { carpetas } from '../../carpetas.js';
import '../crudo/crudo.css';
import './guion.css';
import { esLinkDrive, LinkDrive, nombreStock } from '../../drive.jsx';

const ESTRUCTURAS = [
  ['proponer', 'Que Claude elija'],
  ['CAPTA', 'CAPTA'],
  ['Caso 2A', 'Caso 2A'],
  ['PAS', 'PAS (problema, agitación, solución)'],
];
const nombreEstilo = (e) => (e.familia === 'clientes' ? `${e.id} · ${e.nombre}` : e.nombre);
const PIEZA_VACIA = { titulo: '', guion: '', estilo: 'set' };

function Voces({ voces, valor, onChange }) {
  const audio = useRef(null);
  const [sonando, setSonando] = useState(null);
  const escuchar = (v) => {
    audio.current?.pause();
    if (sonando === v.id) return setSonando(null);
    audio.current = new Audio(v.muestra);
    audio.current.onended = () => setSonando(null);
    audio.current.play();
    setSonando(v.id);
  };
  useEffect(() => () => audio.current?.pause(), []);
  const [busca, setBusca] = useState('');
  const visibles = voces.filter((v) => coincide(v, busca));
  return (
    <>
      <input className="buscador" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar voz (nombre, hombre, mujer, cálida…)" />
      <div className="lista-voces">
        <button className={`voz ${valor === 'proponer' ? 'activo' : ''}`} onClick={() => onChange('proponer')}>
          <span className="voz-nombre">Que Claude elija</span>
        </button>
        {GRUPOS_VOZ.map(([grupo, titulo]) => {
          const lista = visibles.filter((v) => (v.grupo || 'mias') === grupo);
          if (!lista.length) return null;
          return (
            <React.Fragment key={grupo}>
              <div className="titulo-grupo">{titulo} <span>{lista.length}</span></div>
              {lista.map((v) => (
                <div key={v.id} className={`voz ${valor === v.id ? 'activo' : ''}`} onClick={() => onChange(v.id)} role="button">
                  <div>
                    <span className="voz-nombre">{v.nombre}</span>
                    <span className="voz-desc">{v.uso || v.descripcion}</span>
                  </div>
                  {v.muestra && (
                    <button className="escuchar" onClick={(e) => { e.stopPropagation(); escuchar(v); }}>{sonando === v.id ? '■' : '▶'}</button>
                  )}
                </div>
              ))}
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
}

const GRUPOS_VOZ = [['uso', 'En uso'], ['mias', 'Mías'], ['biblioteca', 'Biblioteca (argentinas)']];
const GRUPOS_AVATAR = [['uso', 'En uso'], ['favoritos', 'Favoritos de HeyGen'], ['mios', 'Míos']];
const sinAcentos = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const coincide = (x, busca) => !busca || sinAcentos([x.nombre, x.uso, x.descripcion, x.genero, x.tipo].join(' ')).includes(sinAcentos(busca));

function Avatares({ avatares, valor, onChange, onCatalogo }) {
  const [busca, setBusca] = useState('');
  const [agregando, setAgregando] = useState(false);
  const [enlace, setEnlace] = useState('');
  const [nombre, setNombre] = useState('');
  const [aviso, setAviso] = useState('');
  const visibles = avatares.filter((a) => coincide(a, busca));

  const agregar = async () => {
    try {
      const datos = await guion.agregarAvatar(enlace, nombre);
      onCatalogo(datos); setEnlace(''); setNombre(''); setAgregando(false); setAviso('');
    } catch (e) { setAviso(e.message); }
  };
  const quitar = async (a) => {
    if (!confirm(`¿Quitar "${a.nombre}" de tus favoritos de la app?`)) return;
    onCatalogo(await guion.quitarAvatar(a.id));
  };

  return (
    <>
      <div className="fila-buscador">
        <input className="buscador" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar avatar" />
        <button className="agregar" onClick={() => setAgregando(!agregando)}>{agregando ? 'Cancelar' : '+ Favorito de HeyGen'}</button>
      </div>
      {agregando && (
        <div className="agregar-avatar">
          <input value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="Pegá el link o el ID del look de HeyGen" />
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre (ej.: Rose parada en interior)" />
          <button className="boton-guardar" onClick={agregar}>Agregar</button>
          {aviso && <span className="mensaje-corto error">{aviso}</span>}
        </div>
      )}
      <div className="grilla-avatares">
        <button className={`avatar ${valor === 'ninguno' ? 'activo' : ''}`} onClick={() => onChange('ninguno')}>
          <div className="avatar-previa vacia">Sin avatar</div>
          <span>Solo voz en off</span>
        </button>
        {GRUPOS_AVATAR.map(([grupo, titulo]) => {
          const lista = visibles.filter((a) => (a.grupo || 'mios') === grupo);
          if (!lista.length && grupo !== 'favoritos') return null;
          return (
            <React.Fragment key={grupo}>
              <div className="titulo-grupo">{titulo} <span>{lista.length}</span></div>
              {!lista.length && <p className="ayuda vacio-grupo">Todavía no hay. Usá "+ Favorito de HeyGen" y pegá el link del avatar.</p>}
              {lista.map((a) => (
                <button key={a.id} className={`avatar ${valor === a.id ? 'activo' : ''}`} onClick={() => onChange(a.id)} title={a.uso || a.tipo}>
                  {a.video
                    ? <video className="avatar-previa" src={a.video} poster={a.imagen || undefined} muted loop playsInline preload="metadata"
                        onMouseEnter={(e) => e.target.play()} onMouseLeave={(e) => { e.target.pause(); e.target.currentTime = 0; }} />
                    : a.imagen
                      ? <img className="avatar-previa" src={a.imagen} alt="" loading="lazy" />
                      : <div className="avatar-previa vacia">{a.nombre[0]}</div>}
                  <span>{a.nombre}</span>
                  {a.uso && <span className="avatar-uso">{a.uso}</span>}
                  {grupo === 'favoritos' && <span className="quitar-fav" onClick={(e) => { e.stopPropagation(); quitar(a); }}>Quitar</span>}
                </button>
              ))}
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
}

function Stock({ carpetas, setCarpetas, marcas, setMarcas }) {
  const [archivos, setArchivos] = useState([]);
  const [agregando, setAgregando] = useState(false); // false | 'pc' | 'drive'
  const [error, setError] = useState('');
  useEffect(() => {
    if (!carpetas.length) return setArchivos([]);
    guion.stock(carpetas).then(setArchivos).catch((e) => setError(e.message));
  }, [carpetas.join('|')]);

  // Clic: normal → usar sí o sí → no usar → normal.
  const ciclar = (ruta) => setMarcas((m) => {
    const actual = m[ruta];
    const sig = !actual ? 'usar' : actual === 'usar' ? 'no' : undefined;
    const nuevo = { ...m };
    if (sig) nuevo[ruta] = sig; else delete nuevo[ruta];
    return nuevo;
  });

  return (
    <div className="bloque">
      <h3>Stock del cliente <span className="contador">{archivos.length} archivos</span></h3>
      <ul className="elegidos">
        {carpetas.map((c) => (
          <li key={c}>{esLinkDrive(c) ? <a href={c} target="_blank" rel="noreferrer" title={c}>{nombreStock(c)}</a> : c.split('/').slice(-2).join('/')}<button onClick={() => setCarpetas(carpetas.filter((x) => x !== c))}>×</button></li>
        ))}
      </ul>
      {!agregando && <button className="agregar" onClick={() => setAgregando('pc')}>+ Carpeta de stock</button>}
      {!agregando && <button className="agregar" onClick={() => setAgregando('drive')}>+ Link de Drive</button>}
      {agregando === 'pc' && <button className="agregar" onClick={() => setAgregando(false)}>Cancelar</button>}
      {agregando === 'pc' && (
        <ExploradorArchivos modo="carpeta" multiple={false} seleccion={[]}
          onChange={(s) => { if (s[0] && !carpetas.includes(s[0])) setCarpetas([...carpetas, s[0]]); setAgregando(false); }} />
      )}
      {agregando === 'drive' && <LinkDrive onAgregar={(c) => { if (!carpetas.includes(c)) setCarpetas([...carpetas, c]); setAgregando(false); }} onCancelar={() => setAgregando(false)} />}
      {carpetas.some(esLinkDrive) && <p className="ayuda">Los links de Drive no se muestran acá: el editor baja ese material cuando procesa el pedido.</p>}
      {error && <div className="mensaje-corto">{error}</div>}
      {archivos.length > 0 && (
        <>
          <p className="ayuda">Clic en una toma: <b className="txt-usar">★ usar sí o sí</b> → <b className="txt-no">⊘ no usar</b> → normal.</p>
          <div className="grilla-stock">
            {archivos.map((a) => (
              <button key={a.ruta} className={`toma ${marcas[a.ruta] || ''}`} onClick={() => ciclar(a.ruta)} title={`${a.subcarpeta ? a.subcarpeta + '/' : ''}${a.nombre}`}>
                <img src={urlMiniaturaArchivo(a.ruta)} alt="" loading="lazy" />
                {a.tipo === 'video' && <span className="es-video">▶</span>}
                {marcas[a.ruta] === 'usar' && <span className="marca-toma">★</span>}
                {marcas[a.ruta] === 'no' && <span className="marca-toma">⊘</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function NuevaGuion({ proyecto, onCerrar }) {
  const [cat, setCat] = useState(null);
  const [estilos, setEstilos] = useState([]);
  const [nombre, setNombre] = useState('');
  const [angulo, setAngulo] = useState('');
  const [modoGuion, setModoGuion] = useState('tengo');
  const [piezas, setPiezas] = useState([{ ...PIEZA_VACIA }]);
  const [escribir, setEscribir] = useState({ estructura: 'proponer', cantidad: 3, brief: '' });
  const [estilo, setEstilo] = useState('proponer');
  const [voz, setVoz] = useState('proponer');
  const [avatar, setAvatar] = useState('ninguno');
  const [avatarLink, setAvatarLink] = useState('');
  const [avatarNota, setAvatarNota] = useState('');
  const [carpetas, setCarpetas] = useState([]);
  const [marcasStock, setMarcasStock] = useState({});
  const [conReferencia, setConReferencia] = useState(false);
  const [referencia, setReferencia] = useState([]);
  const [pedidosExtra, setPedidosExtra] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    guion.catalogos().then(setCat);
    biblioteca.estilos().then(setEstilos);
    biblioteca.receta(proyecto.id).then((r) => {
      if (r.estilos[0]) setEstilo(r.estilos[0]);
      if (r.stock?.length) setCarpetas(r.stock);
    });
  }, [proyecto.id]);

  if (!cat) return <div className="cargando">Cargando avatares y voces…</div>;
  const voces = cat.voces.voces;
  const avatares = cat.avatares.avatares;
  const familias = [...new Set(estilos.map((e) => e.familia))].sort((a) => (a === 'clientes' ? -1 : 1));
  const usaE5 = estilo === 'E5' || piezas.some((p) => p.estilo === 'E5');

  const aplicarFavorita = (f) => { setVoz(f.voz || 'proponer'); setAvatar(f.avatar || 'ninguno'); if (f.estilo) setEstilo(f.estilo); };
  const guardarFavorita = async () => {
    const nombreFav = prompt('Nombre de la combinación (ej.: "Cande + María para estética")');
    if (!nombreFav) return;
    try {
      const favoritas = await guion.guardarFavorita({ nombre: nombreFav, voz: voz === 'proponer' ? null : voz, avatar: avatar === 'ninguno' ? null : avatar, estilo });
      setCat({ ...cat, favoritas });
    } catch (e) { setAviso(e.message); }
  };
  const cambiarPieza = (i, campo, valor) => setPiezas(piezas.map((p, j) => (j === i ? { ...p, [campo]: valor } : p)));

  const crear = async () => {
    setEnviando(true); setAviso('');
    try {
      await guion.crearPedido(proyecto.id, {
        nombre, angulo, estilo, voz, avatar, avatarLink, avatarNota, pedidosExtra,
        escribirGuiones: modoGuion === 'escribir' ? escribir : null,
        piezas: modoGuion === 'tengo' ? piezas : [],
        stock: {
          carpetas,
          obligatorias: Object.keys(marcasStock).filter((r) => marcasStock[r] === 'usar'),
          excluidas: Object.keys(marcasStock).filter((r) => marcasStock[r] === 'no'),
        },
        referencia: conReferencia ? referencia[0] : null,
      });
      onCerrar(true);
    } catch (e) { setAviso(e.message); setEnviando(false); }
  };

  const selectorEstilo = (valor, onChange, conSet) => (
    <select value={valor} onChange={(e) => onChange(e.target.value)}>
      {conSet && <option value="set">Igual que el set</option>}
      {!conSet && <option value="proponer">Que Claude proponga</option>}
      {familias.map((f) => (
        <optgroup key={f} label={f === 'clientes' ? 'Clientes (SIMS)' : 'Marca personal (reels)'}>
          {estilos.filter((e) => e.familia === f).map((e) => <option key={e.id} value={e.id}>{nombreEstilo(e)}</option>)}
        </optgroup>
      ))}
    </select>
  );

  return (
    <main className="nueva-pieza">
      <div className="nueva-cabecera">
        <button className="volver" onClick={() => onCerrar(false)}>← Tablero</button>
        <h1>Nueva pieza desde guion · {proyecto.nombre}</h1>
      </div>

      <div className="nueva-grilla">
        <section className="ficha">
          <h2>1. Set y guiones</h2>
          <label>Nombre del set<input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Ventanas que no cierran" /></label>
          <label>Ángulo / dolor del set (opcional)<input value={angulo} onChange={(e) => setAngulo(e.target.value)} placeholder="Ej.: el frío que entra por las aberturas viejas" /></label>

          <div className="modos">
            <button className={`modo ${modoGuion === 'tengo' ? 'activo' : ''}`} onClick={() => setModoGuion('tengo')}>
              <b>Ya tengo los guiones</b><span>Los pego acá, uno por pieza.</span>
            </button>
            <button className={`modo ${modoGuion === 'escribir' ? 'activo' : ''}`} onClick={() => setModoGuion('escribir')}>
              <b>Que Claude los escriba</b><span>Te los muestra en el chat antes de gastar créditos en voz y avatar.</span>
            </button>
          </div>

          {modoGuion === 'tengo' && piezas.map((p, i) => (
            <div key={i} className="bloque pieza-guion">
              <div className="fila">
                <input value={p.titulo} onChange={(e) => cambiarPieza(i, 'titulo', e.target.value)} placeholder={`Pieza ${i + 1} (título)`} />
                {selectorEstilo(p.estilo, (v) => cambiarPieza(i, 'estilo', v), true)}
                {piezas.length > 1 && <button className="quitar" onClick={() => setPiezas(piezas.filter((_, j) => j !== i))}>×</button>}
              </div>
              <textarea value={p.guion} onChange={(e) => cambiarPieza(i, 'guion', e.target.value)} placeholder="Guion completo (lo que dice la voz)" rows={6} />
            </div>
          ))}
          {modoGuion === 'tengo' && <button className="agregar" onClick={() => setPiezas([...piezas, { ...PIEZA_VACIA }])}>+ Otra pieza del set</button>}

          {modoGuion === 'escribir' && (
            <div className="bloque">
              <div className="numeros">
                <label>Estructura
                  <select value={escribir.estructura} onChange={(e) => setEscribir({ ...escribir, estructura: e.target.value })}>
                    {ESTRUCTURAS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label>Cantidad de guiones<input type="number" min="1" max="6" value={escribir.cantidad} onChange={(e) => setEscribir({ ...escribir, cantidad: Number(e.target.value) || 1 })} /></label>
              </div>
              <label>Brief para los guiones<textarea value={escribir.brief} onChange={(e) => setEscribir({ ...escribir, brief: e.target.value })} placeholder="Producto, a quién le habla, oferta, qué no decir…" /></label>
            </div>
          )}

          <div className="bloque">
            <h3>Estilo del set</h3>
            {selectorEstilo(estilo, setEstilo, false)}
            <p className="ayuda">Cada pieza puede llevar otro estilo (selector al lado del título).</p>
          </div>

          <label>Pedidos extra
            <textarea value={pedidosExtra} onChange={(e) => setPedidosExtra(e.target.value)} placeholder="Ej.: cierre con botón de WhatsApp, música más tranquila, mostrar la fábrica en el hook" />
          </label>
          <label className="check"><input type="checkbox" checked={conReferencia} onChange={(e) => setConReferencia(e.target.checked)} /> Sumar un video de referencia</label>
          {conReferencia && <ExploradorArchivos multiple={false} seleccion={referencia} onChange={setReferencia} inicio={carpetas.referencias} />}
        </section>

        <section className="ficha">
          <h2>2. Voz, avatar y material</h2>
          {cat.favoritas.length > 0 && (
            <div className="favoritas">
              <span className="ayuda">Favoritas:</span>
              {cat.favoritas.map((f) => <button key={f.id} className="favorita" onClick={() => aplicarFavorita(f)}>★ {f.nombre}</button>)}
              <button className="enlace" onClick={guardarFavorita}>Guardar la elegida como favorita</button>
            </div>
          )}

          <div className="bloque">
            <h3>Voz (ElevenLabs)</h3>
            <Voces voces={voces} valor={voz} onChange={setVoz} />
          </div>

          <div className="bloque">
            <h3>Avatar (HeyGen)</h3>
            {usaE5 && avatar === 'ninguno' && !avatarLink.trim() && <p className="ayuda alerta">El estilo E5 lleva presentador: elegí un avatar.</p>}
            <div className="avatar-por-link">
              <label>¿El avatar no está en la lista? Pegá su link de HeyGen
                <input value={avatarLink} onChange={(e) => setAvatarLink(e.target.value)} placeholder="https://app.heygen.com/…" />
              </label>
              <label>Aclaración sobre el avatar (opcional)
                <textarea rows={2} value={avatarNota} onChange={(e) => setAvatarNota(e.target.value)} placeholder="Ej.: el look de camisa azul, parado, plano medio; que aparezca solo en el hook" />
              </label>
              {avatarLink.trim() && <p className="ayuda alerta">Se va a usar el avatar del link (reemplaza al elegido en la lista).</p>}
            </div>
            <Avatares avatares={avatares} valor={avatarLink.trim() ? null : avatar} onChange={(id) => { setAvatar(id); setAvatarLink(''); }} onCatalogo={(datos) => setCat({ ...cat, avatares: datos })} />
            <p className="ayuda">Pasá el mouse sobre un avatar para ver cómo se mueve. Catálogo del {cat.avatares.actualizado}; para refrescarlo, decile a Claude "actualizá avatares y voces".</p>
          </div>

          <Stock carpetas={carpetas} setCarpetas={setCarpetas} marcas={marcasStock} setMarcas={setMarcasStock} />

          <div className="pie-ficha">
            {aviso && <span className="mensaje-corto error">{aviso}</span>}
            <button className="boton-guardar" disabled={enviando} onClick={crear}>{enviando ? 'Creando…' : 'Crear pedido'}</button>
          </div>
          <p className="ayuda">Queda en la cola. Generar voz y avatar gasta créditos: Claude arma primero una pieza para que la apruebes y después el resto.</p>
        </section>
      </div>
    </main>
  );
}
