import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { biblioteca, urlMiniaturaEstilo } from '../../api.js';
import VozAvatar from './VozAvatar.jsx';
import TemaMarca from './TemaMarca.jsx';

// Preferencias de la agencia para la marca (lo que antes era la receta de cada proyecto).
export default function Preferencias({ marca, onCambio }) {
  const [p, setP] = useState(() => ({ motorVoz: '', vozElevenlabs: '', avatarHeygen: '', ...marca.preferencias }));
  const [estilos, setEstilos] = useState([]);
  const [aviso, setAviso] = useState('');
  useEffect(() => { biblioteca.estilos().then(setEstilos); }, []);
  useEffect(() => { setP({ motorVoz: '', vozElevenlabs: '', avatarHeygen: '', ...marca.preferencias }); }, [marca.id]);

  const cambiar = (campo, valor) => setP((x) => ({ ...x, [campo]: valor }));
  const alternarEstilo = (id) => cambiar('estilos', p.estilos.includes(id) ? p.estilos.filter((x) => x !== id) : [...p.estilos, id]);
  const cambios = JSON.stringify(p) !== JSON.stringify({ motorVoz: '', vozElevenlabs: '', avatarHeygen: '', ...marca.preferencias });
  const guardar = async () => {
    try { onCambio(await biblioteca.guardarPreferencias(marca.id, p)); setAviso('Preferencias guardadas.'); } catch (e) { setAviso(e.message); }
  };

  return (
    <div className="preferencias">
      <section className="card bloque-marca">
        <h3>Estilos aprobados <span className="contador-chico">{p.estilos.length}</span></h3>
        <p className="sub">Los que el cliente ya aprobó. Cuando el estilo queda en “que elija el editor”, elige entre estos.</p>
        <div className="grilla-estilos-marca">
          {estilos.map((e) => (
            <button key={e.id} className={`estilo-tile pozo ${p.estilos.includes(e.id) ? 'elegida' : ''}`} onClick={() => alternarEstilo(e.id)} title={e.resumen}>
              <img src={urlMiniaturaEstilo(e.id)} alt="" loading="lazy" />
              <span className="tile-texto">
                <span className="tile-codigo">{e.familia === 'clientes' ? e.id : e.familia}</span>
                <span className="tile-nombre">{e.nombre}</span>
              </span>
              {p.estilos.includes(e.id) && <span className="tile-check"><Check size={14} strokeWidth={2.5} /></span>}
            </button>
          ))}
        </div>
      </section>

      <VozAvatar p={p} cambiar={cambiar} />

      <TemaMarca marca={marca} tema={p.tema} onTema={(t) => cambiar('tema', t)} />

      <section className="card bloque-marca">
        <h3>Música, entrega y notas</h3>
        <div className="dos-campos">
          <label>Música<input type="text" value={p.musica} placeholder="Ej.: música (ADS) de la carpeta de Alen" onChange={(e) => cambiar('musica', e.target.value)} /></label>
          <label>Carpeta de entrega<input type="text" value={p.entregas} placeholder={`${marca.carpeta}/ENTREGADOS`} onChange={(e) => cambiar('entregas', e.target.value)} /></label>
        </div>
        <label>Notas para el editor<textarea rows={4} value={p.notas} placeholder="Cualquier indicación para todos los videos de esta marca" onChange={(e) => cambiar('notas', e.target.value)} /></label>
      </section>

      <div className={`card barra-guardar ${cambios ? 'con-cambios' : ''}`}>
        <span className="sub">{cambios ? 'Hay cambios sin guardar.' : aviso || 'El editor lee estas preferencias junto con el brand book y las reglas.'}</span>
        <button className="btn" disabled={!cambios} onClick={guardar}>Guardar preferencias</button>
      </div>
    </div>
  );
}
