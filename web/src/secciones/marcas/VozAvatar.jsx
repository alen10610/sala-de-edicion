import React, { useEffect, useRef, useState } from 'react';
import { Check, Play, Square, Search, Plus, X, UserRound, Mic } from 'lucide-react';
import { guion } from '../../api.js';

const MOTORES = [
  ['heygen', 'Voz de HeyGen', 'La voz del avatar, con HeyGen Voice (la prioridad).'],
  ['elevenlabs', 'ElevenLabs', 'Una voz de ElevenLabs (siempre eleven_v4).'],
  ['propia', 'Voz propia', 'Grabación real de la persona (sin voz generada).'],
  ['', 'Que elija el editor', 'El editor decide según el estilo.'],
];
const GRUPOS_VOZ = [['uso', 'En uso'], ['mias', 'Mías'], ['biblioteca', 'Biblioteca (argentinas)']];
const GRUPOS_AVATAR = [['uso', 'En uso'], ['favoritos', 'Favoritos de HeyGen'], ['mios', 'Míos']];
const sinAcentos = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const coincide = (x, busca) => !busca || sinAcentos([x.nombre, x.uso, x.descripcion, x.genero, x.tipo].join(' ')).includes(sinAcentos(busca));

function Buscador({ valor, onChange, texto }) {
  return <label className="buscar-estilo buscador-marca"><Search size={15} /><input type="search" placeholder={texto} value={valor} onChange={(e) => onChange(e.target.value)} /></label>;
}

