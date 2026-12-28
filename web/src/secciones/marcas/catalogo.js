// Catálogo para crear una marca desde cero: letras gratuitas de Google Fonts, combinaciones y paletas.
// Las letras son las mismas que sabe cargar el motor (motor/src/g/tema.ts): si sumás una acá, sumala allá.
export const FUENTES = ['Inter', 'Montserrat', 'Poppins', 'Roboto', 'Open Sans', 'Lato', 'Raleway', 'Nunito', 'Work Sans', 'DM Sans', 'Manrope', 'Plus Jakarta Sans', 'Outfit', 'Sora', 'Rubik', 'Space Grotesk', 'Barlow',
  'Oswald', 'Bebas Neue', 'Anton', 'Archivo Black', 'Playfair Display', 'DM Serif Display', 'Marcellus', 'Cormorant Garamond', 'Libre Baskerville', 'Lora', 'Merriweather', 'Noto Serif'];

// [id, nombre, cómo se siente, títulos, frases, subtítulos]
export const COMBINACIONES = [
  ['moderna', 'Moderna', 'Limpia, va con todo', 'Inter', 'Inter', 'Inter'],
  ['geometrica', 'Geométrica', 'Actual y amable', 'Poppins', 'Open Sans', 'Poppins'],
  ['corporativa', 'Corporativa', 'Seria y clara', 'Montserrat', 'Open Sans', 'Montserrat'],
  ['tecnologica', 'Tecnológica', 'Software, servicios digitales', 'Space Grotesk', 'Inter', 'Space Grotesk'],
  ['cercana', 'Cercana', 'Redondeada y simpática', 'Nunito', 'Nunito', 'Nunito'],
  ['impacto', 'Impacto', 'Ofertas y titulares fuertes', 'Anton', 'Roboto', 'Roboto'],
  ['condensada', 'Condensada', 'Títulos altos y directos', 'Bebas Neue', 'Montserrat', 'Montserrat'],
  ['industrial', 'Industrial', 'Obra, fábrica, oficios', 'Oswald', 'Barlow', 'Barlow'],
  ['clasica', 'Clásica premium', 'Lujo, moda, inmuebles', 'Playfair Display', 'Lato', 'Lato'],
  ['estetica', 'Estética', 'Belleza y bienestar', 'Marcellus', 'Cormorant Garamond', 'Montserrat'],
  ['editorial', 'Editorial', 'Revista, contenido', 'DM Serif Display', 'DM Sans', 'DM Sans'],
  ['liviana', 'Liviana', 'Fina y delicada', 'Raleway', 'Lora', 'Raleway'],
].map(([id, nombre, detalle, titulo, texto, subtitulo]) => ({ id, nombre, detalle, titulo, texto, subtitulo }));

