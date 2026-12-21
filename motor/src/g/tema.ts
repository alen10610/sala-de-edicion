// Estilo G «Placas premium» (base: anuncios de Ave · Servicio HIFU, tanda 2, 04/12/2026).
// El estilo NO trae colores ni letras propios: usa ROLES que llena la marca elegida en la Sala
// (Marcas → Brand book → "Colores y letras para los estilos"). Mismo estilo, otra marca = otra paleta.
import { loadFont as barlow } from "@remotion/google-fonts/Barlow";
import { loadFont as cormorant } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as inter } from "@remotion/google-fonts/Inter";
import { loadFont as baskerville } from "@remotion/google-fonts/LibreBaskerville";
import { loadFont as lora } from "@remotion/google-fonts/Lora";
import { loadFont as marcellus } from "@remotion/google-fonts/Marcellus";
import { loadFont as montserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as notoSerif } from "@remotion/google-fonts/NotoSerif";
import { loadFont as playfair } from "@remotion/google-fonts/PlayfairDisplay";

export type Tema = {
  fondo: string; // lo más oscuro de la placa principal (bordes)
  brillo: string; // el centro iluminado de la placa principal
  principal: string; // color de los números y promesas (dorado en Ave, azul en Alen)
  claro: string; // versión clara del principal (degradé del texto, partículas)
  texto: string; // texto sobre la placa neutra (crema en Ave)
  neutro: string; // fondo de la placa de pausa (gris en Ave)
  fuenteTitulo: string; // placas principales
  fuenteTexto: string; // placa neutra (frases, objeciones)
  fuenteSubtitulo: string; // subtítulos sobre la cámara
};

/** Fuentes que el estilo sabe cargar (nombre de Google Fonts → carga). Otras caen a Inter. */
const FUENTES: Record<string, () => { fontFamily: string }> = {
  Marcellus: () => marcellus("normal", { weights: ["400"], subsets: ["latin"] }),
  "Cormorant Garamond": () => cormorant("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }),
  Inter: () => inter("normal", { weights: ["400", "600", "700", "800"], subsets: ["latin"] }),
  Montserrat: () => montserrat("normal", { weights: ["500", "700", "800"], subsets: ["latin"] }),
  Barlow: () => barlow("normal", { weights: ["400", "600", "700", "800"], subsets: ["latin"] }),
  "Libre Baskerville": () => baskerville("normal", { weights: ["400", "700"], subsets: ["latin"] }),
  Lora: () => lora("normal", { weights: ["400", "600", "700"], subsets: ["latin"] }),
  "Noto Serif": () => notoSerif("normal", { weights: ["400", "700"], subsets: ["latin"] }),
  "Playfair Display": () => playfair("normal", { weights: ["400", "600", "700"], subsets: ["latin"] }),
};
export const FUENTES_DISPONIBLES = Object.keys(FUENTES);
const cargadas = new Map<string, string>();
/** Familia CSS lista para usar (carga la fuente la primera vez). */
export const fuente = (nombre: string): string => {
  const n = FUENTES[nombre] ? nombre : "Inter";
  if (!cargadas.has(n)) cargadas.set(n, FUENTES[n]().fontFamily);
  return cargadas.get(n) as string;
};

/** Temas de ejemplo. En los pedidos de la Sala el tema viene de la marca (pedido.tema). */
export const TEMAS: Record<string, Tema> = {
  // Ave · Servicio HIFU: negro y marrón con dorado, gris con crema (lo de los anuncios originales)
  ave: { fondo: "#0B0805", brillo: "#3B2A12", principal: "#D7B46A", claro: "#F4E2B0", texto: "#F1E6D2", neutro: "#7B7B7B", fuenteTitulo: "Marcellus", fuenteTexto: "Cormorant Garamond", fuenteSubtitulo: "Libre Baskerville" },
  // Alen Antoniazzi: negro y azul (#549EFF), gris azulado; Inter como en sus reels
  alen: { fondo: "#04060B", brillo: "#0E2A57", principal: "#549EFF", claro: "#BFDCFF", texto: "#EAF2FF", neutro: "#2B3240", fuenteTitulo: "Inter", fuenteTexto: "Inter", fuenteSubtitulo: "Inter" },
};

/** Completa un tema parcial (lo que trae la marca) con el de Alen. */
export const completarTema = (t?: Partial<Tema>): Tema => ({ ...TEMAS.alen, ...(t || {}) });

/** Peso para títulos: las serif de un solo peso (Marcellus, Cormorant) van en 400; las demás en 700. */
export const pesoTitulo = (nombre: string) => (["Marcellus", "Cormorant Garamond"].includes(nombre) ? 400 : 700);