// Voz de ElevenLabs: lista del catálogo con muestra para escuchar.
export function VocesElevenlabs({ voces, valor, onChange }) {
  const audio = useRef(null);
  const [sonando, setSonando] = useState(null);
  const [busca, setBusca] = useState('');
  useEffect(() => () => audio.current?.pause(), []);
  const escuchar = (v) => {
    audio.current?.pause();
    if (sonando === v.id) { setSonando(null); return; }
    audio.current = new Audio(v.muestra);
    audio.current.onended = () => setSonando(null);
    audio.current.play();
    setSonando(v.id);
  };
  const visibles = voces.filter((v) => coincide(v, busca));
  return (
    <div className="elegir-voz">
      <Buscador valor={busca} onChange={setBusca} texto="Buscar voz (nombre, hombre, mujer, cálida…)" />
      {GRUPOS_VOZ.map(([grupo, titulo]) => {
        const lista = visibles.filter((v) => (v.grupo || 'mias') === grupo);
        if (!lista.length) return null;
        return (
          <div key={grupo} className="grupo-elegir">
            <h4>{titulo} <span className="contador-chico">{lista.length}</span></h4>
            <div className="grilla-voces">
              {lista.map((v) => (
                <div key={v.id} role="button" tabIndex={0} className={`pozo fila-check voz-marca ${valor === v.id ? 'elegida' : ''}`} onClick={() => onChange(valor === v.id ? '' : v.id)}>
                  {v.muestra && (
                    <button className="escuchar-voz" onClick={(e) => { e.stopPropagation(); escuchar(v); }} aria-label={sonando === v.id ? 'Parar' : 'Escuchar'}>
                      {sonando === v.id ? <Square size={12} /> : <Play size={13} />}
                    </button>
                  )}
                  <span className="fila-texto">
                    <span className="fila-titulo">{v.nombre}</span>
                    <span className="fila-sub">{v.uso || v.descripcion}</span>
                  </span>
                  {valor === v.id && <Check size={16} className="fila-check-icono" />}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Avatar de HeyGen: catálogo de la app + agregar un favorito pegando el link del look.
export function AvataresHeygen({ avatares, valor, onChange, onCatalogo }) {
  const [busca, setBusca] = useState('');
  const [agregando, setAgregando] = useState(false);
  const [enlace, setEnlace] = useState('');
  const [nombre, setNombre] = useState('');
  const [aviso, setAviso] = useState('');
  const agregar = async () => {
    setAviso('');
    try {
      const datos = await guion.agregarAvatar(enlace, nombre);
      onCatalogo(datos.avatares);
      const nuevo = datos.avatares[datos.avatares.length - 1];
      onChange(nuevo.id);
      setEnlace(''); setNombre(''); setAgregando(false);
    } catch (e) { setAviso(e.message); }
  };
  const visibles = avatares.filter((a) => coincide(a, busca));
  return (
    <div className="elegir-avatar">
      <div className="fila-herramientas">
        <Buscador valor={busca} onChange={setBusca} texto="Buscar avatar" />
        {!agregando && <button className="btn-ghost chico" onClick={() => setAgregando(true)}><Plus size={15} /> Favorito de HeyGen</button>}
      </div>
      {agregando && (
        <div className="pozo agregar-avatar-marca">
          <input type="text" placeholder="Link o ID del look de HeyGen" value={enlace} onChange={(e) => setEnlace(e.target.value)} />
          <input type="text" placeholder="Nombre para reconocerlo" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          {aviso && <span className="aviso">{aviso}</span>}
          <button className="btn-ghost chico" onClick={() => { setAgregando(false); setAviso(''); }}><X size={15} /> Cancelar</button>
          <button className="btn chico" disabled={!enlace.trim() || !nombre.trim()} onClick={agregar}><Plus size={15} /> Agregar</button>
        </div>
      )}
      <div className="grilla-avatares-marca">
        <button className={`pozo avatar-marca ${valor === 'ninguno' ? 'elegida' : ''}`} onClick={() => onChange(valor === 'ninguno' ? '' : 'ninguno')}>
          <span className="avatar-cara vacia"><Mic size={20} /></span>
          <span className="fila-titulo">Sin avatar</span>
          <span className="fila-sub">Solo voz en off</span>
        </button>
        {GRUPOS_AVATAR.flatMap(([grupo]) => visibles.filter((a) => (a.grupo || 'mios') === grupo)).map((a) => (
          <button key={a.id} className={`pozo avatar-marca ${valor === a.id ? 'elegida' : ''}`} onClick={() => onChange(valor === a.id ? '' : a.id)} title={a.tipo}>
            {a.imagen ? <img className="avatar-cara" src={a.imagen} alt="" loading="lazy" /> : <span className="avatar-cara">{a.nombre[0]}</span>}
            <span className="fila-titulo">{a.nombre}</span>
            <span className="fila-sub">{a.uso || (a.grupo === 'favoritos' ? 'Favorito de HeyGen' : a.tipo)}</span>
            {valor === a.id && <span className="tile-check"><Check size={14} strokeWidth={2.5} /></span>}
          </button>
        ))}
      </div>
    </div>
  );
}

// Voz y avatar de la marca. Lo que se elige acá viaja en cada pedido de Editar.
export default function VozAvatar({ p, cambiar }) {
  const [cat, setCat] = useState(null);
  useEffect(() => { guion.catalogos().then(setCat); }, []);
  const voz = cat?.voces.voces.find((v) => v.id === p.vozElevenlabs);
  const avatar = cat?.avatares.avatares.find((a) => a.id === p.avatarHeygen);

  return (
    <>
      <section className="card bloque-marca">
        <h3><Mic size={17} /> Voz</h3>
        <div className="motores-voz">
          {MOTORES.map(([k, titulo, detalle]) => (
            <button key={k || 'editor'} className={`pozo fila-check ${(p.motorVoz || '') === k ? 'elegida' : ''}`} onClick={() => cambiar('motorVoz', k)}>
              <span className="fila-texto"><span className="fila-titulo">{titulo}</span><span className="fila-sub">{detalle}</span></span>
              {(p.motorVoz || '') === k && <Check size={16} className="fila-check-icono" />}
            </button>
          ))}
        </div>
        {p.motorVoz === 'elevenlabs' && (
          <>
            <p className="sub">Voz de ElevenLabs: {voz ? <strong>{voz.nombre}</strong> : 'todavía no elegiste ninguna (si queda vacía, la propone el editor).'}</p>
            {cat ? <VocesElevenlabs voces={cat.voces.voces} valor={p.vozElevenlabs} onChange={(id) => cambiar('vozElevenlabs', id)} /> : <span className="sub">Cargando voces…</span>}
          </>
        )}
        {p.motorVoz === 'heygen' && <p className="sub">Se usa la voz del avatar elegido abajo, con el motor HeyGen Voice (similitud máxima).</p>}
        <label>Aclaraciones sobre la voz<textarea rows={2} value={p.voz} placeholder="Ej.: Sol en E2; Cande con María en E5; atempo 1.06" onChange={(e) => cambiar('voz', e.target.value)} /></label>
      </section>

      <section className="card bloque-marca">
        <h3><UserRound size={17} /> Avatar de HeyGen</h3>
        <p className="sub">
          {p.avatarHeygen === 'ninguno' ? 'Esta marca va sin avatar.' : avatar ? <>Elegido: <strong>{avatar.nombre}</strong>{avatar.uso ? ` · ${avatar.uso}` : ''}</> : 'Sin elegir: si el estilo lleva presentador, lo propone el editor.'}
        </p>
        {cat ? <AvataresHeygen avatares={cat.avatares.avatares} valor={p.avatarHeygen} onChange={(id) => cambiar('avatarHeygen', id)} onCatalogo={(lista) => setCat((c) => ({ ...c, avatares: { ...c.avatares, avatares: lista } }))} /> : <span className="sub">Cargando avatares…</span>}
        <label>Aclaraciones sobre el avatar<textarea rows={2} value={p.avatar} placeholder="Ej.: solo en E5; encuadre de medio cuerpo; aparece en el hook y el cierre" onChange={(e) => cambiar('avatar', e.target.value)} /></label>
      </section>
    </>
  );
}
