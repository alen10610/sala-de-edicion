import React, { useEffect, useState } from 'react';
import { Check, FolderOpen, Link2, Mic, Music, Plus, UserRound, X, Layers } from 'lucide-react';
import { guion as apiGuion } from '../../api.js';
import ExploradorArchivos from '../crudo/ExploradorArchivos.jsx';
import { carpetas } from '../../carpetas.js';
import { AvataresHeygen, VocesElevenlabs } from '../marcas/VozAvatar.jsx';
import '../marcas/marcas.css';
import { EtiquetaStock, LinkDrive } from '../../drive.jsx';

const nombre = (r) => (r ? r.split('/').pop() : '');

// Voz, avatar, stock y música de ESTE video. Arranca con lo que definió la marca (Marcas → Preferencias / Archivos);
// lo que se elige acá cambia solo este pedido, no la marca.
export default function PasoRecursos({ marca, valor, onValor, filmado = false, sinAvatar = false }) {
  const [cat, setCat] = useState(null);
  const [abierto, setAbierto] = useState(null); // 'voz' | 'avatar' | 'stock' | 'drive' | 'musica'
  const [sel, setSel] = useState([]);
  useEffect(() => { if ((abierto === 'avatar' || abierto === 'voz') && !cat) apiGuion.catalogos().then(setCat).catch(() => setCat({ avatares: { avatares: [] }, voces: { voces: [] } })); }, [abierto]);
  useEffect(() => { if ((valor.voz || marca?.preferencias?.vozElevenlabs) && !cat) apiGuion.catalogos().then(setCat).catch(() => {}); }, [valor.voz, marca?.id]);

  const p = marca?.preferencias || {};
  const avatarId = valor.avatar || p.avatarHeygen || '';
  const avatar = cat?.avatares.avatares.find((a) => a.id === avatarId);
  const stock = valor.stock ?? p.stock ?? [];
  const cambiar = (k, v) => onValor({ ...valor, [k]: v });
  const abrir = (k) => { setSel([]); setAbierto(abierto === k ? null : k); };
  const propio = Boolean(valor.voz || valor.avatar || valor.stock || valor.musica);
  // Voz: la de la marca (Preferencias → Voz) salvo que se elija otra acá. valor.voz = voice_id de ElevenLabs.
  const vozMarca = p.motorVoz === 'elevenlabs' ? p.vozElevenlabs : '';
  const vozId = valor.voz || vozMarca || '';
  const voz = cat?.voces?.voces.find((v) => v.id === vozId);
  const textoVozMarca = p.motorVoz === 'heygen' ? 'Voz de HeyGen del avatar · la de la marca' : p.motorVoz === 'propia' ? 'Voz propia (grabación real) · la de la marca' : vozMarca ? 'la de la marca' : 'La elige el editor';

  if (!marca) {
    return (
      <section className="card paso-crudo paso-recursos entrada">
        <div className="paso-cabecera"><span className="paso-numero"><Layers size={14} /></span><h2>{filmado ? 'Stock y música' : sinAvatar ? 'Voz, stock y música' : 'Voz, avatar, stock y música'} <span className="opcional">de este video</span></h2></div>
        <p className="sub">Elegí la marca: se cargan sus preferencias, y acá podés cambiarlas solo para este video.</p>
      </section>
    );
  }

  return (
    <section className={`card paso-crudo paso-recursos entrada ${propio ? 'hecho' : ''}`}>
      <div className="paso-cabecera">
        <span className="paso-numero">{propio ? <Check size={15} strokeWidth={2.5} /> : <Layers size={14} />}</span>
        <h2>{filmado ? 'Stock y música' : sinAvatar ? 'Voz, stock y música' : 'Voz, avatar, stock y música'} <span className="opcional">de este video</span></h2>
      </div>
      <p className="sub">{marca.id === 'estilo' ? 'Sin marca elegida: si no cambiás nada, los elige el editor.' : <>Viene lo de la marca <strong>{marca.nombre}</strong>. Lo que cambies acá vale solo para este video.</>}</p>

      <div className="recursos-filas">
        {/* Voz de ElevenLabs (con un video filmado, la voz es la de la persona) */}
        {!filmado && <>
        <div className="pozo recurso-fila">
          <Mic size={18} />
          <div className="fila-texto">
            <span className="fila-titulo">Voz en off</span>
            <span className="fila-sub">
              {valor.voz ? <>{voz ? voz.nombre : 'Voz de ElevenLabs'} · elegida para este video (ElevenLabs v4)</> : vozMarca ? <>{voz ? voz.nombre : 'ElevenLabs'} · la de la marca</> : textoVozMarca}
            </span>
          </div>
          {valor.voz && <button className="btn-ghost chico" onClick={() => onValor({ ...valor, voz: '', vozNota: '' })}>Volver a la de la marca</button>}
          <button className="btn-ghost chico" onClick={() => abrir('voz')}>{abierto === 'voz' ? 'Cerrar' : 'Elegir de ElevenLabs'}</button>
        </div>
        {abierto === 'voz' && (cat
          ? <>
              <VocesElevenlabs voces={cat.voces?.voces || []} valor={vozId} onChange={(id) => cambiar('voz', id === vozMarca ? '' : id)} />
              <label className="nota-voz">Cómo la querés (opcional)
                <input type="text" value={valor.vozNota || ''} placeholder="Ej.: más enérgica, más lenta, más cálida" onChange={(e) => cambiar('vozNota', e.target.value)} />
              </label>
            </>
          : <span className="sub">Cargando voces…</span>)}

        </>}

        {/* Avatar */}
        {!filmado && !sinAvatar && <>
        <div className="pozo recurso-fila">
          <UserRound size={18} />
          <div className="fila-texto">
            <span className="fila-titulo">Avatar</span>
            <span className="fila-sub">
              {avatarId === 'ninguno' ? 'Sin avatar (solo voz)' : avatar ? avatar.nombre : avatarId ? `Look ${avatarId.slice(0, 8)}…` : 'Lo propone el editor'}
              {valor.avatar ? ' · elegido para este video' : avatarId ? ' · el de la marca' : ''}
            </span>
          </div>
          {valor.avatar && <button className="btn-ghost chico" onClick={() => cambiar('avatar', '')}>Volver al de la marca</button>}
          <button className="btn-ghost chico" onClick={() => abrir('avatar')}>{abierto === 'avatar' ? 'Cerrar' : 'Cambiar'}</button>
        </div>
        {abierto === 'avatar' && (cat
          ? <AvataresHeygen avatares={cat.avatares.avatares} valor={avatarId} onChange={(id) => { cambiar('avatar', id === p.avatarHeygen ? '' : id); setAbierto(null); }} onCatalogo={(lista) => setCat((c) => ({ ...c, avatares: { ...c.avatares, avatares: lista } }))} />
          : <span className="sub">Cargando avatares…</span>)}

        </>}

        {/* Stock */}
        <div className="pozo recurso-fila">
          <FolderOpen size={18} />
          <div className="fila-texto">
            <span className="fila-titulo">Carpetas de stock</span>
            <span className="fila-sub">{stock.length ? `${stock.length} ${stock.length === 1 ? 'carpeta' : 'carpetas'}${valor.stock ? ' · elegidas para este video' : ' · las de la marca'}` : 'Sin stock: el editor genera con IA o usa el de la biblioteca'}</span>
          </div>
          {valor.stock && <button className="btn-ghost chico" onClick={() => cambiar('stock', undefined)}>Volver a las de la marca</button>}
          <button className="btn-ghost chico" onClick={() => abrir('stock')}><Plus size={14} /> Carpeta</button>
          <button className="btn-ghost chico" onClick={() => abrir('drive')}><Link2 size={14} /> Link de Drive</button>
        </div>
        {stock.length > 0 && (
          <ul className="crudos-elegidos">
            {stock.map((c) => (
              <li key={c}><EtiquetaStock c={c} Icono={FolderOpen} />
                <button className="quitar-crudo" onClick={() => cambiar('stock', stock.filter((x) => x !== c))} aria-label="Quitar carpeta"><X size={14} /></button></li>
            ))}
          </ul>
        )}
        {abierto === 'stock' && (
          <div className="elegir-archivo">
            <ExploradorArchivos modo="carpeta" multiple={false} seleccion={sel} onChange={setSel} inicio={stock[0] || marca.carpeta} />
            <div className="pie-bloque">
              <button className="btn-ghost chico" onClick={() => setAbierto(null)}>Cancelar</button>
              <button className="btn chico" disabled={!sel.length} onClick={() => { cambiar('stock', [...new Set([...stock, sel[0]])]); setAbierto(null); }}>Usar</button>
            </div>
          </div>
        )}

        {abierto === 'drive' && <LinkDrive onAgregar={(c) => { cambiar('stock', [...new Set([...stock, c])]); setAbierto(null); }} onCancelar={() => setAbierto(null)} />}

        {/* Música */}
        <div className="pozo recurso-fila">
          <Music size={18} />
          <div className="fila-texto">
            <span className="fila-titulo">Música</span>
            <span className="fila-sub">{valor.musica ? <>{nombre(valor.musica)} · elegida para este video</> : p.musica ? `${p.musica} · la de la marca` : 'La elige el editor (de tu carpeta de música)'}</span>
          </div>
          {valor.musica && <button className="btn-ghost chico" onClick={() => cambiar('musica', '')}>Volver a la de la marca</button>}
          <button className="btn-ghost chico" onClick={() => abrir('musica')}>{abierto === 'musica' ? 'Cerrar' : 'Elegir tema'}</button>
        </div>
        {abierto === 'musica' && (
          <div className="elegir-archivo">
            <ExploradorArchivos modo="archivos" multiple={false} tipos={['audio']} seleccion={sel} onChange={setSel} inicio={carpetas.musica} />
            <div className="pie-bloque">
              <button className="btn-ghost chico" onClick={() => setAbierto(null)}>Cancelar</button>
              <button className="btn chico" disabled={!sel.length} onClick={() => { cambiar('musica', sel[0]); setAbierto(null); }}>Usar</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
