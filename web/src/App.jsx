import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import Navegacion from './secciones/Navegacion.jsx';
import Editar from './secciones/editar/Editar.jsx';
import Revisar from './secciones/Revisar.jsx';
import Marcas from './secciones/marcas/Marcas.jsx';
import Estilos from './secciones/estilos/Estilos.jsx';
import Creador from './secciones/creador/Creador.jsx';
import Reglas from './secciones/reglas/Reglas.jsx';
import Motion from './secciones/motion/Motion.jsx';
import Versiones from './secciones/versiones/Versiones.jsx';
import Conexiones from './secciones/conexiones/Conexiones.jsx';
import Comunidad from './secciones/comunidad/Comunidad.jsx';
import Buzon from './secciones/comunidad/Buzon.jsx';
import Tutorial, { InvitacionTutorial } from './secciones/tutorial/Tutorial.jsx';
import { fijarCarpetas } from './carpetas.js';
import PrimerArranque from './secciones/arranque/PrimerArranque.jsx';
import './secciones/biblioteca/biblioteca.css';

const VISTAS = ['editar', 'revisar', 'marcas', 'estilos', 'creador', 'motion', 'reglas', 'conexiones', 'versiones', 'comunidad', 'tutorial'];
const TITULOS = {
  marcas: ['Marcas', 'Onboarding de cada cliente: brand book, archivos, reglas propias y preferencias.'],
  estilos: ['Estilos', 'Todos los estilos de edición en un solo lugar: entrá a uno para ver y cambiar su ficha, configuración, herramientas, reglas y muestras.'],
  creador: ['Creador de estilos', 'Creá tus propios estilos de edición con tu Claude, paso a paso y sin salir de la Sala.'],
  motion: ['Motion', 'Recursos de motion para elegir en cada guion: gráficos 3D, transiciones y textos animados, con su muestra y su estado.'],
  comunidad: ['Comunidad', 'Contanos qué te gustaría sumar, qué te gustó y qué no. Cada comentario le llega directo a quien creó la Sala.'],
  buzon: ['Comunidad', 'Lo que te escriben desde la Sala pública: ideas, lo que les gustó, lo que no y las fallas.'],
  tutorial: ['Cómo se usa', 'Todas las partes de la Sala, desde conectar tu Claude hasta aprobar el primer video.'],
  reglas: ['Reglas', 'Lo que vale en toda edición: voz, volúmenes, imagen, textos y errores a evitar. Las de cada marca y cada estilo mandan sobre estas.'],
};

export default function App() {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const parametros = new URLSearchParams(location.search);
  const [vista, setVista] = useState(() => (VISTAS.includes(parametros.get('vista')) ? parametros.get('vista') : 'editar'));
  const [proyectoId, setProyectoId] = useState(() => parametros.get('proyecto'));

  const titulo = TITULOS[vista === 'comunidad' && !config?.publica ? 'buzon' : vista];

  const cargarConfig = () => api.config().then((c) => { fijarCarpetas(c.carpetas); setConfig(c); }).catch((e) => setError(e.message));
  useEffect(() => { cargarConfig(); }, []);

  // La vista y el proyecto quedan en la dirección: al recargar se vuelve al mismo lugar.
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    p.set('vista', vista);
    if (vista === 'revisar' && proyectoId) p.set('proyecto', proyectoId); else p.delete('proyecto');
    if (vista !== 'marcas') p.delete('marca'); // la marca abierta la maneja la pantalla de Marcas
    if (vista !== 'estilos') p.delete('estilo'); // y el estilo abierto, la de Estilos
    if (vista !== 'motion') p.delete('recurso'); // y el recurso abierto, la de Motion
    history.replaceState(null, '', `?${p}`);
  }, [vista, proyectoId]);

  if (error) return <div className="aviso-error">{error}</div>;
  if (!config) return <div className="cargando">Cargando…</div>;
  if (config.primerArranque) return <PrimerArranque onListo={cargarConfig} />;

  return (
    <div className="app-panel">
      <Navegacion vista={vista} onVista={setVista} publica={config.publica} />
      <main className="contenido">
        {vista === 'editar' && config.publica && <InvitacionTutorial onVer={() => setVista('tutorial')} />}
        {vista === 'editar' && <Editar onVerTablero={(id) => { if (id) setProyectoId(id); setVista('revisar'); }} />}
        {vista === 'revisar' && <Revisar config={config} proyectoId={proyectoId} onProyecto={setProyectoId} onConfig={cargarConfig} />}
        {titulo && (
          <div className="pagina-titulo entrada">
            <div><h1>{titulo[0]}</h1><p>{titulo[1]}</p></div>
          </div>
        )}
        {vista === 'marcas' && <Marcas config={config} />}
        {vista === 'estilos' && <Estilos onCrear={() => setVista('creador')} />}
        {vista === 'creador' && <Creador onConexiones={() => setVista('conexiones')} onEstilo={(id) => { const p = new URLSearchParams(location.search); p.set('estilo', id); history.replaceState(null, '', `?${p}`); setVista('estilos'); }} />}
        {vista === 'motion' && <Motion />}
        {vista === 'reglas' && <Reglas />}
        {vista === 'versiones' && <Versiones />}
        {vista === 'tutorial' && <Tutorial />}
        {vista === 'conexiones' && <Conexiones />}
        {vista === 'comunidad' && (config.publica ? <Comunidad /> : <Buzon onCambio={() => window.dispatchEvent(new Event('buzon'))} />)}
      </main>
    </div>
  );
}
