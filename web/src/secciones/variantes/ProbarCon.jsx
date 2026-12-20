// Revisar → «Probar con…»: pedir una versión nueva de la pieza cambiando estilo, avatar, voz en off y/o música.
// Cada prueba sale como la versión siguiente; la que se está viendo no se toca.
import React, { useEffect, useState } from 'react';
import { api, biblioteca, guion } from '../../api.js';
import ExploradorArchivos from '../crudo/ExploradorArchivos.jsx';
import { carpetas } from '../../carpetas.js';
import './variantes.css';

const IGUAL = '';
const archivo = (r) => String(r || '').split('/').pop();

// El estilo usado puede venir como id ("historia") o como nombre ("N · Historia").
const buscarEstilo = (estilos, v) => estilos.find((e) => e.id === v || e.nombre === v);

function describirCambios(c, estilos, avatares, voces) {
  const partes = [];
  if (c.estilo) partes.push(`estilo ${buscarEstilo(estilos, c.estilo)?.nombre || c.estilo}`);
  if (c.avatar) partes.push(c.avatar === 'ninguno' ? 'sin avatar' : `avatar ${avatares.find((a) => a.id === c.avatar)?.nombre || c.avatar}`);
  if (c.voz) partes.push(`voz ${voces.find((v) => v.id === c.voz.id)?.nombre || (c.voz.id === 'heygen' ? 'HeyGen' : 'la misma')}${c.voz.nota ? ` (${c.voz.nota})` : ''}`);
  if (c.musica) partes.push(`música ${archivo(c.musica)}`);
  return partes.join(' · ');
}

