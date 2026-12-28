import React, { useEffect, useState } from 'react';
import { ArrowLeft, Plus, BookOpen, FolderOpen, ScrollText, SlidersHorizontal } from 'lucide-react';
import { biblioteca, urlLogo } from '../../api.js';
import ComoAgregar from './ComoAgregar.jsx';
import BrandBook from './BrandBook.jsx';
import ArchivosMarca from './ArchivosMarca.jsx';
import ReglasMarca from './ReglasMarca.jsx';
import Preferencias from './Preferencias.jsx';
import './marcas.css';

const PESTANAS = [
  ['brandbook', 'Brand book', BookOpen],
  ['archivos', 'Archivos', FolderOpen],
  ['reglas', 'Reglas de la marca', ScrollText],
  ['preferencias', 'Preferencias', SlidersHorizontal],
];

// Estado del brand book: completo (colores + tipografías + tono), armándose (pedido en la cola) o incompleto.
export function estadoBrandBook(m) {
  if (m.pedidoManual) return ['Claude lo está armando', 'azul'];
  const f = m.ficha;
  if (f.colores.length && f.tipografias.length && f.tono) return ['Brand book completo', 'verde'];
  return ['Brand book incompleto', 'ambar'];
}

export function LogoMarca({ marca, tam = 44, version = '' }) {
  return marca.tieneLogo
    ? <img className="logo-marca-grande" style={{ width: tam, height: tam }} src={`${urlLogo(marca.id)}${version ? `?v=${version}` : ''}`} alt="" />
    : <span className="logo-marca-grande inicial" style={{ width: tam, height: tam, fontSize: tam * 0.4 }}>{marca.nombre[0]}</span>;
}

export default function Marcas({ config }) {
  const [marcas, setMarcas] = useState(null);
  const [reglas, setReglas] = useState([]);
  const [elegida, setElegida] = useState(() => new URLSearchParams(location.search).get('marca'));
  const [pestana, setPestana] = useState(() => new URLSearchParams(location.search).get('pestana') || 'brandbook');
  const [nueva, setNueva] = useState(false);
  const [version, setVersion] = useState(Date.now());

  const cargar = () => Promise.all([biblioteca.marcas().then(setMarcas), biblioteca.reglas().then((d) => setReglas(d.reglas))]);
  useEffect(() => { cargar(); }, []);
  // Mientras Claude arma un brand book, la lista se refresca sola.
  useEffect(() => {
    if (!marcas?.some((m) => m.pedidoManual)) return undefined;
    const t = setInterval(() => biblioteca.marcas().then(setMarcas), 6000);
    return () => clearInterval(t);
  }, [marcas]);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (elegida) p.set('marca', elegida); else p.delete('marca');
    p.delete('pestana'); // la pestaña pedida por enlace se usa una vez
    history.replaceState(null, '', `?${p}`);
  }, [elegida]);

  if (!marcas) return <div className="cargando">Cargando marcas…</div>;
  const marca = marcas.find((m) => m.id === elegida);
  const reemplazar = (m) => { setMarcas((ms) => (ms.some((x) => x.id === m.id) ? ms.map((x) => (x.id === m.id ? m : x)) : [...ms, m])); setVersion(Date.now()); };
  const abrir = (id, p = 'brandbook') => { setElegida(id); setPestana(p); setNueva(false); };
  const reglasDe = (id) => reglas.filter((r) => r.alcance.tipo === 'marca' && r.alcance.ref === id);

  if (nueva) {
    return <ComoAgregar config={config} onCancelar={() => setNueva(false)} onCreada={(m) => { reemplazar(m); abrir(m.id, m.pedidoManual || m.ficha.colores.length ? 'brandbook' : 'archivos'); }} onAbrir={(id) => abrir(id)} />;
  }

  if (marca) {
    const [estado, tono] = estadoBrandBook(marca);
    return (
      <div className="marca-detalle entrada">
        <button className="btn-ghost chico volver-marcas" onClick={() => setElegida(null)}><ArrowLeft size={15} /> Marcas</button>
        <header className="card marca-cabecera">
          <LogoMarca marca={marca} tam={64} version={version} />
          <div className="marca-cabecera-texto">
            <h2>{marca.nombre}</h2>
            <p>{marca.ficha.rubro || 'Sin rubro cargado'}</p>
          </div>
          <div className="marca-cabecera-chips">
            <span className={`chip ${tono}`}><span className="punto" />{estado}</span>
            <span className="chip"><span className="punto" />{reglasDe(marca.id).filter((r) => r.activa).length} reglas propias</span>
          </div>
          {marca.ficha.colores.length > 0 && (
            <div className="marca-cabecera-paleta">
              {marca.ficha.colores.map((c) => <span key={c.hex + c.nombre} title={`${c.nombre} · ${c.hex}`} style={{ background: c.hex }} />)}
            </div>
          )}
        </header>

        <nav className="segmentos pestanas-marca">
          {PESTANAS.map(([id, texto, Icono]) => (
            <button key={id} className={pestana === id ? 'activo' : ''} onClick={() => setPestana(id)}><Icono size={14} strokeWidth={1.9} /> {texto}</button>
          ))}
        </nav>

        {pestana === 'brandbook' && <BrandBook marca={marca} onCambio={reemplazar} onIrArchivos={() => setPestana('archivos')} />}
        {pestana === 'archivos' && <ArchivosMarca marca={marca} onCambio={reemplazar} version={version} />}
        {pestana === 'reglas' && <ReglasMarca marca={marca} reglas={reglas} onReglas={setReglas} onCambio={reemplazar} />}
        {pestana === 'preferencias' && <Preferencias marca={marca} onCambio={reemplazar} />}
      </div>
    );
  }

  return (
    <div className="grilla-marcas">
      <button className="card tarjeta-marca nueva entrada" onClick={() => setNueva(true)}>
        <span className="mas"><Plus size={22} strokeWidth={1.75} /></span>
        <strong>Nueva marca</strong>
        <span className="sub">Con la carpeta del cliente, desde su Instagram o desde cero.</span>
      </button>
      {marcas.map((m, i) => {
        const [estado, tono] = estadoBrandBook(m);
        const propias = reglasDe(m.id).filter((r) => r.activa).length;
        return (
          <button key={m.id} className="card tarjeta-marca entrada" style={{ '--retraso': `${(i + 1) * 40}ms` }} onClick={() => abrir(m.id)}>
            <div className="tarjeta-marca-top">
              <LogoMarca marca={m} tam={48} version={version} />
              <div className="tarjeta-marca-nombre">
                <strong>{m.nombre}</strong>
                <span className="sub">{m.ficha.rubro || 'Sin rubro cargado'}</span>
              </div>
            </div>
            <div className="paleta-tarjeta">
              {m.ficha.colores.length
                ? m.ficha.colores.map((c) => <span key={c.hex + c.nombre} style={{ background: c.hex }} />)
                : <span className="sin-colores">Sin colores</span>}
            </div>
            <div className="tarjeta-marca-chips">
              <span className={`chip ${tono}`}><span className="punto" />{estado}</span>
              <span className="chip"><span className="punto" />{propias} {propias === 1 ? 'regla' : 'reglas'}</span>
              {m.preferencias.estilos.length > 0 && <span className="chip"><span className="punto" />{m.preferencias.estilos.length} estilos</span>}
            </div>
          </button>
        );
      })}
    </div>
  );
}
