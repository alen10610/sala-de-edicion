// Muestra del estilo «Cámara con motions intercalados» (09/12/2026): caso de un cliente del VSL de SIMS (avatar de Alen, 100,9 a 152,6 s).
// Intercala avatar, tomas reales de Alen (sin hablar), stock de SIMS (IA y CRM), dos combinaciones y los 8 motions.
import P from "./muestra.palabras.json";
import type { AnuncioP } from "./ReelP";
import { TEMAS, type Tema } from "../g/tema";

const IMG = (n: string) => `vsl-sims/img/${n}`;
const MURO = [
  "ia - casa blanca al anochecer con ventanales.jpg", "ia - casa de barrio con ventana de esquina.jpg", "ia - casa de ladrillo con balcon y corrediza.jpg",
  "ia - living vacio con pared de ventanas.jpg", "ia - taller de aberturas con marcos terminados.jpg", "ref - casa con ventanales frente a pileta.jpg",
  "ref - casa moderna con ventanas largas negras.jpg", "ref - cerramiento de vidrio negro en terraza.jpg", "ref - esquina con ventanales negros living.jpg",
  "ref - frente con corredizas negras desde el patio.jpg", "ref - pabellon de vidrio en jardin.jpg",
].map(IMG); // sin portadas de reels de clientes: traen su subtítulo quemado

export const muestraP = (tema?: Partial<Tema>): AnuncioP => ({
  palabras: P,
  avatar: "vsl-sims/avatar_v2b/toma completa.mp4",
  avatarDesde: 100.88,
  tema: tema ?? TEMAS.alen,
  clave: [13, 14, 27, 32, 48, 70, 84, 95, 127, 136, 160, 165, 166],
  tramos: [
    { desde: 0, fuente: "avatar" },
    { desde: 7, fuente: "stock", src: IMG("ia - taller de aberturas con marcos terminados.jpg"), foto: true },
    { desde: 15, fuente: "motion", motion: { tipo: "anillo", titular: [[{ texto: "Cada", i: 15 }, { texto: "*conversación*", i: 16 }]],
      prefijo: "US$ ", unidad: "POR CHAT", meta: 2, pasos: [[17, 0], [20, 2]], completo: 20 } },
    { desde: 22, fuente: "avatar" },
    { desde: 33, fuente: "motion", motion: { tipo: "barras", valores: [0.55, 0.6, 0.5, 0.95],
      acciones: [{ tipo: "crecer", i: 33, dur: 0.9 }, { tipo: "resaltar", i: 36, indices: [0, 1, 2] }, { tipo: "barrer", i: 40, dur: 0.8 }],
      contador: { etiqueta: "CADA CLIENTE QUE SIRVE", prefijo: "US$ ", de: 2, a: 8, i0: 40, i1: 42 } } },
    { desde: 44, fuente: "persona", src: "estilo-p/persona/campo.mp4", desdeSeg: 1 },
    { desde: 51, fuente: "motion", motion: { tipo: "particulas", titular: [[{ texto: "Agente", i: 55 }, { texto: "de", i: 56 }, { texto: "*IA*", i: 57 }]],
      formar: 54, chorrear: [59, 66], error: 63, deshacer: 67,
      instalando: { titulo: "Agente de IA", estado: "Cobrando chats…", estadoFinal: "Cobra hasta los que no sirven", entrar: 59, progreso: [60, 65], listo: 66, error: true } } },
    { desde: 68, fuente: "avatar", entrada: "marco" },
    { desde: 85, fuente: "combo", src: "vsl-sims/crm/crm - ficha de contacto.mp4", combo: { forma: "dividido" } },
    { desde: 96, fuente: "motion", motion: { tipo: "muro", titular: [[{ texto: "Todo", i: 96 }, { texto: "el", i: 97 }, { texto: "*pedido*", i: 98 }]],
      imagenes: MURO, revelar: 111, alejarHasta: 115, destacadas: [
        { img: IMG("ia - casa de ladrillo con balcon y corrediza.jpg"), etiqueta: "Qué obra es", i: 96, col: -1 },
        { img: IMG("ia - living vacio con pared de ventanas.jpg"), etiqueta: "Las medidas", i: 102, col: 1 },
        { img: IMG("ref - esquina con ventanales negros living.jpg"), etiqueta: "La foto", i: 109, col: 0 },
      ] } },
    { desde: 116, fuente: "combo", src: "vsl-sims/crm/crm - inicio para hacer hoy.mp4",
      combo: { forma: "tarjeta", titular: [[{ texto: "Ordenado", i: 121 }, { texto: "al", i: 122 }, { texto: "*CRM*", i: 123 }]] } },
    { desde: 124, fuente: "avatar" },
    { desde: 138, fuente: "persona", src: "estilo-p/persona/caminando.mp4", desdeSeg: 2 },
    { desde: 150, fuente: "motion", motion: { tipo: "notificaciones", titular: [[{ texto: "*145*", i: 154 }, { texto: "solicitudes", i: 155 }]], avisos: [
      { titulo: "Nueva solicitud", detalle: "Casa completa · 12 aberturas", monto: "Calificada", fecha: "Hoy", i: 151 },
      { titulo: "Nueva solicitud", detalle: "Recambio de 6 ventanas", monto: "Calificada", fecha: "Hoy", i: 153 },
      { titulo: "Nueva solicitud", detalle: "Arquitecto · edificio de 8 pisos", monto: "Calificada", fecha: "Ayer", i: 156 },
    ] } },
    { desde: 159, fuente: "avatar", entrada: "marco" },
  ],
});