// [id, nombre, para qué va bien, principal, acento, oscuro, claro]
export const PALETAS = [
  ['azul-noche', 'Azul noche', 'Tecnología, servicios', '#549EFF', '#8FE3FF', '#060A12', '#EAF2FF'],
  ['marino-dorado', 'Marino y dorado', 'Finanzas, legales', '#D4AF37', '#6FA8DC', '#0B1B33', '#F2F6FB'],
  ['negro-dorado', 'Negro y dorado', 'Estética, lujo', '#D7B46A', '#B98B4E', '#0B0805', '#F4ECDD'],
  ['blanco-negro', 'Blanco y negro', 'Minimalista', '#FFFFFF', '#9A9A9A', '#0A0A0A', '#F5F5F5'],
  ['grafito', 'Grafito y naranja', 'Industria, talleres', '#F2A33A', '#C7CED6', '#0E1114', '#F4F6F8'],
  ['amarillo-obra', 'Amarillo obra', 'Construcción', '#FFC400', '#FF7A00', '#111111', '#FAFAF5'],
  ['terracota', 'Terracota', 'Arquitectura, decoración', '#E0794F', '#E9C9A0', '#1C0F0A', '#FBF1E8'],
  ['naranja', 'Naranja energía', 'Deporte, gimnasios', '#FF8A1F', '#FFD166', '#150B03', '#FFF5EA'],
  ['rojo', 'Rojo fuerte', 'Gastronomía, ofertas', '#FF5A4F', '#FFC145', '#140606', '#FFF4EE'],
  ['cafe', 'Crema y café', 'Cafeterías, artesanal', '#D2A679', '#A8744A', '#1B110B', '#F8EFE4'],
  ['bosque', 'Verde bosque', 'Naturaleza, jardinería', '#5FB87A', '#C9A66B', '#0A1710', '#EEF5EC'],
  ['oliva', 'Oliva natural', 'Orgánico, alimentos', '#A9B665', '#E3C77B', '#14160B', '#F6F5E8'],
  ['lima', 'Lima digital', 'Marcas jóvenes', '#B8F23C', '#3CF2C5', '#0A0F06', '#F6FFE6'],
  ['turquesa', 'Turquesa', 'Salud, odontología', '#2EC4B6', '#A7F0E3', '#04161A', '#EBFBF9'],
  ['coral', 'Coral y mar', 'Turismo, verano', '#FF7F6B', '#3EC6D8', '#07191F', '#FFF6F3'],
  ['celeste', 'Celeste y sol', 'Infantil, educación', '#5CC8F5', '#FFD85C', '#071A2B', '#F2FBFF'],
  ['rosa', 'Rosa suave', 'Belleza, moda', '#F48FB1', '#F9D5C2', '#1D0C14', '#FFF3F6'],
  ['bordo', 'Bordó y arena', 'Vinos, eventos', '#E0728A', '#D9B28C', '#1A070C', '#FBF0F1'],
  ['lila', 'Lila calma', 'Bienestar, terapias', '#C3A6E8', '#F3C6D8', '#150F1E', '#F8F4FC'],
  ['violeta', 'Violeta moderno', 'Creativos, apps', '#9B7BFF', '#FF8AD8', '#0D0820', '#F3EFFF'],
].map(([id, nombre, detalle, principal, acento, oscuro, claro]) => ({ id, nombre, detalle, colores: { principal, acento, oscuro, claro } }));

export const TONOS = [
  ['Cercano', 'Habla de vos, simple y cálido, como a un conocido.'],
  ['Profesional', 'Claro y ordenado, con seguridad y sin tecnicismos.'],
  ['Premium', 'Sobrio y cuidado, pocas palabras, sin gritar ofertas.'],
  ['Directo', 'Frases cortas, va al punto y dice qué hacer.'],
  ['Divertido', 'Con humor y energía, sin perder el mensaje.'],
  ['Didáctico', 'Explica paso a paso y con ejemplos concretos.'],
];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const mezclar = (a, b, k) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k));
// Contraste entre dos colores (WCAG): menos de 4,5 cuesta leerlo.
export function contraste(a, b) {
  const l = (h) => { const [r, g, z] = rgb(h).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * z; };
  const [x, y] = [l(a), l(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// Los cuatro colores elegidos → los roles que usan los estilos (preferencias.tema) y los colores del brand book.
export const temaDeColores = (c, letras) => ({
  fondo: c.oscuro, brillo: mezclar(c.oscuro, c.principal, 0.2), principal: c.principal, claro: mezclar(c.principal, '#FFFFFF', 0.6),
  neutro: mezclar(c.oscuro, '#808080', 0.35), texto: c.claro,
  fuenteTitulo: letras.titulo, fuenteTexto: letras.texto, fuenteSubtitulo: letras.subtitulo,
});
export const coloresDeFicha = (c) => [
  { nombre: 'Principal', hex: c.principal, uso: 'Títulos, números y botones' },
  { nombre: 'Acento', hex: c.acento, uso: 'Detalles y resaltados' },
  { nombre: 'Oscuro', hex: c.oscuro, uso: 'Fondos' },
  { nombre: 'Claro', hex: c.claro, uso: 'Textos sobre fondo oscuro' },
];
export const tipografiasDeFicha = (l) => [
  { nombre: l.titulo, uso: 'Títulos' }, { nombre: l.texto, uso: 'Frases y textos' }, { nombre: l.subtitulo, uso: 'Subtítulos' },
].filter((t, i, todas) => todas.findIndex((x) => x.nombre === t.nombre) === i);

// Carga las letras para mostrarlas en pantalla (una sola vez).
export function cargarLetras() {
  if (document.getElementById('letras-marca')) return;
  const l = document.createElement('link');
  l.id = 'letras-marca'; l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?${FUENTES.map((f) => `family=${f.replace(/ /g, '+')}`).join('&')}&display=swap`;
  document.head.append(l);
}
