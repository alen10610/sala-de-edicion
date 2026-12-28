// Conexiones: el Claude de la persona y sus herramientas externas (conectores).
import React, { useEffect, useState } from 'react';
import { Check, CircleAlert, ExternalLink, Plug, RefreshCw } from 'lucide-react';
import { conexiones } from '../../api.js';
import { useClaude } from './useClaude.js';
import Uso from './Uso.jsx';
import './conexiones.css';

const CONECTORES = 'https://claude.ai/settings/connectors';
const TEXTO = {
  conectado: 'Conectado',
  autorizar: 'Falta autorizar',
  falla: 'No responde',
  falta: 'Sin conectar',
};
const ayuda = (h) => ({
  autorizar: `Está agregado en tu Claude, pero falta darle permiso. Abrí los conectores de Claude, buscá «${h.conector}» y tocá Conectar.`,
  falla: `Está agregado como «${h.conector}», pero no contesta. Probá de nuevo en un rato o volvé a conectarlo en Claude.`,
  falta: h.url
    ? `Conectalo en tu Claude: agregá un conector personalizado con esta dirección: ${h.url}`
    : `Conectalo en tu Claude: abrí los conectores, buscá «${h.buscar}» y tocá Conectar.`,
})[h.estado];

// Por si el navegador no se abre o la página termina mostrando un código para pegar.
function CodigoClaude({ link }) {
  const [codigo, setCodigo] = useState('');
  const [aviso, setAviso] = useState('');
  const enviar = async (e) => {
    e.preventDefault();
    try { await conexiones.codigoClaude(codigo); setCodigo(''); setAviso('Código enviado. Esperá unos segundos.'); } catch (err) { setAviso(err.message); }
  };
  return (
    <form className="conexion-codigo" onSubmit={enviar}>
      {link && <p className="conexion-nota">¿No se abrió? <a href={link} target="_blank" rel="noreferrer">Abrir la página para iniciar sesión</a></p>}
      <label className="conexion-nota">Si la página te da un código, pegalo acá<input type="text" autoComplete="off" value={codigo} onChange={(e) => setCodigo(e.target.value)} /></label>
      <button className="btn-ghost chico" disabled={!codigo.trim()}>Enviar código</button>
      {aviso && <p className="conexion-nota" role="status">{aviso}</p>}
    </form>
  );
}

export default function Conexiones() {
  const { claude, esperando, error, conectar } = useClaude();
  const [datos, setDatos] = useState(null);
  const [revisando, setRevisando] = useState(false);
  const [falla, setFalla] = useState('');

  const revisar = async (forzar) => {
    setRevisando(true); setFalla('');
    try { setDatos(await conexiones.herramientas(forzar)); } catch (e) { setFalla(e.message); }
    setRevisando(false);
  };
  useEffect(() => { if (claude) revisar(false); }, [claude?.sesion]);
  // Al volver de Claude con un conector nuevo, se revisa solo.
  useEffect(() => {
    const volver = () => { if (datos && datos.herramientas.some((h) => h.estado !== 'conectado') && Date.now() - Date.parse(datos.revisado || 0) > 20_000) revisar(true); };
    window.addEventListener('focus', volver);
    return () => window.removeEventListener('focus', volver);
  }, [datos]);

  return (
    <div className="conexiones entrada">
      <div className="pagina-titulo"><div><h1>Conexiones</h1><p>Tu Claude edita los videos y usa tus herramientas, con tus cuentas y tus créditos.</p></div></div>

      <section className="card conexion-claude">
        <div>
          <h2>Tu Claude</h2>
          {!claude && !error && <p>Revisando…</p>}
          {claude?.conectado && <p className="conexion-ok"><Check size={16} /> Conectado. {claude.publica ? 'Ya reconoce la Sala, también en la app de escritorio.' : 'Esta es tu Sala: Claude ya trabaja con ella.'}</p>}
          {claude && !claude.conectado && !esperando && <p>{claude.instalado ? 'Conectalo para que reconozca la Sala y pueda trabajar con tus videos y estilos.' : 'No encontré Claude Code en esta PC. Volvé a abrir «Instalar Sala de Edicion.bat» y tocá Instalar.'}</p>}
          {esperando && <p role="status">Se abrió una pestaña en tu navegador: iniciá sesión con tu cuenta de Claude. Esta pantalla se actualiza sola.</p>}
          {esperando && <CodigoClaude link={claude?.linkSesion} />}
          {error && <p className="conexion-error" role="alert">{error}</p>}
          {claude?.conectado && claude.publica && <p className="conexion-nota">Probalo: agregá una marca o un guion y Claude empieza a trabajar solo. El avance se ve en «Cola del editor».</p>}
        </div>
        {claude && claude.instalado && !claude.conectado && <button className="btn" onClick={conectar}><Plug size={16} /> {esperando ? 'Volver a intentar' : 'Conectar Claude'}</button>}
      </section>

      <Uso />

      <section className="card">
        <div className="conexion-titulo">
          <h2>Tus herramientas</h2>
          <button className="btn-ghost chico" disabled={revisando || !claude?.sesion} onClick={() => revisar(true)}><RefreshCw size={14} /> {revisando ? 'Revisando…' : 'Revisar de nuevo'}</button>
        </div>
        {claude && !claude.sesion && <p>Primero conectá tu Claude: ahí se ve qué herramientas tenés.</p>}
        {falla && <p className="conexion-error" role="alert">{falla}</p>}
        {claude?.sesion && !datos && revisando && <p role="status">Preguntándole a tu Claude. Tarda unos segundos.</p>}
        {claude?.sesion && datos && !datos.sinClaude && (
          <ul className="herramientas-conexion">
            {datos.herramientas.map((h) => (
              <li key={h.id}>
                <div>
                  <strong>{h.nombre}</strong> <span className="conexion-nota">{h.para}</span>
                  {h.estado !== 'conectado' && <p>{ayuda(h)}</p>}
                </div>
                <span className={`conexion-estado ${h.estado}`}>{h.estado === 'conectado' ? <Check size={14} /> : <CircleAlert size={14} />} {TEXTO[h.estado]}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="conexion-nota">Todas son opcionales: conectá solo las que uses. Para las imágenes, Claude usa la mejor que tengas conectada y con créditos; si una falta, pasa a la siguiente. La Sala no guarda tus claves.</p>
        <a className="btn-ghost conexion-link" href={CONECTORES} target="_blank" rel="noreferrer">Abrir los conectores de Claude <ExternalLink size={14} /></a>
      </section>
    </div>
  );
}
