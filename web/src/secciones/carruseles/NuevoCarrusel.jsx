import React, { useState } from 'react';
import { carruseles } from '../../api.js';
import '../crudo/crudo.css';
import './carruseles.css';

const ESTILOS = [
  ['proponer', 'Que Claude elija', 'Según el tema.'],
  ['clasico', 'Clásico', 'Blanco, Inter, azul #549EFF.'],
  ['alma', 'Alma editorial', 'Papel, serif, fotos tuyas y de naturaleza.'],
  ['comparativa', 'Comparativa', '"Primero… / Después…", objetos recortados.'],
];

export default function NuevoCarrusel({ proyecto, onCerrar, onFragmentos }) {
  const [nombre, setNombre] = useState('');
  const [tema, setTema] = useState('');
  const [estilo, setEstilo] = useState('proponer');
  const [pedidosExtra, setPedidosExtra] = useState('');
  const [aviso, setAviso] = useState('');

  const crear = async () => {
    try { await carruseles.pedir(proyecto.id, { nombre, tema, estilo, pedidosExtra }); onCerrar(true); }
    catch (e) { setAviso(e.message); }
  };

  return (
    <main className="nueva-pieza">
      <div className="nueva-cabecera">
        <button className="volver" onClick={() => onCerrar(false)}>← Tablero</button>
        <h1>Nuevo carrusel · {proyecto.nombre}</h1>
      </div>
      <div className="nueva-grilla">
        <section className="ficha">
          <label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: 06 Vender sin perseguir" /></label>
          <label>Tema o texto
            <textarea rows={8} value={tema} onChange={(e) => setTema(e.target.value)} placeholder="De qué trata, ideas clave, frases que querés que aparezcan, o el texto completo placa por placa" />
          </label>
          <div className="bloque">
            <h3>Estilo</h3>
            <div className="modos">
              {ESTILOS.map(([id, n, d]) => (
                <button key={id} className={`modo ${estilo === id ? 'activo' : ''}`} onClick={() => setEstilo(id)}><b>{n}</b><span>{d}</span></button>
              ))}
            </div>
          </div>
          <label>Pedidos extra<textarea value={pedidosExtra} onChange={(e) => setPedidosExtra(e.target.value)} placeholder="Ej.: 7 placas máximo, una foto mía en la portada" /></label>
          <div className="pie-ficha">
            {aviso && <span className="mensaje-corto error">{aviso}</span>}
            <button className="boton-guardar" onClick={crear}>Crear pedido</button>
          </div>
        </section>
        <section className="ficha">
          <h2>¿Desde la mentoría?</h2>
          <p className="ayuda">Para armar carruseles con lo que se dijo en las mentorías de la semana, usá la lista de fragmentos: elegís conceptos o preguntas y tocás "Generar carrusel".</p>
          <button className="boton-nueva" onClick={onFragmentos}>★ Ir a Fragmentos de la semana</button>
        </section>
      </div>
    </main>
  );
}
