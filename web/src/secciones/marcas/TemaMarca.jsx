import React from 'react';
import { Palette, Wand2 } from 'lucide-react';

// Colores y letras que usan los estilos "con roles" (p. ej. G · Placas premium): el estilo pone la forma,
// la marca pone la paleta. Se guarda en preferencias.tema y viaja en cada pedido de Editar como pedido.tema.
const ROLES = [
  ['fondo', 'Fondo', 'Lo más oscuro de las placas (bordes)'],
  ['brillo', 'Luz del fondo', 'El centro iluminado de la placa principal'],
  ['principal', 'Principal', 'Números y promesas (el dorado de Ave)'],
  ['claro', 'Principal claro', 'Brillo del texto y partículas'],
  ['neutro', 'Placa de pausa', 'Fondo de las frases y objeciones (el gris)'],
  ['texto', 'Texto de pausa', 'Letra sobre la placa de pausa (el crema)'],
];
const LETRAS = [
  ['fuenteTitulo', 'Letra de títulos'],
  ['fuenteTexto', 'Letra de frases'],
  ['fuenteSubtitulo', 'Letra de subtítulos'],
];
// Las mismas que sabe cargar el estilo en Remotion (remotion-collage/src/g/tema.ts).
export const FUENTES = ['Inter', 'Montserrat', 'Barlow', 'Marcellus', 'Cormorant Garamond', 'Playfair Display', 'Libre Baskerville', 'Lora', 'Noto Serif'];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const luz = (h) => { const [r, g, b] = rgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const satur = (h) => { const c = rgb(h); return Math.max(...c) - Math.min(...c); };
const mezclar = (a, b, k) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k));

// Propuesta a partir de la paleta del brand book: lo más oscuro de fondo, lo más saturado de principal, lo más claro de texto.
export function sugerirTema(colores, fuentes) {
  const hs = (colores || []).map((c) => c.hex).filter((h) => /^#[0-9a-f]{6}$/i.test(h));
  if (!hs.length) return null;
  const oscuro = [...hs].sort((a, b) => luz(a) - luz(b))[0];
  const principal = [...hs].sort((a, b) => satur(b) - satur(a))[0];
  const claro = [...hs].sort((a, b) => luz(b) - luz(a))[0];
  const fondo = luz(oscuro) < 40 ? oscuro : mezclar(oscuro, '#000000', 0.7);
  const nombres = (fuentes || []).map((f) => FUENTES.find((x) => String(f.nombre || '').toLowerCase().includes(x.toLowerCase()))).filter(Boolean);
  return {
    fondo, brillo: mezclar(fondo, principal, 0.3), principal, claro: mezclar(principal, '#FFFFFF', 0.6),
    neutro: mezclar(oscuro, '#808080', 0.55), texto: luz(claro) > 200 ? claro : '#F2F2F2',
    fuenteTitulo: nombres[0] || 'Inter', fuenteTexto: nombres[1] || nombres[0] || 'Inter', fuenteSubtitulo: nombres[0] || 'Inter',
  };
}

export default function TemaMarca({ marca, tema = {}, onTema }) {
  const t = tema || {};
  const cambiar = (k, v) => onTema({ ...t, [k]: v });
  const sugerido = sugerirTema(marca.ficha.colores, marca.ficha.tipografias);
  const completo = ROLES.every(([k]) => t[k]);
  return (
    <section className="card bloque-marca">
      <h3><Palette size={17} /> Colores y letras para los estilos</h3>
      <p className="sub">Los estilos que se adaptan a la marca (como «G · Placas premium») toman la forma del estilo y estos colores y letras. Mismo estilo, otra marca, otra paleta.</p>

      <div className="tema-vista" style={{ background: `radial-gradient(ellipse 80% 70% at 50% 45%, ${t.brillo || '#333'} 0%, ${t.fondo || '#111'} 80%)` }}>
        <span style={{ fontFamily: t.fuenteTitulo, color: t.principal || '#fff' }}>De 20 a 40 turnos</span>
        <span className="tema-pausa" style={{ background: t.neutro || '#666', color: t.texto || '#fff', fontFamily: t.fuenteTexto }}>"Una frase de pausa"</span>
      </div>

      <div className="tema-roles">
        {ROLES.map(([k, titulo, ayuda]) => (
          <label key={k} className="pozo tema-rol" title={ayuda}>
            <input type="color" value={t[k] || '#000000'} onChange={(e) => cambiar(k, e.target.value.toUpperCase())} />
            <span className="fila-texto"><span className="fila-titulo">{titulo}</span><span className="fila-sub">{t[k] || 'sin elegir'}</span></span>
            {marca.ficha.colores.length > 0 && (
              <span className="tema-muestras">{marca.ficha.colores.map((c) => <button key={c.hex + c.nombre} type="button" title={`${c.nombre} · ${c.hex}`} style={{ background: c.hex }} onClick={(e) => { e.preventDefault(); cambiar(k, c.hex.toUpperCase()); }} />)}</span>
            )}
          </label>
        ))}
      </div>
      <div className="dos-campos tres">
        {LETRAS.map(([k, titulo]) => (
          <label key={k}>{titulo}
            <select value={t[k] || ''} onChange={(e) => cambiar(k, e.target.value)}>
              <option value="">La del estilo</option>
              {FUENTES.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="pie-bloque">
        <span className="sub">{completo ? 'Listo: los estilos con roles usan esta paleta.' : 'Si falta algún color, el estilo usa el de Alen (azul y negro).'}</span>
        {sugerido && <button className="btn-ghost chico" onClick={() => onTema({ ...sugerido, ...Object.fromEntries(Object.entries(t).filter(([, v]) => v)) })}><Wand2 size={14} /> Completar desde la paleta</button>}
      </div>
    </section>
  );
}
