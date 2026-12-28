// Nueva marca: elegir uno de los tres caminos.
import React, { useState } from 'react';
import { ArrowLeft, Camera, FolderOpen, Palette } from 'lucide-react';
import NuevaMarca from './NuevaMarca.jsx';
import MarcaInstagram from './MarcaInstagram.jsx';
import MarcaCero from './MarcaCero.jsx';

const CAMINOS = [
  ['carpeta', FolderOpen, 'Clientes y carpeta', 'Elegí este método si ya tenés una carpeta de trabajo de esta marca.', 'La Sala busca ahí el manual, el brief, el logo y las fotos.'],
  ['instagram', Camera, 'Desde Instagram', 'Elegí este método si la marca ya publica en Instagram.', 'Ponés el usuario y tu Claude arma el manual con los últimos 30 posteos y reels.'],
  ['cero', Palette, 'Crear desde cero', 'Elegí este método si la marca todavía no tiene imagen propia.', 'Elegís una paleta, las letras y el tono de listas ya preparadas.'],
];

export default function ComoAgregar(props) {
  const [camino, setCamino] = useState(null);
  const volver = () => setCamino(null);
  if (camino === 'carpeta') return <NuevaMarca {...props} onCancelar={volver} />;
  if (camino === 'instagram') return <MarcaInstagram {...props} onCancelar={volver} />;
  if (camino === 'cero') return <MarcaCero {...props} onCancelar={volver} />;
  return (
    <div className="nueva-marca entrada">
      <button className="btn-ghost chico volver-marcas" onClick={props.onCancelar}><ArrowLeft size={15} /> Marcas</button>
      <div className="pagina-subtitulo"><h2>Nueva marca</h2><p>¿Cómo querés agregarla?</p></div>
      <div className="caminos-marca">
        {CAMINOS.map(([id, Icono, titulo, cuando, que], i) => (
          <button key={id} className="card camino-marca" onClick={() => setCamino(id)}>
            <span className="camino-icono"><Icono size={22} strokeWidth={1.75} /></span>
            <strong>{i + 1}. {titulo}</strong>
            <span className="camino-cuando">{cuando}</span>
            <span className="sub">{que}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Nombre + espacio (el espacio solo se muestra si hay más de uno).
export const espacioInicial = (config) => (config.espacios.some((e) => e.id === 'sims') ? 'sims' : config.espacios[0]?.id);
export function NombreYEspacio({ config, nombre, onNombre, espacio, onEspacio }) {
  return (
    <div className="dos-campos">
      <label>Nombre de la marca<input type="text" value={nombre} onChange={(e) => onNombre(e.target.value)} placeholder="Ej.: Aberturas del Sur" /></label>
      {config.espacios.length > 1 && (
        <label>Espacio
          <select value={espacio} onChange={(e) => onEspacio(e.target.value)}>{config.espacios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select>
        </label>
      )}
    </div>
  );
}

// Imágenes elegidas en la PC → { nombre, base64 } para subirlas.
export const EXTENSIONES = '.jpg,.jpeg,.png,.webp';
export const leerImagen = (archivo) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => ok({ nombre: archivo.name, base64: String(r.result).split(',')[1] });
  r.onerror = () => mal(new Error(`No se pudo leer ${archivo.name}`));
  r.readAsDataURL(archivo);
});
