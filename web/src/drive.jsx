// Carpetas de stock en Google Drive: además de las carpetas de la PC, el stock puede ser un link de Drive
// (carpeta o archivo compartido). El editor lo baja cuando procesa el pedido; la Sala no lo explora.
import React, { useState } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';

export const esLinkDrive = (s) => /^https:\/\/(drive|docs)\.google\.com\/\S+$/i.test(String(s || '').trim());

/** Nombre corto para mostrar una carpeta de stock: el nombre de la carpeta o «Drive · <id>» para los links. */
export const nombreStock = (c) => {
  if (!esLinkDrive(c)) return c ? c.split('/').pop() : '';
  const id = c.match(/(?:folders\/|\/d\/|id=)([\w-]+)/)?.[1];
  return `Drive · ${id ? id.slice(0, 10) + '…' : 'link'}`;
};

/** Ícono + nombre de una carpeta de stock; si es de Drive, el nombre abre el link en otra pestaña. */
export function EtiquetaStock({ c, Icono }) {
  if (!esLinkDrive(c)) return <><Icono size={14} /> <span title={c}>{nombreStock(c)}</span></>;
  return <><Link2 size={14} /> <a href={c} target="_blank" rel="noreferrer" title={c}>{nombreStock(c)} <ExternalLink size={12} /></a></>;
}

/** Campo para pegar un link de Drive (carpeta o archivo compartido). */
export function LinkDrive({ onAgregar, onCancelar }) {
  const [link, setLink] = useState('');
  const valido = esLinkDrive(link);
  return (
    <div className="elegir-archivo link-drive">
      <input type="text" placeholder="Pegá el link de Drive (carpeta o archivo compartido)" value={link} onChange={(e) => setLink(e.target.value)} autoFocus />
      {link && !valido && <span className="sub">Tiene que ser un link de Google Drive (https://drive.google.com/…).</span>}
      <div className="pie-bloque">
        <button className="btn-ghost chico" onClick={onCancelar}>Cancelar</button>
        <button className="btn chico" disabled={!valido} onClick={() => onAgregar(link.trim())}>Agregar</button>
      </div>
    </div>
  );
}
