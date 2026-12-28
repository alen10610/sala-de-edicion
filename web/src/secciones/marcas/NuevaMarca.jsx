import React, { useState } from 'react';
import { ArrowLeft, Search, FileText, Image, Images, Sparkles, Check } from 'lucide-react';
import { biblioteca, urlMiniaturaArchivo } from '../../api.js';
import ExploradorArchivos from '../crudo/ExploradorArchivos.jsx';
import { carpetas } from '../../carpetas.js';
import { espacioInicial } from './ComoAgregar.jsx';
import '../crudo/crudo.css';

const nombreArchivo = (r) => r.split('/').pop();

// Onboarding de un cliente: nombre + carpeta → la app revisa la carpeta → se confirma qué es cada cosa → se crea la marca.
export default function NuevaMarca({ config, onCancelar, onCreada, onAbrir }) {
  const [nombre, setNombre] = useState('');
  const [espacio, setEspacio] = useState(espacioInicial(config));
  const [carpeta, setCarpeta] = useState([]);
  const [escaneo, setEscaneo] = useState(null);
  const [manual, setManual] = useState(null);
  const [brief, setBrief] = useState(null);
  const [logo, setLogo] = useState(null);
  const [fotos, setFotos] = useState([]);
  const [armar, setArmar] = useState(true);
  const [error, setError] = useState('');
  const [trabajando, setTrabajando] = useState(false);

  const revisar = async () => {
    setError(''); setTrabajando(true);
    try {
      const r = await biblioteca.escanearCarpeta(carpeta[0]);
      setEscaneo(r);
      setManual(r.documentos.find((d) => d.tipo === 'manual')?.ruta || null);
      setBrief(r.documentos.find((d) => d.tipo === 'brief')?.ruta || null);
      setLogo(r.logos[0] || null);
      setFotos(r.fotos.map((f) => f.carpeta));
      if (!nombre.trim()) setNombre(nombreArchivo(r.carpeta).toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()));
    } catch (e) { setError(e.message); } finally { setTrabajando(false); }
  };

  const crear = async () => {
    setError(''); setTrabajando(true);
    try {
      onCreada(await biblioteca.crearMarca({ nombre, espacio, carpeta: carpeta[0], manual, brief, logo, stock: fotos, armarBrandBook: armar && Boolean(manual || brief) }));
    } catch (e) { setError(e.message); setTrabajando(false); }
  };

  const docs = escaneo?.documentos || [];
  return (
    <div className="nueva-marca entrada">
      <button className="btn-ghost chico volver-marcas" onClick={onCancelar}><ArrowLeft size={15} /> Cambiar de método</button>
      <div className="pagina-subtitulo">
        <h2>Clientes y carpeta</h2>
        <p>Elegí este método si ya tenés una carpeta de trabajo de esta marca. La app busca el manual de marca, el brief, el logo y las fotos. Vos confirmás qué es cada cosa.</p>
      </div>

      <section className="card bloque-marca">
        <h3><span className="paso-numero">1</span> Cliente y carpeta</h3>
        <div className="dos-campos">
          <label>Nombre de la marca<input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Aberturas del Sur" /></label>
          <label>Espacio
            <select value={espacio} onChange={(e) => setEspacio(e.target.value)}>
              {config.espacios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </label>
        </div>
        <ExploradorArchivos modo="carpeta" multiple={false} seleccion={carpeta} onChange={(c) => { setCarpeta(c); setEscaneo(null); }} inicio={carpetas.clientes} />
        <div className="pie-bloque">
          <button className="btn chico" disabled={!carpeta.length || trabajando} onClick={revisar}><Search size={15} /> {trabajando && !escaneo ? 'Revisando…' : 'Revisar la carpeta'}</button>
        </div>
      </section>

      {escaneo && (
        <section className="card bloque-marca entrada">
          <h3><span className="paso-numero">2</span> Lo que encontré en {nombreArchivo(escaneo.carpeta)}</h3>
          {escaneo.marcaExistente && (
            <div className="pozo aviso-existente">
              <span>Esta carpeta ya es la marca <strong>{escaneo.marcaExistente.nombre}</strong>.</span>
              <button className="btn chico" onClick={() => onAbrir(escaneo.marcaExistente.id)}>Abrir {escaneo.marcaExistente.nombre}</button>
            </div>
          )}
          {escaneo.yaTieneFicha && !escaneo.marcaExistente && <p className="nota-marca">Esta carpeta ya tiene un <code>marca.json</code>: se usa tal cual (no se pisa).</p>}

          <div className="encontrado">
            <div>
              <h4><FileText size={15} /> Manual de marca</h4>
              <Opciones lista={docs} valor={manual} onChange={setManual} ninguno="No tiene manual" />
            </div>
            <div>
              <h4><FileText size={15} /> Brief del cliente</h4>
              <Opciones lista={docs} valor={brief} onChange={setBrief} ninguno="No hay brief" />
            </div>
          </div>

          <h4><Image size={15} /> Logo</h4>
          <div className="logos-encontrados">
            <button className={`pozo logo-opcion ninguno ${logo === null ? 'elegida' : ''}`} onClick={() => setLogo(null)}>Sin logo</button>
            {escaneo.logos.map((l) => (
              <button key={l} className={`pozo logo-opcion ${logo === l ? 'elegida' : ''}`} onClick={() => setLogo(l)} title={l}>
                <img src={urlMiniaturaArchivo(l)} alt="" />
              </button>
            ))}
            {!escaneo.logos.length && <span className="sub">No encontré archivos con “logo” en el nombre. Lo podés elegir después en Archivos.</span>}
          </div>

          <h4><Images size={15} /> Fotos y videos del cliente <span className="sub">(el editor las usa como material)</span></h4>
          <div className="fotos-encontradas">
            {escaneo.fotos.map((f) => (
              <label key={f.carpeta} className={`pozo fila-check ${fotos.includes(f.carpeta) ? 'elegida' : ''}`}>
                <input type="checkbox" checked={fotos.includes(f.carpeta)} onChange={() => setFotos((l) => (l.includes(f.carpeta) ? l.filter((x) => x !== f.carpeta) : [...l, f.carpeta]))} />
                <span className="fila-texto"><span className="fila-titulo">{f.nombre}</span><span className="fila-sub">{f.imagenes} fotos · {f.videos} videos</span></span>
              </label>
            ))}
            {!escaneo.fotos.length && <span className="sub">No encontré carpetas con fotos o videos.</span>}
          </div>

          <label className={`pozo armar-brandbook ${armar && (manual || brief) ? 'elegida' : ''}`}>
            <input type="checkbox" checked={armar && Boolean(manual || brief)} disabled={!manual && !brief} onChange={(e) => setArmar(e.target.checked)} />
            <Sparkles size={17} />
            <span>
              <strong>Que Claude arme el brand book</strong>
              <span className="fila-sub">{manual || brief ? 'Lee el manual y el brief y completa colores, tipografías, tono y qué no decir.' : 'Sin manual ni brief: el brand book se arma a mano (o pedíselo a Claude desde las fotos en la ficha).'}</span>
            </span>
          </label>

          <div className="pie-bloque">
            {error && <span className="aviso">{error}</span>}
            <button className="btn-ghost chico" onClick={onCancelar}>Cancelar</button>
            <button className="btn" disabled={!nombre.trim() || trabajando || Boolean(escaneo.marcaExistente)} onClick={crear}><Check size={16} /> {trabajando ? 'Creando…' : 'Crear marca'}</button>
          </div>
        </section>
      )}
      {!escaneo && error && <p className="aviso">{error}</p>}
    </div>
  );
}

function Opciones({ lista, valor, onChange, ninguno }) {
  return (
    <div className="opciones-doc">
      <button className={`pozo fila-check ${valor === null ? 'elegida' : ''}`} onClick={() => onChange(null)}>
        <span className="fila-texto"><span className="fila-titulo">{ninguno}</span></span>
      </button>
      {lista.map((d) => (
        <button key={d.ruta} className={`pozo fila-check ${valor === d.ruta ? 'elegida' : ''}`} onClick={() => onChange(d.ruta)} title={d.ruta}>
          <span className="fila-texto">
            <span className="fila-titulo">{d.nombre}</span>
            <span className="fila-sub">{d.subcarpeta || 'carpeta principal'}{d.tipo ? ` · parece ${d.tipo}` : ''}</span>
          </span>
          {valor === d.ruta && <Check size={15} className="fila-check-icono" />}
        </button>
      ))}
    </div>
  );
}
