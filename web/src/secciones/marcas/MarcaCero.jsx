// Marca desde cero: paleta, letras y tono elegidos de listas. No usa Claude: queda lista al crearla.
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Upload } from 'lucide-react';
import { biblioteca } from '../../api.js';
import { EXTENSIONES, NombreYEspacio, espacioInicial, leerImagen } from './ComoAgregar.jsx';
import { COMBINACIONES, FUENTES, PALETAS, TONOS, cargarLetras, coloresDeFicha, contraste, temaDeColores, tipografiasDeFicha } from './catalogo.js';

const COLORES = [['principal', 'Principal', 'Títulos y números'], ['acento', 'Acento', 'Detalles'], ['oscuro', 'Fondo', 'Fondo de las placas'], ['claro', 'Texto', 'Letra sobre el fondo']];
const LETRAS = [['titulo', 'Títulos'], ['texto', 'Frases'], ['subtitulo', 'Subtítulos']];

export default function MarcaCero({ config, onCancelar, onCreada }) {
  const [nombre, setNombre] = useState('');
  const [rubro, setRubro] = useState('');
  const [espacio, setEspacio] = useState(espacioInicial(config));
  const [paleta, setPaleta] = useState(PALETAS[0].id);
  const [colores, setColores] = useState(PALETAS[0].colores);
  const [letras, setLetras] = useState(COMBINACIONES[0]);
  const [tonos, setTonos] = useState([]);
  const [logo, setLogo] = useState(null);
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);
  useEffect(cargarLetras, []);

  const combinacion = COMBINACIONES.find((c) => LETRAS.every(([k]) => c[k] === letras[k]))?.id;
  const cuestaLeer = [colores.principal, colores.claro].some((c) => contraste(c, colores.oscuro) < 4.5);
  const alternarTono = (t) => setTonos((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t].slice(-2)));

  const crear = async () => {
    setError(''); setCreando(true);
    let marca = null;
    try {
      marca = await biblioteca.crearMarca({
        metodo: 'cero', nombre, espacio, tema: temaDeColores(colores, letras),
        ficha: { rubro, tono: TONOS.filter(([t]) => tonos.includes(t)).map(([t, d]) => `${t}: ${d}`).join(' '), colores: coloresDeFicha(colores), tipografias: tipografiasDeFicha(letras) },
      });
      if (logo) marca = await biblioteca.subirImagenMarca(marca.id, { tipo: 'logo', ...(await leerImagen(logo)) });
      onCreada(marca);
    } catch (e) {
      if (marca) { window.alert(`La marca se creó, pero el logo no se pudo subir: ${e.message}`); onCreada(marca); return; }
      setError(e.message); setCreando(false);
    }
  };

  return (
    <div className="nueva-marca entrada">
      <button className="btn-ghost chico volver-marcas" onClick={onCancelar}><ArrowLeft size={15} /> Cambiar de método</button>
      <div className="pagina-subtitulo"><h2>Crear una marca desde cero</h2><p>Elegí de las listas. Después podés cambiar todo desde el brand book.</p></div>

      <div className="marca-cero">
        <div className="marca-cero-pasos">
          <section className="card bloque-marca">
            <h3><span className="paso-numero">1</span> La marca</h3>
            <NombreYEspacio config={config} nombre={nombre} onNombre={setNombre} espacio={espacio} onEspacio={setEspacio} />
            <label>A qué se dedica<input type="text" value={rubro} onChange={(e) => setRubro(e.target.value)} placeholder="Ej.: cafetería de especialidad en Rosario" /></label>
            <label className="btn-ghost chico subir-imagen"><Upload size={14} /> {logo ? logo.name : 'Subir logo (opcional)'}
              <input type="file" accept={EXTENSIONES} onChange={(e) => setLogo(e.target.files[0] || null)} />
            </label>
          </section>

          <section className="card bloque-marca">
            <h3><span className="paso-numero">2</span> Colores</h3>
            <div className="grilla-paletas">
              {PALETAS.map((p) => (
                <button key={p.id} className={`pozo paleta-opcion ${paleta === p.id ? 'elegida' : ''}`} aria-pressed={paleta === p.id} onClick={() => { setPaleta(p.id); setColores(p.colores); }}>
                  <span className="paleta-colores">{['oscuro', 'principal', 'acento', 'claro'].map((k) => <span key={k} style={{ background: p.colores[k] }} />)}</span>
                  <span className="fila-titulo">{p.nombre}</span><span className="fila-sub">{p.detalle}</span>
                </button>
              ))}
            </div>
            <h4>Ajustar un color <span className="sub">(opcional)</span></h4>
            <div className="ajuste-colores">
              {COLORES.map(([k, titulo, uso]) => (
                <label key={k} className="pozo ajuste-color"><input type="color" value={colores[k]} onChange={(e) => { setColores((c) => ({ ...c, [k]: e.target.value.toUpperCase() })); setPaleta(null); }} />
                  <span className="fila-texto"><span className="fila-titulo">{titulo}</span><span className="fila-sub">{uso}</span></span>
                </label>
              ))}
            </div>
            {cuestaLeer && <p className="aviso">Con estos colores el texto puede costar leerse. Probá un fondo más oscuro o letras más claras.</p>}
          </section>

          <section className="card bloque-marca">
            <h3><span className="paso-numero">3</span> Letras</h3>
            <div className="grilla-paletas">
              {COMBINACIONES.map((c) => (
                <button key={c.id} className={`pozo letra-opcion ${combinacion === c.id ? 'elegida' : ''}`} aria-pressed={combinacion === c.id} onClick={() => setLetras(c)}>
                  <span className="letra-muestra" style={{ fontFamily: `'${c.titulo}'` }}>Tu título</span>
                  <span className="letra-frase" style={{ fontFamily: `'${c.texto}'` }}>y la frase de abajo</span>
                  <span className="fila-titulo">{c.nombre}</span><span className="fila-sub">{c.detalle}</span>
                </button>
              ))}
            </div>
            <h4>O elegí cada letra <span className="sub">(todas gratuitas, de Google Fonts)</span></h4>
            <div className="dos-campos tres">
              {LETRAS.map(([k, titulo]) => (
                <label key={k}>{titulo}
                  <select value={letras[k]} style={{ fontFamily: `'${letras[k]}'` }} onChange={(e) => setLetras((l) => ({ ...l, [k]: e.target.value }))}>
                    {FUENTES.map((f) => <option key={f} value={f} style={{ fontFamily: `'${f}'` }}>{f}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </section>

          <section className="card bloque-marca">
            <h3><span className="paso-numero">4</span> Cómo habla <span className="sub">(hasta dos)</span></h3>
            <div className="grilla-paletas">
              {TONOS.map(([t, d]) => (
                <button key={t} className={`pozo letra-opcion ${tonos.includes(t) ? 'elegida' : ''}`} aria-pressed={tonos.includes(t)} onClick={() => alternarTono(t)}>
                  <span className="fila-titulo">{t}</span><span className="fila-sub">{d}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="card marca-cero-vista" aria-label="Vista previa">
          <span className="sub">Así se ve</span>
          <div className="vista-placa" style={{ background: `radial-gradient(ellipse 90% 60% at 50% 40%, ${temaDeColores(colores, letras).brillo}, ${colores.oscuro} 85%)`, color: colores.claro }}>
            <span className="vista-nombre" style={{ fontFamily: `'${letras.subtitulo}'`, color: colores.acento }}>{nombre || 'Tu marca'}</span>
            <span className="vista-titulo" style={{ fontFamily: `'${letras.titulo}'`, color: colores.principal }}>De 20 a 40 clientes</span>
            <span className="vista-frase" style={{ fontFamily: `'${letras.texto}'` }}>Una frase que acompaña lo que estás contando.</span>
            <span className="vista-subtitulo" style={{ fontFamily: `'${letras.subtitulo}'` }}>así van los <b style={{ color: colores.principal }}>subtítulos</b></span>
          </div>
          {error && <span className="aviso" role="alert">{error}</span>}
          <button className="btn" disabled={!nombre.trim() || creando} onClick={crear}><Check size={16} /> {creando ? 'Creando…' : 'Crear marca'}</button>
          {!nombre.trim() && <span className="sub">Falta el nombre de la marca.</span>}
        </aside>
      </div>
    </div>
  );
}
