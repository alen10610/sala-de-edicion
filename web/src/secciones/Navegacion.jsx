import React, { useEffect, useState } from 'react';
import { Clapperboard, MonitorPlay, Palette, Layers, ScrollText, History, Plug, WandSparkles, MessagesSquare, PlayCircle } from 'lucide-react';
import { api, comunidad, editar } from '../api.js';
import ColaEditor from './cola/ColaEditor.jsx';
import { BarraAvance, useTrabajo } from './cola/Trabajo.jsx';
import BotonTema from '../BotonTema.jsx';
import Avisos from './conexiones/Avisos.jsx';
import { UsoRiel } from './conexiones/Uso.jsx';
import { useNovedades } from './versiones/Novedades.jsx';

export const SECCIONES = [
  { id: 'editar', texto: 'Editar', icono: Clapperboard, ayuda: 'Guion + estilo + marca' },
  { id: 'revisar', texto: 'Revisar', icono: MonitorPlay, ayuda: 'Videos para ver y aprobar' },
  { id: 'marcas', texto: 'Marcas', icono: Palette, ayuda: 'Brand book y reglas de cada cliente' },
  { id: 'estilos', texto: 'Estilos', icono: Layers, ayuda: 'Catálogo de estilos de edición' },
  { id: 'creador', texto: 'Creador de estilos', icono: WandSparkles, ayuda: 'Creá tus propios estilos' },
  { id: 'reglas', texto: 'Reglas', icono: ScrollText, ayuda: 'Reglas generales de la app' },
  { id: 'conexiones', texto: 'Conexiones', icono: Plug, ayuda: 'Tu Claude y tus herramientas' },
  { id: 'versiones', texto: 'Versiones', icono: History, ayuda: 'Guardar, volver atrás o a la versión original' },
  { id: 'tutorial', texto: 'Cómo se usa', icono: PlayCircle, ayuda: 'Tutorial en video', soloPublica: true },
  { id: 'comunidad', texto: 'Comunidad', icono: MessagesSquare, ayuda: 'Mandá tus ideas y comentarios' },
];

// Marca del panel Digitalia: curva luminosa con un punto de luz que la recorre.
const CURVA = 'M 4 33 C 13 35, 20 31, 25 21 C 29 13, 32 8, 36 8 C 40 8, 42 17, 45 24 C 48 30, 51 32, 56 32';
export function MarcaAnimada() {
  return (
    <span className="marca-animada" aria-hidden>
      <svg width="60" height="44" viewBox="0 0 60 44">
        <defs>
          <linearGradient id="marca-linea" x1="0" x2="1">
            <stop offset="0" stopColor="#549EFF" stopOpacity="0.15" />
            <stop offset="0.55" stopColor="#549EFF" />
            <stop offset="1" stopColor="#549EFF" stopOpacity="0.3" />
          </linearGradient>
          <filter id="marca-glow" x="-30%" y="-60%" width="160%" height="220%">
            <feGaussianBlur stdDeviation="1.6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <path d={CURVA} fill="none" stroke="url(#marca-linea)" strokeWidth="2" strokeLinecap="round" filter="url(#marca-glow)" />
      </svg>
      <span className="marca-punto" style={{ offsetPath: `path("${CURVA}")` }} />
    </span>
  );
}

export default function Navegacion({ vista, onVista, publica }) {
  const [pendientes, setPendientes] = useState(0);
  const [enProceso, setEnProceso] = useState(0);
  const [guionesNuevos, setGuionesNuevos] = useState(0);
  const [preguntas, setPreguntas] = useState(0);
  const [colaAbierta, setColaAbierta] = useState(false);
  const [comentarios, setComentarios] = useState(0);
  const nueva = useNovedades();
  const { trabajo } = useTrabajo();
  const enCurso = trabajo.pedidos.find((p) => p.id === trabajo.trabajando);
  const conFalla = trabajo.pedidos.some((p) => p.cola === 'pendiente' && p.estado === 'fallo');

  useEffect(() => {
    const actualizar = () => {
      api.cola().then((c) => {
        setPendientes(c.filter((p) => p.estado === 'pendiente').length);
        setEnProceso(c.filter((p) => p.estado === 'en proceso').length);
        setPreguntas(c.filter((p) => p.estado === 'esperando-respuesta').length);
      }).catch(() => {});
      editar.guiones('sin-asignar').then((g) => setGuionesNuevos(g.length)).catch(() => {});
    };
    actualizar();
    const t = setInterval(actualizar, 5000);
    return () => clearInterval(t);
  }, []);

  // Comentarios nuevos de la comunidad: solo en la Sala que los recibe
  useEffect(() => {
    if (publica) return undefined;
    const contar = () => comunidad.buzon().then((b) => setComentarios(b.comentarios.filter((c) => c.estado === 'nuevo').length)).catch(() => {});
    contar();
    const t = setInterval(contar, 10 * 60_000);
    window.addEventListener('buzon', contar);
    return () => { clearInterval(t); window.removeEventListener('buzon', contar); };
  }, [publica]);

  return (
    <aside className="riel">
      <div className="card">
        <div className="riel-marca">
          <MarcaAnimada />
          <div>
            <div className="nombre">Digitalia</div>
            <div className="sub">Sala de Edición</div>
          </div>
          <BotonTema />
        </div>
        <nav aria-label="Secciones">
          {SECCIONES.filter((s) => publica || !s.soloPublica).map(({ id, texto, icono: Icono }) => (
            <button key={id} aria-current={vista === id ? 'page' : undefined} onClick={() => onVista(id)}>
              <Icono size={18} strokeWidth={1.75} />
              {texto}
              {id === 'editar' && guionesNuevos > 0 && <span className="insignia" title="Guiones en la bandeja sin asignar">{guionesNuevos}</span>}
              {id === 'comunidad' && comentarios > 0 && <span className="insignia" title="Comentarios nuevos">{comentarios}</span>}
              {id === 'versiones' && nueva && <span className="punto-novedad" role="img" aria-label="Hay una actualización" />}
            </button>
          ))}
        </nav>
        <Avisos nueva={nueva} onConexiones={() => onVista('conexiones')} />
        <UsoRiel onAbrir={() => onVista('conexiones')} />
        <button className="riel-pie" onClick={() => setColaAbierta(true)} title="Ver la cola, contestar preguntas del editor y seguir el avance">
          <span className={`punto ${pendientes || enProceso || preguntas ? 'vivo' : ''}`} />
          <div>
            <strong>Cola del editor</strong>
            <div>
              {pendientes} {pendientes === 1 ? 'pendiente' : 'pendientes'}
              {enProceso > 0 && ` · ${enProceso} editándose`}
            </div>
            {enCurso && <span className="trabajo-paso">{enCurso.paso}</span>}
            {enCurso && <BarraAvance p={enCurso} compacta />}
            {!enCurso && conFalla && <span className="preguntas-aviso">Un pedido necesita que lo mires</span>}
            {preguntas > 0 && <span className="preguntas-aviso">{preguntas === 1 ? '1 pedido con preguntas para vos' : `${preguntas} pedidos con preguntas para vos`}</span>}
          </div>
        </button>
      </div>
      {colaAbierta && <ColaEditor onCerrar={() => setColaAbierta(false)} />}
    </aside>
  );
}
