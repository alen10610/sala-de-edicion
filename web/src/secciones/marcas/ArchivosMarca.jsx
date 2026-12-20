import React, { useState } from 'react';
import { FileText, Image, Images, FolderOpen, ExternalLink, X, Plus, Link2 } from 'lucide-react';
import { biblioteca, urlBrief, urlLogo, urlManual } from '../../api.js';
import ExploradorArchivos from '../crudo/ExploradorArchivos.jsx';
import { LogoMarca } from './Marcas.jsx';
import { esLinkDrive, LinkDrive, nombreStock } from '../../drive.jsx';
import '../crudo/crudo.css';

const nombre = (r) => (r ? r.split('/').pop() : '');

// Elegir un archivo o una carpeta dentro de la carpeta del cliente.
function Elegir({ marca, modo, tipos, onElegir, onCancelar }) {
  const [sel, setSel] = useState([]);
  return (
    <div className="elegir-archivo">
      <ExploradorArchivos modo={modo} multiple={false} tipos={tipos} seleccion={sel} onChange={setSel} inicio={marca.carpeta} />
      <div className="pie-bloque">
        <button className="btn-ghost chico" onClick={onCancelar}>Cancelar</button>
        <button className="btn chico" disabled={!sel.length} onClick={() => onElegir(sel[0])}>Usar</button>
      </div>
    </div>
  );
}

export default function ArchivosMarca({ marca, onCambio, version }) {
  const [eligiendo, setEligiendo] = useState(null); // 'manual' | 'brief' | 'logo' | 'fotos' | 'drive'
  const [aviso, setAviso] = useState('');

  const guardarArchivo = async (campo, ruta) => {
    setAviso('');
    try { onCambio(await biblioteca.guardarArchivosMarca(marca.id, { [campo]: ruta })); setEligiendo(null); } catch (e) { setAviso(e.message); }
  };
  const guardarFotos = async (stock) => {
    setAviso('');
    try { onCambio(await biblioteca.guardarPreferencias(marca.id, { stock })); setEligiendo(null); } catch (e) { setAviso(e.message); }
  };

  const filas = [
    { campo: 'manual', titulo: 'Manual de marca', icono: FileText, ruta: marca.manual || marca.manualCarpeta, abrir: marca.tieneManual && urlManual(marca.id), tipos: ['documento', 'imagen'], vacio: 'Sin manual. Si no tiene, el brand book se arma en la app.' },
    { campo: 'brief', titulo: 'Brief del cliente', icono: FileText, ruta: marca.brief, abrir: marca.tieneBrief && urlBrief(marca.id), tipos: ['documento'], vacio: 'Sin brief (formulario de onboarding, notas de la reunión…).' },
  ];

  return (
    <div className="archivos-marca">
      <section className="card bloque-marca">
        <h3><FolderOpen size={16} /> Carpeta del cliente</h3>
        <p className="ruta-carpeta pozo">{marca.carpeta}</p>
        <p className="sub">Acá vive la ficha <code>marca.json</code>. Las piezas editadas se guardan en <code>piezas/</code> dentro de esta carpeta.</p>
      </section>

      <section className="card bloque-marca">
        <h3>Documentos y logo</h3>
        {filas.map(({ campo, titulo, icono: Icono, ruta, abrir, tipos, vacio }) => (
          <div key={campo} className="fila-archivo">
            <span className="fila-archivo-icono"><Icono size={18} strokeWidth={1.75} /></span>
            <span className="fila-texto">
              <span className="fila-titulo">{titulo}</span>
              <span className="fila-sub">{ruta ? nombre(ruta) : vacio}</span>
            </span>
            {abrir && <a className="btn-ghost chico" href={abrir} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Abrir</a>}
            <button className="btn-ghost chico" onClick={() => setEligiendo(eligiendo === campo ? null : campo)}>{ruta ? 'Cambiar' : 'Elegir'}</button>
            {ruta && <button className="quitar-chico" onClick={() => guardarArchivo(campo, null)} aria-label={`Quitar ${titulo}`}><X size={14} /></button>}
            {eligiendo === campo && <Elegir marca={marca} modo="archivos" tipos={tipos} onElegir={(r) => guardarArchivo(campo, r)} onCancelar={() => setEligiendo(null)} />}
          </div>
        ))}
        <div className="fila-archivo">
          <LogoMarca marca={marca} tam={40} version={version} />
          <span className="fila-texto">
            <span className="fila-titulo">Logo</span>
            <span className="fila-sub">{marca.logo ? nombre(marca.logo) : 'Sin logo'}</span>
          </span>
          {marca.tieneLogo && <a className="btn-ghost chico" href={urlLogo(marca.id)} target="_blank" rel="noreferrer"><Image size={14} /> Ver</a>}
          <button className="btn-ghost chico" onClick={() => setEligiendo(eligiendo === 'logo' ? null : 'logo')}>{marca.logo ? 'Cambiar' : 'Elegir'}</button>
          {eligiendo === 'logo' && <Elegir marca={marca} modo="archivos" tipos={['imagen']} onElegir={(r) => guardarArchivo('logo', r)} onCancelar={() => setEligiendo(null)} />}
        </div>
      </section>

      <section className="card bloque-marca">
        <h3><Images size={16} /> Fotos y videos del cliente</h3>
        <p className="sub">El editor usa este material en los videos (stock propio del cliente). Pueden ser carpetas de la PC o links de Google Drive.</p>
        {marca.preferencias.stock.map((c) => (
          <div key={c} className="fila-archivo pozo">
            <span className="fila-texto"><span className="fila-titulo">{esLinkDrive(c) && <Link2 size={14} />} {nombreStock(c)}</span><span className="fila-sub">{c}</span></span>
            {esLinkDrive(c) && <a className="btn-ghost chico" href={c} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Abrir</a>}
            <button className="quitar-chico" onClick={() => guardarFotos(marca.preferencias.stock.filter((x) => x !== c))} aria-label="Quitar carpeta"><X size={14} /></button>
          </div>
        ))}
        {!marca.preferencias.stock.length && <p className="sub">Todavía no hay carpetas de fotos.</p>}
        {eligiendo === 'fotos' && <Elegir marca={marca} modo="carpeta" onElegir={(c) => guardarFotos([...new Set([...marca.preferencias.stock, c])])} onCancelar={() => setEligiendo(null)} />}
        {eligiendo === 'drive' && <LinkDrive onAgregar={(c) => guardarFotos([...new Set([...marca.preferencias.stock, c])])} onCancelar={() => setEligiendo(null)} />}
        {eligiendo !== 'fotos' && eligiendo !== 'drive' && (
          <div className="pie-bloque inicio">
            <button className="btn-ghost chico" onClick={() => setEligiendo('fotos')}><Plus size={14} /> Carpeta de la PC</button>
            <button className="btn-ghost chico" onClick={() => setEligiendo('drive')}><Link2 size={14} /> Link de Drive</button>
          </div>
        )}
      </section>
      {aviso && <p className="aviso">{aviso}</p>}
    </div>
  );
}
