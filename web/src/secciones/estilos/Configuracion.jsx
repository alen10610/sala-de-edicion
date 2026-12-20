import React, { useState } from 'react';
import { Save, Code } from 'lucide-react';
import { biblioteca } from '../../api.js';

// Nombres claros para las medidas de estilo.json (las que no están acá se muestran con su clave).
const ETIQUETAS = {
  y_titulo: 'Altura del título', y_video: 'Altura del video', alto_video: 'Alto del video', y_subs: 'Altura de los subtítulos',
  y_grilla: 'Altura de la grilla', blur_grilla: 'Desenfoque de la grilla', fuente: 'Fuente', tamano: 'Tamaño de letra',
  y_base: 'Altura de la base', sombra: 'Sombra', y_centro: 'Altura del centro', max_palabras: 'Máximo de palabras por subtítulo',
  max_caracteres: 'Máximo de caracteres por subtítulo', ancho_camara: 'Ancho de la cámara', sep_titulo: 'Separación del título',
  sep_subs: 'Separación de los subtítulos', desplazamiento: 'Desplazamiento', escala: 'Escala (zoom)', alto_salida: 'Alto de salida',
  y_contenido: 'Altura del contenido', blur: 'Desenfoque del fondo', radio_esquinas: 'Radio de las esquinas',
  pausa_max: 'Pausa máxima entre frases (s)', margen: 'Margen en cada corte (s)',
};
const BLOQUES = { dividido: 'Diseño dividido', titulo: 'Título', subtitulos: 'Subtítulos', horizontal: 'Diseño horizontal', encuadre: 'Encuadre', cortes: 'Cortes' };
const esColor = (v) => typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v);
const etiqueta = (k) => ETIQUETAS[k] || k.replace(/_/g, ' ');

function Campo({ clave, valor, onChange }) {
  if (typeof valor === 'boolean') {
    return (
      <div className="campo-config">
        <span>{etiqueta(clave)}</span>
        <label className="interruptor-panel"><input type="checkbox" checked={valor} onChange={(e) => onChange(e.target.checked)} /><span /></label>
      </div>
    );
  }
  if (typeof valor === 'number') {
    return (
      <label className="campo-config">
        <span>{etiqueta(clave)}</span>
        <input type="number" step="any" value={valor} onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))} />
      </label>
    );
  }
  if (typeof valor === 'string') {
    return (
      <label className="campo-config">
        <span>{etiqueta(clave)}</span>
        <span className="campo-con-color">
          {esColor(valor) && <input type="color" value={valor.slice(0, 7)} onChange={(e) => onChange(e.target.value)} />}
          <input type="text" value={valor} onChange={(e) => onChange(e.target.value)} />
        </span>
      </label>
    );
  }
  return null; // listas y objetos anidados: se editan en "Ver como JSON"
}

function Bloque({ estilo, clave, valor, onGuardado }) {
  const [datos, setDatos] = useState(valor);
  const [json, setJson] = useState(false);
  const [texto, setTexto] = useState(JSON.stringify(valor, null, 2));
  const [aviso, setAviso] = useState('');
  const simple = datos && typeof datos === 'object' && !Array.isArray(datos);
  const complejos = simple ? Object.entries(datos).filter(([, v]) => v !== null && typeof v === 'object') : [];
  const cambiado = JSON.stringify(datos) !== JSON.stringify(valor) || (json && texto !== JSON.stringify(valor, null, 2));

  const guardar = async () => {
    setAviso('');
    try {
      const nuevo = json ? JSON.parse(texto) : datos;
      const e = await onGuardado(await biblioteca.guardarParametros(estilo.id, clave, nuevo));
      setDatos(nuevo); setTexto(JSON.stringify(nuevo, null, 2));
      setAviso('Guardado.');
      return e;
    } catch (e) {
      setAviso(e instanceof SyntaxError ? 'El JSON no es válido (revisá comas y llaves).' : e.message);
    }
    return null;
  };

  return (
    <section className="card bloque-marca">
      <h3>
        {BLOQUES[clave] || clave}
        <button className={`btn-ghost chico boton-json ${json ? 'activo' : ''}`} onClick={() => { setJson(!json); setTexto(JSON.stringify(datos, null, 2)); }}>
          <Code size={14} /> {json ? 'Ver campos' : 'Ver como JSON'}
        </button>
      </h3>
      {json || !simple
        ? <textarea className="texto-codigo" rows={Math.min(16, texto.split('\n').length + 1)} value={texto} onChange={(e) => setTexto(e.target.value)} />
        : (
          <div className="grilla-config">
            {Object.entries(datos).map(([k, v]) => (
              <Campo key={k} clave={k} valor={v} onChange={(nv) => setDatos((d) => ({ ...d, [k]: nv }))} />
            ))}
            {complejos.length > 0 && <p className="nota-marca">{complejos.map(([k]) => k).join(', ')}: se editan en “Ver como JSON”.</p>}
          </div>
        )}
      <div className="pie-bloque">
        {aviso && <span className={aviso === 'Guardado.' ? 'ok-chico' : 'aviso'}>{aviso}</span>}
        <button className="btn chico" disabled={!cambiado} onClick={guardar}><Save size={15} /> Guardar {(BLOQUES[clave] || clave).toLowerCase()}</button>
      </div>
    </section>
  );
}

// Configuración: las medidas del estilo que lee el script de armado (por ahora, los reels en estilo.json).
export default function Configuracion({ estilo, onCambio }) {
  return (
    <div className="pestana-estilo">
      <p className="nota-marca">Medidas en píxeles sobre un video de 1080 × 1920. Se guardan en <code>{estilo.rutaParametros}</code>: cada bloque se guarda por separado y el resto del archivo queda igual. Algunas medidas las comparten varios estilos de reels.</p>
      {Object.entries(estilo.parametros).map(([clave, valor]) => (
        <Bloque key={clave} estilo={estilo} clave={clave} valor={valor} onGuardado={async (e) => { onCambio(e); return e; }} />
      ))}
    </div>
  );
}
