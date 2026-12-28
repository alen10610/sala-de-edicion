// Creador de estilos: tutorial, formulario guiado y seguimiento. El estilo lo arma el Claude de la persona,
// pero todo se pide, se mira y se corrige desde acá.
import React, { useEffect, useState } from 'react';
import { BookOpen, ListChecks, WandSparkles } from 'lucide-react';
import { api, biblioteca } from '../../api.js';
import Tutorial from './Tutorial.jsx';
import NuevoEstilo from './NuevoEstilo.jsx';
import MisEstilos from './MisEstilos.jsx';
import '../marcas/marcas.css';
import './creador.css';

export default function Creador({ onEstilo, onConexiones }) {
  const [parte, setParte] = useState('tutorial');
  const [pedidos, setPedidos] = useState([]);
  const [estilos, setEstilos] = useState([]);
  const cargar = () => Promise.all([
    api.cola().then((c) => setPedidos(c.filter((p) => p.tipo === 'estilo').reverse())),
    biblioteca.estilos().then(setEstilos),
  ]).catch(() => {});
  useEffect(() => { cargar(); const t = setInterval(cargar, 6000); return () => clearInterval(t); }, []);
  const abiertos = pedidos.filter((p) => p.estado !== 'hecho').length;
  const PARTES = [['tutorial', 'Cómo se hace', BookOpen], ['crear', 'Crear un estilo', WandSparkles], ['mios', 'Mis estilos', ListChecks]];
  return (
    <div className="creador entrada">
      <nav className="segmentos pestanas-marca">
        {PARTES.map(([id, texto, Icono]) => (
          <button key={id} className={parte === id ? 'activo' : ''} onClick={() => setParte(id)}><Icono size={14} /> {texto}{id === 'mios' && abiertos > 0 && <span className="cuenta">{abiertos}</span>}</button>
        ))}
      </nav>
      {parte === 'tutorial' && <Tutorial onCrear={() => setParte('crear')} onMios={() => setParte('mios')} onConexiones={onConexiones} />}
      {parte === 'crear' && <NuevoEstilo onListo={() => { cargar(); setParte('mios'); }} onTutorial={() => setParte('tutorial')} />}
      {parte === 'mios' && <MisEstilos pedidos={pedidos} estilos={estilos} onCambio={cargar} onEstilo={onEstilo} onCrear={() => setParte('crear')} />}
    </div>
  );
}
