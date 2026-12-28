import React, { useEffect, useState } from 'react';
import { biblioteca, crudo } from '../../api.js';
import ExploradorArchivos from './ExploradorArchivos.jsx';
import { carpetas } from '../../carpetas.js';
import './crudo.css';

const MODOS = {
  reels: [{ id: 'mentoria', nombre: 'Mentoría larga', ayuda: 'Una grabación larga (Meet/Loom) → Claude propone fragmentos y cada uno sale como reel.' }],
  piezas: [
    { id: 'corta', nombre: 'Pieza corta', ayuda: 'Un crudo grabado → una pieza editada.' },
    { id: 'variantes', nombre: 'Variantes de hooks', ayuda: 'El crudo trae varios hooks (y cuerpos o cierres) → una pieza por combinación.' },
  ],
};

const nombreEstilo = (e) => (e.familia === 'clientes' ? `${e.id} · ${e.nombre}` : e.nombre);

export default function NuevaPieza({ proyecto, onCerrar }) {
  const modos = MODOS[proyecto.tipo] || [];
  const [modo, setModo] = useState(modos[0]?.id);
  const [nombre, setNombre] = useState('');
  const [crudos, setCrudos] = useState([]);
  const [estilos, setEstilos] = useState([]);
  const [estilo, setEstilo] = useState('proponer');
  const [conReferencia, setConReferencia] = useState(false);
  const [referencia, setReferencia] = useState([]);
  const [pedidosExtra, setPedidosExtra] = useState('');
  const [variantes, setVariantes] = useState({ detectar: false, hooks: 3, cuerpos: 1, cierres: 1, combinar: 'hooks' });
  const [mentoria, setMentoria] = useState({ cantidad: 6, duracion: '30-60 s', temas: '', revisarFragmentos: true, grabacionMeet: null });
  const [conMeet, setConMeet] = useState(false);
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    biblioteca.estilos().then(setEstilos);
    biblioteca.receta(proyecto.id).then((r) => { if (r.estilos[0]) setEstilo(r.estilos[0]); });
  }, [proyecto.id]);

  const cantidad = variantes.detectar
    ? 'la cantidad que encuentre Claude'
    : variantes.combinar === 'todas'
      ? variantes.hooks * variantes.cuerpos * variantes.cierres
      : variantes.hooks;

  const crear = async () => {
    setEnviando(true); setAviso('');
    try {
      await crudo.crearPedido(proyecto.id, {
        modo, nombre, crudos, estilo, pedidosExtra,
        referencia: conReferencia ? referencia[0] : null,
        variantes: modo === 'variantes' ? variantes : undefined,
        mentoria: modo === 'mentoria' ? { ...mentoria, grabacionMeet: conMeet ? mentoria.grabacionMeet : null } : undefined,
      });
      onCerrar(true);
    } catch (e) { setAviso(e.message); setEnviando(false); }
  };

  const familias = [...new Set(estilos.map((e) => e.familia))];

  return (
    <main className="nueva-pieza">
      <div className="nueva-cabecera">
        <button className="volver" onClick={() => onCerrar(false)}>← Tablero</button>
        <h1>Nueva pieza desde crudo · {proyecto.nombre}</h1>
      </div>

      <div className="nueva-grilla">
        <section className="ficha">
          <h2>1. Qué querés hacer</h2>
          <div className="modos">
            {modos.map((m) => (
              <button key={m.id} className={`modo ${m.id === modo ? 'activo' : ''}`} onClick={() => setModo(m.id)}>
                <b>{m.nombre}</b><span>{m.ayuda}</span>
              </button>
            ))}
          </div>

          <label>{modo === 'mentoria' ? 'Nombre de la mentoría' : modo === 'variantes' ? 'Nombre del set' : 'Nombre de la pieza'}
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={modo === 'mentoria' ? 'Ej.: Mentoría 06/11 – Oferta' : 'Ej.: Por qué no te compran'} />
          </label>

          {modo === 'variantes' && (
            <div className="bloque">
              <h3>Partes grabadas</h3>
              <label className="check"><input type="checkbox" checked={variantes.detectar} onChange={(e) => setVariantes({ ...variantes, detectar: e.target.checked })} /> Que Claude detecte cuántos hooks, cuerpos y cierres hay</label>
              {!variantes.detectar && (
                <div className="numeros">
                  {['hooks', 'cuerpos', 'cierres'].map((k) => (
                    <label key={k}>{k[0].toUpperCase() + k.slice(1)}
                      <input type="number" min="1" max="10" value={variantes[k]} onChange={(e) => setVariantes({ ...variantes, [k]: Number(e.target.value) || 1 })} />
                    </label>
                  ))}
                </div>
              )}
              <div className="opciones">
                <label className="check"><input type="radio" checked={variantes.combinar === 'hooks'} onChange={() => setVariantes({ ...variantes, combinar: 'hooks' })} /> Cambiar solo el hook (mismo cuerpo y cierre)</label>
                <label className="check"><input type="radio" checked={variantes.combinar === 'todas'} onChange={() => setVariantes({ ...variantes, combinar: 'todas' })} /> Todas las combinaciones</label>
              </div>
              <p className="ayuda">Salen <b>{cantidad}</b> {cantidad === 1 ? 'pieza' : 'piezas'}. Cada una muestra su combinación (H1 + C1 + CTA1) al pasar el mouse en el tablero.</p>
            </div>
          )}

          {modo === 'mentoria' && (
            <div className="bloque">
              <h3>Fragmentos</h3>
              <div className="numeros">
                <label>Cantidad aprox. de reels<input type="number" min="1" max="40" value={mentoria.cantidad} onChange={(e) => setMentoria({ ...mentoria, cantidad: Number(e.target.value) || 1 })} /></label>
                <label>Duración de cada uno<input value={mentoria.duracion} onChange={(e) => setMentoria({ ...mentoria, duracion: e.target.value })} /></label>
              </div>
              <label>Temas a priorizar (opcional)<textarea value={mentoria.temas} onChange={(e) => setMentoria({ ...mentoria, temas: e.target.value })} placeholder="Ej.: todo lo de oferta y seguimiento; nada de preguntas personales" /></label>
              <label className="check"><input type="checkbox" checked={mentoria.revisarFragmentos} onChange={(e) => setMentoria({ ...mentoria, revisarFragmentos: e.target.checked })} /> Mostrarme los fragmentos propuestos antes de editarlos</label>
              <label className="check"><input type="checkbox" checked={conMeet} onChange={(e) => setConMeet(e.target.checked)} /> Tengo también la grabación de Meet (mejor calidad de la cámara)</label>
              {conMeet && (
                <ExploradorArchivos multiple={false} seleccion={mentoria.grabacionMeet ? [mentoria.grabacionMeet] : []}
                  onChange={(s) => setMentoria({ ...mentoria, grabacionMeet: s[0] || null })} inicio={carpetas.grabaciones} />
              )}
            </div>
          )}

          <div className="bloque">
            <h3>Estilo de edición</h3>
            <select value={estilo} onChange={(e) => setEstilo(e.target.value)}>
              <option value="proponer">Que Claude proponga el estilo</option>
              <option value="nuevo">Estilo nuevo (lo describo en pedidos extra)</option>
              {familias.map((f) => (
                <optgroup key={f} label={f === 'clientes' ? 'Clientes (SIMS)' : 'Marca personal (reels)'}>
                  {estilos.filter((e) => e.familia === f).map((e) => <option key={e.id} value={e.id}>{nombreEstilo(e)}</option>)}
                </optgroup>
              ))}
            </select>
            <label className="check"><input type="checkbox" checked={conReferencia} onChange={(e) => setConReferencia(e.target.checked)} /> Sumar un video de referencia ("quiero algo así")</label>
            {conReferencia && <ExploradorArchivos multiple={false} seleccion={referencia} onChange={setReferencia} inicio={carpetas.referencias} />}
          </div>

          <label>Pedidos extra
            <textarea value={pedidosExtra} onChange={(e) => setPedidosExtra(e.target.value)} placeholder="Ej.: sin música en el hook, zoom fuerte en la frase del precio, cerrar con mi logo" />
          </label>
          <p className="ayuda">Además se aplica la receta del proyecto (marca y reglas activas).</p>
        </section>

        <section className="ficha">
          <h2>2. {modo === 'mentoria' ? 'Grabación de la mentoría' : 'Crudos'} <span className="contador">{crudos.length} elegidos</span></h2>
          <ExploradorArchivos seleccion={crudos} onChange={setCrudos} multiple={modo !== 'mentoria'} tipos={['video', 'audio']}
            inicio={proyecto.tipo === 'reels' ? `${proyecto.carpeta}/Mentorías descargas` : proyecto.carpeta} />
          {crudos.length > 0 && (
            <ul className="elegidos">
              {crudos.map((c) => <li key={c}>{c.split('/').pop()}<button onClick={() => setCrudos(crudos.filter((x) => x !== c))}>×</button></li>)}
            </ul>
          )}
          <div className="pie-ficha">
            {aviso && <span className="mensaje-corto error">{aviso}</span>}
            <button className="boton-guardar" disabled={enviando} onClick={crear}>{enviando ? 'Creando…' : 'Crear pedido'}</button>
          </div>
          <p className="ayuda">Claude empieza solo cuando mandes el pedido. El avance se ve en «Cola del editor».</p>
        </section>
      </div>
    </main>
  );
}
