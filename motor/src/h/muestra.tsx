// Muestra del estilo «Pizarra dibujada a mano»: los primeros 24 s del anuncio «Cinco anuncios» (avatar de remera blanca)
// con todas las piezas del estilo. Mismo guion con dos marcas = dos paletas.
import React from "react";
import p from "../anuncios/cinco-anuncios-v2.palabras.json";
import { buscadorH, duracionH, ReelH, type AnuncioH, type Palabra } from "./ReelH";
import { type Tema } from "../g/tema";

const P = (p as Palabra[]).filter((x) => x.s < 24.5);
const W = buscadorH(P);

export const muestraH = (tema: Tema): AnuncioH => ({
  carpeta: "anuncios/cinco-anuncios-v2", palabras: P, tema, caraY: 700, subY: 1035, cierreSeg: 1.8,
  escenas: [
    { tipo: "gigante", desde: W("5"), hasta: W("que lanzamos"), lineas: [{ t: "5", tam: 170 }, { t: "anuncios", tam: 92 }], acento: 0 },
    { tipo: "arbol", desde: W("Le traen"), hasta: W("y ninguno"), raiz: { icono: "meta", rotulo: "Le traen" }, hijos: [{ icono: "personas", rotulo: "Familias", en: W("familias") }, { icono: "edificio", rotulo: "Arquitectos", en: W("arquitectos,") }] },
    { tipo: "garabatos", desde: W("Cada uno"), hasta: W("Uno, a") },
    { tipo: "pizarra", desde: W("Uno, a"), hasta: W("A eso"), filas: [
      { a: "AD 1", b: "frena la obra", en: W("Uno, a") },
      { a: "AD 2", b: "no puede comparar", en: W("Otro, a la") },
      { a: "AD 3", b: "atrasa la entrega", en: W("Otro, al") },
    ] },
    { tipo: "degrade", desde: W("A eso"), hasta: W("No probamos"), items: [{ t: "Segmentación", en: W("segmentación") }, { t: "creativa", en: W("creativa.") }], tam: 110 },
    { tipo: "cta", desde: W("No probamos"), hasta: -1 },
  ],
});
export const durMuestraH = duracionH(muestraH({} as Tema));
export const MuestraH: React.FC<{ tema: Tema }> = ({ tema }) => <ReelH a={muestraH(tema)} />;
