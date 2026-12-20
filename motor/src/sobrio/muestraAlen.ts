// Muestra del estilo «Sobrio premium» con un video de Alen (avatar de la VSL de SIMS, toma v2).
// Tramo: segmentación creativa + filtro (122,3–150,3 s) y CRM + seguimiento (159,6–173,8 s).
// Recursos anotados en public/anuncios/sobrio-alen/recursos/recursos.json.
import palabras from "../../public/anuncios/sobrio-alen/palabras.json";
import { TEMAS } from "../g/tema";
import type { AnuncioSobrio } from "./ReelSobrio";

const R = (f: string) => `anuncios/sobrio-alen/recursos/${f}`;

export const MUESTRA_SOBRIO: AnuncioSobrio = {
  palabras,
  vocero: "vsl-sims/avatar_v2/toma completa.mp4",
  tramos: [
    { desde: 122.25, hasta: 150.3, base: "anuncios/sobrio-alen/vocero_a.mp4", persona: "anuncios/sobrio-alen/persona_a.webm" },
    { desde: 159.62, hasta: 173.85, base: "anuncios/sobrio-alen/vocero_b.mp4", persona: "anuncios/sobrio-alen/persona_b.webm" },
  ],
  tema: TEMAS.alen,
  cara: { x: 615, y: 750 },
  correcciones: { 545: "Meta", 622: "sabés", 632: "Hacés" },
  clave: [454, 455, 456, 470, 471, 477, 478, 479, 491, 494, 503, 504, 511, 512, 513, 514, 521, 522, 533, 534, 535, 550, 551, 552, 601, 602, 603, 607, 608, 609, 616, 617, 618, 629, 630, 631, 638, 639, 640],
  eventos: [
    // Una familia / un arquitecto / una constructora → una tarjeta por cada uno, se suman al nombrarlos
    { tipo: "tarjetas", items: [{ w: 458, src: R("familia.mp4") }, { w: 464, src: R("arquitecto.mp4") }, { w: 467, src: R("constructora.mp4") }], hasta: 471 },
    { tipo: "lista", w: 480, hasta: 485, n: 1, lineas: ["Segmentación", "creativa"] },
    // «el miedo y el deseo de esa persona» → pareja en su obra mirando el vano de la ventana
    { tipo: "arriba", w: 486, hasta: 504, src: R("pareja.png"), foto: true },
    { tipo: "lista", w: 515, hasta: 519, n: 2, lineas: ["El", "filtro"] },
    { tipo: "arriba", w: 520, hasta: 535, src: R("formulario.mp4"), desde: 7 },
    // CRM a pantalla completa: se resalta la etapa «Nuevo» y después la fila de etapas
    {
      tipo: "completa", w: 586, hasta: 609, src: R("pipeline.mp4"),
      resaltes: [
        { w: 588, hasta: 597, x: 34, y: 905, ancho: 246, alto: 78 },
        { w: 607, hasta: 609, x: 22, y: 900, ancho: 1036, alto: 88 },
      ],
    },
    { tipo: "lista", w: 586, hasta: 590, n: 3, lineas: ["El", "CRM"] },
    { tipo: "tarjetas", items: [{ w: 615, src: R("secuencias.mp4") }], hasta: 618 },
    { tipo: "arriba", w: 632, hasta: 640, src: R("whatsapp.mp4"), desde: 3 },
  ],
  musica: "anuncios/sobrio-alen/musica_eq.wav",
  sfx: { obturador: "anuncios/sobrio-alen/sfx/obturador_eq.wav", glitch: "anuncios/sobrio-alen/sfx/glitch_eq.wav", swoosh: "anuncios/sobrio-alen/sfx/swoosh_eq.wav" },
};