export default function ProbarCon({ proyecto, pieza, version, onPedido }) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(null);
  const [estilos, setEstilos] = useState([]);
  const [cat, setCat] = useState({ avatares: [], voces: [] });
  const [estilo, setEstilo] = useState(IGUAL);
  const [avatar, setAvatar] = useState(IGUAL);
  const [voz, setVoz] = useState(IGUAL);
  const [vozNota, setVozNota] = useState('');
  const [musica, setMusica] = useState('');
  const [eligiendoMusica, setEligiendoMusica] = useState(false);
  const [sel, setSel] = useState([]);
  const [nota, setNota] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cargar = () => api.variantes(proyecto.id, pieza.id, version).then(setDatos).catch(() => {});
  useEffect(() => { cargar(); }, [proyecto.id, pieza.id, version]);
  useEffect(() => {
    if (!abierto || estilos.length) return;
    biblioteca.estilos().then(setEstilos).catch(() => {});
    guion.catalogos().then((c) => setCat({ avatares: c.avatares?.avatares || [], voces: c.voces?.voces || [] })).catch(() => {});
  }, [abierto]);

  if (!datos) return null;
  const { usado, marca, enCamino } = datos;
  const siguiente = Math.max(...pieza.versiones) + 1;

  const cambios = {};
  if (estilo) cambios.estilo = estilo;
  if (avatar) cambios.avatar = avatar;
  if (voz || vozNota.trim()) {
    const elegida = voz || usado?.voz?.id || null;
    cambios.voz = { motor: voz === 'heygen' ? 'heygen' : voz ? 'elevenlabs' : usado?.voz?.motor || null, id: elegida, nota: vozNota.trim() };
  }
  if (musica) cambios.musica = musica;
  const hayCambios = Object.keys(cambios).length > 0;
  const gasta = !!(cambios.avatar || cambios.voz);

  const pedir = async () => {
    setEnviando(true);
    try {
      await api.pedirVariante(proyecto.id, pieza.id, { version, cambios, nota });
      setEstilo(IGUAL); setAvatar(IGUAL); setVoz(IGUAL); setVozNota(''); setMusica(''); setNota('');
      setMensaje('Prueba agregada a la cola. Procesala desde «Cola del editor» → Procesar cola.');
      cargar();
      onPedido?.();
    } catch (e) {
      setMensaje(e.message);
    } finally {
      setEnviando(false);
    }
  };

  // Estilos del mismo formato, primero los de la marca y después los aprobados.
  const formato = buscarEstilo(estilos, usado?.estilo)?.formato || 'vertical';
  const actual = buscarEstilo(estilos, usado?.estilo)?.id;
  const candidatos = estilos.filter((e) => e.formato === formato && e.id !== actual && !/EN PAUSA/.test(e.resumen || ''));
  const deMarca = candidatos.filter((e) => marca?.estilos?.includes(e.id));
  const aprobados = candidatos.filter((e) => !deMarca.includes(e) && /^APROBADO/.test(e.resumen || ''));
  const otros = candidatos.filter((e) => !deMarca.includes(e) && !aprobados.includes(e));
  const nombreUsado = {
    estilo: buscarEstilo(estilos, usado?.estilo)?.nombre || usado?.estilo || 'el que eligió el editor',
    avatar: usado?.avatar === 'ninguno' ? 'sin avatar' : cat.avatares.find((a) => a.id === usado?.avatar)?.nombre || (usado?.avatar && usado.avatar !== 'proponer' ? usado.avatar : 'el que eligió el editor'),
    voz: cat.voces.find((v) => v.id === usado?.voz?.id)?.nombre || (usado?.voz?.id === 'heygen' ? 'voz de HeyGen' : usado?.voz?.id && usado.voz.id !== 'proponer' ? usado.voz.id : 'la que eligió el editor'),
    musica: usado?.musica ? archivo(usado.musica) : 'la que eligió el editor',
  };
  const grupos = (lista, clave) => Object.entries(lista.reduce((g, x) => ({ ...g, [x[clave] || 'otros']: [...(g[x[clave] || 'otros'] || []), x] }), {}));

  return (
    <section className="probar-con">
      <button className="probar-abrir" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
        <span>✦ Probar con…</span>
        <span className="sub">{abierto ? 'Cerrar' : 'otro estilo, avatar, voz o música'}</span>
      </button>

      {enCamino.length > 0 && (
        <ul className="en-camino">
          {enCamino.map((p) => (
            <li key={p.id}>
              <span className={`punto ${p.estado === 'en proceso' ? 'vivo' : ''}`} />
              Desde v{p.desde}: {describirCambios(p.cambios, estilos, cat.avatares, cat.voces) || 'prueba'} · {p.estado === 'en proceso' ? 'editándose' : p.estado === 'esperando-respuesta' ? 'tiene preguntas' : 'en la cola'}
            </li>
          ))}
        </ul>
      )}

      {abierto && (
        <div className="probar-cuerpo">
          <p className="sub">Sale como <strong>v{siguiente}</strong>, partiendo de v{version}. Lo que dejes en «Igual» no cambia.</p>

          <label>Estilo
            <select value={estilo} onChange={(e) => setEstilo(e.target.value)}>
              <option value={IGUAL}>Igual ({nombreUsado.estilo})</option>
              {deMarca.length > 0 && <optgroup label={`De la marca${marca ? ` · ${marca.nombre}` : ''}`}>{deMarca.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</optgroup>}
              {aprobados.length > 0 && <optgroup label="Aprobados">{aprobados.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</optgroup>}
              {otros.length > 0 && <optgroup label="Otros">{otros.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</optgroup>}
            </select>
          </label>

          <label>Avatar
            <select value={avatar} onChange={(e) => setAvatar(e.target.value)}>
              <option value={IGUAL}>Igual ({nombreUsado.avatar})</option>
              <option value="ninguno">Sin avatar</option>
              {grupos(cat.avatares, 'grupo').map(([g, lista]) => (
                <optgroup key={g} label={g}>{lista.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</optgroup>
              ))}
            </select>
          </label>

          <label>Voz en off
            <select value={voz} onChange={(e) => setVoz(e.target.value)}>
              <option value={IGUAL}>Igual ({nombreUsado.voz})</option>
              <option value="heygen">Voz de HeyGen del avatar (heygen-voice-1)</option>
              {grupos(cat.voces, 'grupo').map(([g, lista]) => (
                <optgroup key={g} label={`ElevenLabs v4 · ${g}`}>{lista.map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}</optgroup>
              ))}
            </select>
          </label>
          <input type="text" placeholder="Cómo la querés (opcional): más lenta, más enérgica, más cálida…" value={vozNota} onChange={(e) => setVozNota(e.target.value)} />

          <div className="probar-musica">
            <span>Música</span>
            <span className="sub">{musica ? archivo(musica) : `Igual (${nombreUsado.musica})`}</span>
            {musica && <button className="chico-link" onClick={() => setMusica('')}>Dejar igual</button>}
            <button className="chico-link" onClick={() => { setSel([]); setEligiendoMusica(!eligiendoMusica); }}>{eligiendoMusica ? 'Cerrar' : 'Elegir tema'}</button>
          </div>
          {eligiendoMusica && (
            <div className="probar-explorador">
              <ExploradorArchivos modo="archivos" multiple={false} tipos={['audio']} seleccion={sel} onChange={setSel} inicio={carpetas.musica} />
              <button className="boton-guardar" disabled={!sel.length} onClick={() => { setMusica(sel[0]); setEligiendoMusica(false); }}>Usar este tema</button>
            </div>
          )}

          <textarea rows={2} placeholder="Algo más para el editor (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} />

          <div className={`probar-costo ${gasta ? 'gasta' : ''}`}>
            {!hayCambios ? 'Elegí qué querés cambiar.' : gasta ? 'Gasta créditos: hay que regenerar la voz o el avatar.' : 'No gasta créditos: se rearma con el mismo material.'}
          </div>
          <button className="boton-guardar" disabled={!hayCambios || enviando} onClick={pedir}>{enviando ? 'Pidiendo…' : `Pedir prueba (v${siguiente})`}</button>
        </div>
      )}
      {mensaje && <div className="mensaje">{mensaje}</div>}
    </section>
  );
}
