import React, { useState } from 'react';
import { Save, Check } from 'lucide-react';
import { biblioteca } from '../../api.js';

// Qué herramientas usa el estilo y para qué. El agente editor arranca por estas cuando arma un video con este estilo.
export default function Herramientas({ estilo, catalogo, onCambio }) {
  const [lista, setLista] = useState(estilo.herramientas);
  const [aviso, setAviso] = useState('');
  const fijo = estilo.original;
  const elegida = (id) => lista.find((h) => h.id === id);
  const cambiado = JSON.stringify(lista) !== JSON.stringify(estilo.herramientas);

  const alternar = (id) => setLista((l) => (l.some((h) => h.id === id) ? l.filter((h) => h.id !== id) : [...l, { id, uso: '' }]));
  const uso = (id, texto) => setLista((l) => l.map((h) => (h.id === id ? { ...h, uso: texto } : h)));
  const guardar = async () => {
    setAviso('');
    try { onCambio(await biblioteca.actualizarEstilo(estilo.id, { herramientas: lista })); setAviso('Guardado.'); }
    catch (e) { setAviso(e.message); }
  };

  return (
    <div className="pestana-estilo">
      <section className="card bloque-marca">
        <h3>Herramientas del estilo <span className="contador-chico">{lista.length}</span></h3>
        <p className="sub">{fijo ? 'Las que usa este estilo y para qué.' : 'Prendé las que usa este estilo y anotá para qué. El editor las toma de acá (y los pasos, de la ficha).'}</p>
        <div className="grilla-herramientas">
          {catalogo.filter((h) => !fijo || elegida(h.id)).map((h) => {
            const activa = elegida(h.id);
            return (
              <div key={h.id} className={`pozo herramienta ${activa ? 'elegida' : ''}`}>
                <button className="herramienta-cabeza" disabled={fijo} onClick={() => alternar(h.id)}>
                  <span className={`herramienta-check ${activa ? 'activa' : ''}`}>{activa && <Check size={13} strokeWidth={2.5} />}</span>
                  <span className="fila-texto">
                    <span className="fila-titulo">{h.nombre} <span className="herramienta-tipo">{h.tipo}</span></span>
                    <span className="fila-sub">{h.detalle}</span>
                  </span>
                </button>
                {activa && <input type="text" placeholder="Para qué se usa en este estilo" value={activa.uso} readOnly={fijo} onChange={(e) => uso(h.id, e.target.value)} />}
              </div>
            );
          })}
        </div>
        {!fijo && <div className="pie-bloque">
          {aviso && <span className={aviso === 'Guardado.' ? 'ok-chico' : 'aviso'}>{aviso}</span>}
          <button className="btn chico" disabled={!cambiado} onClick={guardar}><Save size={15} /> Guardar herramientas</button>
        </div>}
      </section>
    </div>
  );
}
