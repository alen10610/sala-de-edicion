import React, { useEffect, useState } from 'react';
import { biblioteca, fragmentos } from '../../api.js';
import './fragmentos.css';

// Negritas de markdown (**texto**) → <b>. El resto se muestra como texto.
function Texto({ md }) {
  const partes = String(md || '').split(/(\*\*[^*]+\*\*)/g);
  return partes.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <React.Fragment key={i}>{p}</React.Fragment>));
}

const nombreCorto = (pilar) => pilar.replace(/^\d+\.\s*/, '').replace(/\s*[—(].*$/, '');

export default function FragmentosSemana({ proyecto, onCerrar, destinoInicial = 'reel' }) {
  const [destino, setDestino] = useState(destinoInicial); // 'reel' | 'carrusel'
  const [unir, setUnir] = useState(false);
  const [semanas, setSemanas] = useState(null);
  const [archivo, setArchivo] = useState(null);
  const [semana, setSemana] = useState(null);
  const [pilar, setPilar] = useState('todos');
  const [minEstrellas, setMinEstrellas] = useState(0);
  const [elegidos, setElegidos] = useState([]);
  const [estilos, setEstilos] = useState([]);
  const [estilo, setEstilo] = useState('proponer');
  const [pedidosExtra, setPedidosExtra] = useState('');
  const [verFuentes, setVerFuentes] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    fragmentos.semanas(proyecto.id).then((s) => { setSemanas(s); setArchivo(s[0]?.archivo || null); });
    biblioteca.estilos().then(setEstilos);
  }, [proyecto.id]);

  useEffect(() => {
    if (!archivo) return;
    setSemana(null); setElegidos([]); setPilar('todos');
    fragmentos.semana(proyecto.id, archivo).then(setSemana).catch((e) => setAviso(e.message));
  }, [archivo]);

  if (!semanas) return <div className="cargando">Buscando las listas de fragmentos…</div>;
  if (!semanas.length) return <div className="vacio">Todavía no hay listas de fragmentos. La tarea de los viernes a las 20 h las deja acá.</div>;

  const alternar = (id) => setElegidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));
  const pilares = semana?.pilares || [];
  const visibles = pilares.filter((p) => pilar === 'todos' || p.nombre === pilar);
  const carrusel = destino === 'carrusel';
  // Un fragmento puede pedirse como reel ("T1") y como carrusel ("T1:carrusel"); se bloquea solo para el destino elegido.
  const pedidoPara = (id) => semana?.elegidos[carrusel ? `${id}:carrusel` : id];
  const estilosDestino = estilos.filter((x) => x.familia === (carrusel ? 'carruseles' : 'reels'));
  const cambiarDestino = (d) => { setDestino(d); setElegidos([]); setEstilo('proponer'); };

  const crear = async () => {
    try {
      await fragmentos.pedir(proyecto.id, { archivo, ids: elegidos, estilo, pedidosExtra, destino, unir: carrusel && unir });
      onCerrar(true);
    } catch (e) { setAviso(e.message); }
  };
  const textoBoton = carrusel
    ? (unir && elegidos.length > 1 ? 'Generar 1 carrusel' : `Generar ${elegidos.length || ''} ${elegidos.length === 1 ? 'carrusel' : 'carruseles'}`)
    : `Generar ${elegidos.length || ''} reels`;

  return (
    <main className="fragmentos">
      <div className="nueva-cabecera">
        <button className="volver" onClick={() => onCerrar(false)}>← Tablero</button>
        <h1>Fragmentos de la semana</h1>
        <div className="vistas destino">
          <button className={!carrusel ? 'activo' : ''} onClick={() => cambiarDestino('reel')}>Para reels</button>
          <button className={carrusel ? 'activo' : ''} onClick={() => cambiarDestino('carrusel')}>Para carruseles</button>
        </div>
        <select value={archivo || ''} onChange={(e) => setArchivo(e.target.value)}>
          {semanas.map((s) => (
            <option key={s.archivo} value={s.archivo}>{s.titulo.replace(/^Fragmentos para reels: /, '')}{s.elegidos ? ` · ${s.elegidos} pedidos` : ''}</option>
          ))}
        </select>
      </div>

      {!semana && !aviso && <div className="cargando">Leyendo la lista…</div>}
      {semana && (
        <>
          <div className="filtros">
            <div className="series">
              <button className={pilar === 'todos' ? 'activo' : ''} onClick={() => setPilar('todos')}>Todos</button>
              {pilares.map((p) => (
                <button key={p.nombre} className={pilar === p.nombre ? 'activo' : ''} onClick={() => setPilar(p.nombre)}>
                  {nombreCorto(p.nombre)} <span>{p.fragmentos.length}</span>
                </button>
              ))}
            </div>
            <div className="series">
              {[0, 2, 3].map((n) => (
                <button key={n} className={minEstrellas === n ? 'activo' : ''} onClick={() => setMinEstrellas(n)}>{n ? `${'★'.repeat(n)} o más` : 'Todas las estrellas'}</button>
              ))}
            </div>
            <button className="enlace" onClick={() => setVerFuentes(!verFuentes)}>{verFuentes ? 'Ocultar fuentes' : 'Ver fuentes y notas'}</button>
          </div>
          {verFuentes && <pre className="fuentes">{semana.fuentes}</pre>}

          {visibles.map((p) => {
            const lista = p.fragmentos.filter((f) => f.estrellas >= minEstrellas);
            if (!lista.length) return null;
            return (
              <section key={p.nombre} className="pilar">
                <h2>{p.nombre}</h2>
                <ul>
                  {lista.map((f) => {
                    const ya = pedidoPara(f.id);
                    const otro = semana.elegidos[carrusel ? f.id : `${f.id}:carrusel`];
                    const elegido = elegidos.includes(f.id);
                    return (
                      <li key={f.id} className={`fragmento ${elegido ? 'elegido' : ''} ${ya ? 'pedido' : ''}`} onClick={() => !ya && alternar(f.id)}>
                        <input type="checkbox" checked={elegido || Boolean(ya)} disabled={Boolean(ya)} readOnly />
                        <div className="fragmento-id">
                          <b>{f.id}</b>
                          <span>{f.fecha}</span>
                          <span className="tramo">{f.tramo}</span>
                          {f.estrellas > 0 && <span className="estrellas">{'★'.repeat(f.estrellas)}</span>}
                        </div>
                        <div className="fragmento-texto">
                          <Texto md={f.descripcion} />
                          {f.extra.map(([c, v]) => <div key={c} className="extra"><span>{c}:</span> <Texto md={v} /></div>)}
                          {f.estadoArchivo && <div className="extra"><span>Estado:</span> {f.estadoArchivo}</div>}
                          {ya && <div className="ya-pedido">{carrusel ? 'Carrusel: ' : 'Reel: '}{ya.pieza ? `hecho → ${ya.pieza}` : `pedido el ${new Date(ya.fecha).toLocaleDateString('es-AR')}`}</div>}
                          {otro && <div className="ya-pedido otro">{carrusel ? 'También pedido como reel' : 'También pedido como carrusel'}</div>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          <div className="barra-pedido">
            <span><b>{elegidos.length}</b> {elegidos.length === 1 ? 'fragmento elegido' : 'fragmentos elegidos'}</span>
            <select value={estilo} onChange={(e) => setEstilo(e.target.value)}>
              <option value="proponer">Estilo: que Claude elija según el fragmento</option>
              {estilosDestino.map((e) => <option key={e.id} value={e.id}>Estilo: {e.nombre}</option>)}
            </select>
            {carrusel && elegidos.length > 1 && (
              <label className="unir"><input type="checkbox" checked={unir} onChange={(e) => setUnir(e.target.checked)} /> Unir los elegidos en un solo carrusel</label>
            )}
            <input value={pedidosExtra} onChange={(e) => setPedidosExtra(e.target.value)} placeholder={`Pedidos extra para estos ${carrusel ? 'carruseles' : 'reels'} (opcional)`} />
            {aviso && <span className="mensaje-corto error">{aviso}</span>}
            <button className="boton-guardar" disabled={!elegidos.length} onClick={crear}>{textoBoton}</button>
          </div>
        </>
      )}
    </main>
  );
}
