// Novedades de una actualización: la misma lista se ve en el aviso del menú y en Versiones.
import React, { useEffect, useState } from 'react';
import { versiones } from '../../api.js';

// null si no hay nada nuevo. «sala:novedades» avisa a toda la pantalla que se volvió a buscar.
export function useNovedades() {
  const [nueva, setNueva] = useState(null);
  useEffect(() => {
    const mirar = () => versiones.novedades().then((n) => setNueva(n.disponible ? n : null)).catch(() => {});
    mirar();
    const pronto = setTimeout(mirar, 15_000); // al abrir la Sala, la búsqueda tarda unos segundos
    const t = setInterval(mirar, 30 * 60_000);
    window.addEventListener('sala:novedades', mirar);
    return () => { clearTimeout(pronto); clearInterval(t); window.removeEventListener('sala:novedades', mirar); };
  }, []);
  return nueva;
}

const Estilos = ({ titulo, lista }) => lista.length > 0 && (
  <div>
    <h3>{titulo}</h3>
    <ul>{lista.map((e) => <li key={e.nombre}><strong>{e.nombre}</strong>{e.resumen && <p>{e.resumen}</p>}</li>)}</ul>
  </div>
);

export function ListaNovedades({ nueva }) {
  const { estilos, mejorados, novedades } = nueva;
  return (
    <div className="novedades">
      <Estilos titulo={estilos.length === 1 ? 'Estilo nuevo' : 'Estilos nuevos'} lista={estilos} />
      <Estilos titulo={mejorados.length === 1 ? 'Estilo mejorado' : 'Estilos mejorados'} lista={mejorados} />
      {novedades.length > 0 && <div><h3>Mejoras de la Sala</h3><ul>{novedades.map((n) => <li key={n}>{n}</li>)}</ul></div>}
      {!estilos.length && !mejorados.length && !novedades.length && <p>Trae arreglos internos.</p>}
      <p className="conexion-nota">Tus marcas, videos, guiones y los estilos que creaste o modificaste no cambian.</p>
    </div>
  );
}
