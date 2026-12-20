import React, { useEffect, useState } from 'react';
import { biblioteca, crudo } from '../../api.js';
import ExploradorArchivos from './ExploradorArchivos.jsx';
import './crudo.css';

export default function NuevoProyecto({ espacio, onCerrar }) {
  const [nombre, setNombre] = useState('');
  const [carpeta, setCarpeta] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [marca, setMarca] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => { biblioteca.marcas().then(setMarcas); }, []);

  const crear = async () => {
    try {
      const p = await crudo.crearProyecto(espacio.id, { nombre, carpeta: carpeta[0], marca: marca || null });
      if (marca) await biblioteca.guardarReceta(p.id, { marca });
      onCerrar(p);
    } catch (e) { setAviso(e.message); }
  };

  return (
    <main className="nueva-pieza">
      <div className="nueva-cabecera">
        <button className="volver" onClick={() => onCerrar(null)}>← Volver</button>
        <h1>Nuevo proyecto en {espacio.nombre}</h1>
      </div>
      <div className="nueva-grilla">
        <section className="ficha">
          <label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Videos a cámara – Alen" /></label>
          <label>Marca
            <select value={marca} onChange={(e) => setMarca(e.target.value)}>
              <option value="">Sin marca (se elige después en la receta)</option>
              {marcas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </label>
          <p className="ayuda">Las piezas se guardan dentro de la carpeta elegida, en <code>piezas/</code>. Lo demás de esa carpeta no se toca.</p>
          <div className="pie-ficha">
            {aviso && <span className="mensaje-corto error">{aviso}</span>}
            <button className="boton-guardar" onClick={crear}>Crear proyecto</button>
          </div>
        </section>
        <section className="ficha">
          <h2>Carpeta del proyecto</h2>
          <ExploradorArchivos modo="carpeta" multiple={false} seleccion={carpeta} onChange={setCarpeta} />
          {carpeta[0] && <p className="ayuda">Elegida: <code>{carpeta[0]}</code></p>}
        </section>
      </div>
    </main>
  );
}
