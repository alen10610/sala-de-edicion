import React, { useState } from 'react';
import { FolderPlus } from 'lucide-react';
import Tablero from './Tablero.jsx';
import Visor from './Visor.jsx';
import NuevaPieza from './crudo/NuevaPieza.jsx';
import NuevoProyecto from './crudo/NuevoProyecto.jsx';
import FragmentosSemana from './fragmentos/FragmentosSemana.jsx';
import VisorCarrusel from './carruseles/VisorCarrusel.jsx';
import NuevoCarrusel from './carruseles/NuevoCarrusel.jsx';

// Revisar: los videos de cada proyecto (tablero + visor con comentarios). Mismo funcionamiento que antes;
// el selector junta todos los proyectos agrupados por espacio.
export default function Revisar({ config, proyectoId, onProyecto, onConfig }) {
  const [piezaId, setPiezaId] = useState(null);
  const [creando, setCreando] = useState(null); // null | 'pieza' | 'fragmentos' | 'carrusel' | 'proyecto'

  const todos = config.espacios.flatMap((e) => e.proyectos.map((p) => ({ ...p, espacio: e.id })));
  const proyecto = todos.find((p) => p.id === proyectoId) || todos[0];
  const espacio = config.espacios.find((e) => e.id === proyecto?.espacio);
  // Los fragmentos de la semana viven en el proyecto de reels del espacio (también los usa el de carruseles).
  const proyectoReels = espacio?.proyectos.find((p) => p.tipo === 'reels');
  const elegir = (id) => { onProyecto(id); setPiezaId(null); setCreando(null); };

  return (
    <div className="revisar">
      <div className="pagina-titulo entrada">
        <div>
          <h1>Revisar</h1>
          <p>Mirá cada versión, comentá en el tiempo y aprobá. Lo que pidas rehacer vuelve a la cola del editor.</p>
        </div>
        <div className="revisar-acciones">
          <select value={proyecto?.id} onChange={(e) => elegir(e.target.value)} aria-label="Proyecto">
            {config.espacios.map((e) => (
              <optgroup key={e.id} label={e.nombre}>
                {e.proyectos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </optgroup>
            ))}
          </select>
          <button className="btn-ghost chico" onClick={() => { setPiezaId(null); setCreando('proyecto'); }}>
            <FolderPlus size={15} strokeWidth={1.75} /> Proyecto
          </button>
        </div>
      </div>

      {creando === 'proyecto' && (
        <NuevoProyecto
          espacio={espacio}
          onCerrar={async (nuevo) => {
            if (nuevo) { await onConfig(); elegir(nuevo.id); }
            setCreando(null);
          }}
        />
      )}
      {creando === 'pieza' && proyecto && <NuevaPieza proyecto={proyecto} onCerrar={() => setCreando(null)} />}
      {creando === 'fragmentos' && proyecto && (
        <FragmentosSemana proyecto={proyectoReels || proyecto} destinoInicial={proyecto.tipo === 'carruseles' ? 'carrusel' : 'reel'} onCerrar={() => setCreando(null)} />
      )}
      {creando === 'carrusel' && proyecto && <NuevoCarrusel proyecto={proyecto} onCerrar={() => setCreando(null)} onFragmentos={() => setCreando('fragmentos')} />}

      {!creando && !proyecto && <div className="vacio">Todavía no hay proyectos. Creá uno con “Proyecto”.</div>}
      {!creando && proyecto && !piezaId && (
        <Tablero proyecto={proyecto} estados={config.estados} onAbrir={setPiezaId}
          onNuevaPieza={proyecto.tipo !== 'carruseles' ? () => setCreando('pieza') : undefined}
          onNuevoCarrusel={proyecto.tipo === 'carruseles' ? () => setCreando('carrusel') : undefined}
          onFragmentos={proyecto.tipo === 'reels' || (proyecto.tipo === 'carruseles' && proyectoReels) ? () => setCreando('fragmentos') : undefined} />
      )}
      {!creando && proyecto && piezaId && proyecto.tipo !== 'carruseles' && (
        <Visor proyecto={proyecto} piezaId={piezaId} estados={config.estados} onVolver={() => setPiezaId(null)} />
      )}
      {!creando && proyecto && piezaId && proyecto.tipo === 'carruseles' && (
        <VisorCarrusel proyecto={proyecto} piezaId={piezaId} estados={config.estados} onVolver={() => setPiezaId(null)} />
      )}
    </div>
  );
}
