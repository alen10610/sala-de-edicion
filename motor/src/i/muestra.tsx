// Muestra del estilo I «Elegante»: primeros 24 s de «Cinco anuncios» (avatar de remera blanca), con dos marcas.
import React from "react";
import p from "../anuncios/cinco-anuncios-v2.palabras.json";
import { buscadorI, duracionI, ReelI, type AnuncioI, type Palabra } from "./ReelI";
import { type Tema } from "../g/tema";

const P = (p as Palabra[]).filter((x) => x.s < 24.5);
const W = buscadorI(P);

export const muestraI = (tema: Tema): AnuncioI => ({
  carpeta: "anuncios/cinco-anuncios-v2", palabras: P, tema, caraY: 700, subY: 1035, cierreSeg: 1.5,
  enfasis: ["5 anuncios", "segmentación creativa."],
  placas: [
    { desde: W("problema distinto"), hasta: W("distinto"), texto: "problema" },
    { desde: W("distinto"), hasta: W("de la persona"), texto: "distinto.", clara: true },
  ],
});
export const durMuestraI = duracionI(muestraI({} as Tema));
export const MuestraI: React.FC<{ tema: Tema }> = ({ tema }) => <ReelI a={muestraI(tema)} />;
