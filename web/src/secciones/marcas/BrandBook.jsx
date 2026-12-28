import React, { useEffect, useState } from 'react';
import { Sparkles, Plus, X, Loader, Play } from 'lucide-react';
import { api, biblioteca } from '../../api.js';
import { FUENTES } from './catalogo.js';
import { ListaPorLineas } from '../biblioteca/comunes.jsx';

const ESTADO_PEDIDO = {
  pendiente: 'En la cola: tu Claude lo arma cuando toques «Armarlo ahora» o le digas «procesá la cola».',
  'en proceso': 'Claude está leyendo el material y armando el brand book…',
};

// Brand book: la ficha marca.json de la carpeta del cliente (la misma que lee el editor).
export default function BrandBook({ marca, onCambio, onIrArchivos }) {
  const [ficha, setFicha] = useState(() => structuredClone(marca.ficha));
  const [aviso, setAviso] = useState('');
  const [indicaciones, setIndicaciones] = useState('');
  const [pidiendo, setPidiendo] = useState(false);
  const [instagram, setInstagram] = useState(marca.instagram ? `@${marca.instagram}` : '');
  useEffect(() => { setFicha(structuredClone(marca.ficha)); }, [marca.id, marca.pedidoManual]);

  const cambiar = (campo, valor) => setFicha((f) => ({ ...f, [campo]: valor }));
  const cambiarEnLista = (campo, i, sub, valor) => setFicha((f) => ({ ...f, [campo]: f[campo].map((x, j) => (j === i ? { ...x, [sub]: valor } : x)) }));
  const quitar = (campo, i) => cambiar(campo, ficha[campo].filter((_, j) => j !== i));
  const cambios = JSON.stringify(ficha) !== JSON.stringify(marca.ficha);

  const guardar = async () => {
    try { onCambio(await biblioteca.guardarMarca(marca.id, ficha)); setAviso('Brand book guardado.'); } catch (e) { setAviso(e.message); }
  };
  const pedir = async () => {
    setPidiendo(true);
    try { onCambio(await biblioteca.pedirBrandBook(marca.id, { indicaciones, instagram })); setIndicaciones(''); } catch (e) { setAviso(e.message); } finally { setPidiendo(false); }
  };

  const armarAhora = async () => {
    setPidiendo(true);
    try { await api.procesarCola(); setAviso('Se abrió una ventana de Claude Code: seguí ahí y aprobá los permisos que pida. Esta pantalla se actualiza sola.'); } catch (e) { setAviso(e.message); } finally { setPidiendo(false); }
  };

  const vacio = !ficha.colores.length && !ficha.tipografias.length && !ficha.tono;
  const material = [marca.tieneManual && 'el manual', marca.manualCarpeta && 'la carpeta del manual', marca.tieneBrief && 'el brief', marca.preferencias.stock.length && 'las fotos'].filter(Boolean);

  return (
    <div className="brandbook">
      {marca.pedidoManual ? (
        <div className="card aviso-marca azul"><Loader size={17} className="girando" /> <div className="aviso-marca-texto"><span>{marca.instagram && `Instagram @${marca.instagram}. `}{ESTADO_PEDIDO[marca.pedidoManual] || ESTADO_PEDIDO.pendiente}</span>{aviso && <span className="fila-sub" role="status">{aviso}</span>}</div>
          {marca.pedidoManual === 'pendiente' && <button className="btn chico" disabled={pidiendo} onClick={armarAhora}><Play size={14} /> Armarlo ahora</button>}
        </div>
      ) : (
        <div className={`card aviso-marca ${vacio ? 'destacado' : ''}`}>
          <Sparkles size={17} />
          <div className="aviso-marca-texto">
            <strong>{vacio ? 'Esta marca todavía no tiene brand book' : 'Actualizar con Claude'}</strong>
            <span className="fila-sub">
              {material.length ? `Claude lo arma o completa con ${material.join(', ')}. No pisa lo que ya cargaste.` : 'No hay manual ni brief cargados: Claude lo propone desde el logo y las fotos. Podés sumar el material en '}
              {!material.length && <button className="enlace" onClick={onIrArchivos}>Archivos</button>}
            </span>
            <input type="text" aria-label="Instagram de la marca" placeholder="Instagram (opcional): @tumarca. Se miran los últimos 30 posteos y reels" value={instagram} onChange={(e) => setInstagram(e.target.value)} />
            <input type="text" placeholder="Indicaciones (opcional): ej. el cliente quiere un tono más cercano" value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)} />
          </div>
          <button className="btn chico" disabled={pidiendo} onClick={pedir}>{vacio ? 'Armar brand book' : 'Pedir actualización'}</button>
        </div>
      )}

      <div className="brandbook-grilla">
        <section className="card bloque-marca">
          <h3>Identidad</h3>
          <label>Rubro<input type="text" value={ficha.rubro} placeholder="A qué se dedica y a quién le vende" onChange={(e) => cambiar('rubro', e.target.value)} /></label>
          <label>Tono de voz<textarea rows={5} value={ficha.tono} placeholder="Cómo habla la marca" onChange={(e) => cambiar('tono', e.target.value)} /></label>
          <label>Recursos gráficos<textarea rows={4} value={ficha.graficos} placeholder="Formas, texturas, uso del logo…" onChange={(e) => cambiar('graficos', e.target.value)} /></label>
        </section>

        <section className="card bloque-marca">
          <h3>Colores</h3>
          <div className="colores-lista">
            {ficha.colores.map((c, i) => (
              <div key={i} className="fila-color-marca pozo">
                <label className="muestra-color" style={{ background: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#000' }}>
                  <input type="color" value={/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#000000'} onChange={(e) => cambiarEnLista('colores', i, 'hex', e.target.value.toUpperCase())} />
                </label>
                <div className="color-campos">
                  <input className="sin-borde fuerte" placeholder="Nombre" value={c.nombre} onChange={(e) => cambiarEnLista('colores', i, 'nombre', e.target.value)} />
                  <input className="sin-borde" placeholder="Uso" value={c.uso} onChange={(e) => cambiarEnLista('colores', i, 'uso', e.target.value)} />
                </div>
                <input className="sin-borde hex" value={c.hex} onChange={(e) => cambiarEnLista('colores', i, 'hex', e.target.value)} />
                <button className="quitar-chico" onClick={() => quitar('colores', i)} aria-label="Quitar color"><X size={14} /></button>
              </div>
            ))}
          </div>
          <button className="btn-ghost chico" onClick={() => cambiar('colores', [...ficha.colores, { nombre: '', hex: '#549EFF', uso: '' }])}><Plus size={14} /> Color</button>

          <h3 className="separado">Tipografías</h3>
          {ficha.tipografias.map((t, i) => (
            <div key={i} className="fila-tipo pozo">
              <input className="sin-borde fuerte" placeholder="Fuente" list="fuentes-google" value={t.nombre} onChange={(e) => cambiarEnLista('tipografias', i, 'nombre', e.target.value)} />
              <input className="sin-borde" placeholder="Uso" value={t.uso} onChange={(e) => cambiarEnLista('tipografias', i, 'uso', e.target.value)} />
              <button className="quitar-chico" onClick={() => quitar('tipografias', i)} aria-label="Quitar tipografía"><X size={14} /></button>
            </div>
          ))}
          <datalist id="fuentes-google">{FUENTES.map((f) => <option key={f} value={f} />)}</datalist>
          <button className="btn-ghost chico" onClick={() => cambiar('tipografias', [...ficha.tipografias, { nombre: '', uso: '' }])}><Plus size={14} /> Tipografía</button>
        </section>

        <section className="card bloque-marca">
          <h3>Lenguaje y material</h3>
          <label>Qué no decir <span className="sub">(uno por línea)</span>
            <ListaPorLineas valor={ficha.noDecir} onChange={(v) => cambiar('noDecir', v)} placeholder="Ej.: precios" />
          </label>
          <label>Restricciones del material <span className="sub">(una por línea)</span>
            <ListaPorLineas valor={ficha.restricciones} onChange={(v) => cambiar('restricciones', v)} placeholder="Ej.: nunca fotos de otras fábricas" />
          </label>
          <label>Notas<textarea rows={4} value={ficha.notas} onChange={(e) => cambiar('notas', e.target.value)} /></label>
        </section>
      </div>

      <div className={`card barra-guardar ${cambios ? 'con-cambios' : ''}`}>
        <span className="sub">{cambios ? 'Hay cambios sin guardar.' : aviso || 'Esta ficha vive en la carpeta del cliente (marca.json) y es la que lee el editor.'}</span>
        <button className="btn" disabled={!cambios} onClick={guardar}>Guardar brand book</button>
      </div>
    </div>
  );
}
