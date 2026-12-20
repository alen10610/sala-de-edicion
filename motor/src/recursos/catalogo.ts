import React from "react";
import { Barras3D, Barras3DProps } from "./barras3d/Barras3D";
import { MARCAS } from "./marca";

// CATÁLOGO DE RECURSOS — la futura app de "arrastrar y soltar" lee esta lista.
// Cada recurso es una pieza independiente que se configura SOLO con datos (JSON):
//   { recurso: "<id>", desde: <s>, hasta: <s>, props: {...} }
// - desde/hasta: dónde va en la línea de tiempo del video (segundos).
// - props: contenido (valores, textos), acciones con su tiempo RELATIVO al inicio del bloque, y la marca.
// La marca se elige por id (MARCAS) o se pasa completa desde el brandbook del cliente.

export type Recurso<P> = {
  id: string;
  nombre: string;
  categoria: "3D" | "Gráfico 2D" | "Texto" | "Transición" | "Cámara";
  modo: "placa" | "dividido" | "superpuesto"; // cómo convive con la cámara
  descripcion: string;
  cuandoUsar: string;
  acciones?: Record<string, string>;          // acciones disponibles (para que la app las ofrezca)
  componente: React.FC<P>;
  ejemplo: Omit<P, "duracion">;               // props de ejemplo (sirve de plantilla en la app)
};

export const BARRAS_3D: Recurso<Barras3DProps> = {
  id: "barras3d",
  nombre: "Objeto 3D que se transforma — barras",
  categoria: "3D",
  modo: "placa",
  descripcion: "Fila de barras 3D sobre una plataforma, vista desde arriba en diagonal, con cámara en movimiento suave y brillo. "
    + "Cada verbo del guion dispara una transformación. Contador opcional con el resultado.",
  cuandoUsar: "Cuando el guion habla de números que crecen, se estancan o cambian: facturación, leads, seguidores, ventas, tiempo. "
    + "Una acción por verbo (crece → choca con el techo → se marca el problema → se quita).",
  acciones: {
    crecer: "Las barras crecen una tras otra (t, dur).",
    barrer: "Una línea de luz recorre la fila (t, dur).",
    techo: "Baja un techo y aplasta las barras que lo superan (t, nivel 0..1).",
    resaltar: "Esas barras pasan al color de error (t, indices).",
    quitar: "Esas barras se van y la fila se compacta (t, indices).",
    alejar: "La cámara se aleja (t, dur).",
  },
  // calidad: "alta" (reflejos, piso espejado, brillo real) + envolver en <Terminacion> para el acabado final

  componente: Barras3D,
  ejemplo: {
    marca: MARCAS.neon,
    calidad: "alta", // versión elegida por Alen (03/12); usar siempre envuelta en <Terminacion>
    valores: [0.22, 0.3, 0.38, 0.47, 0.55, 0.63, 0.72, 0.84, 0.95, 1.0, 0.92, 0.98],
    acciones: [
      { tipo: "crecer", t: 0.1, dur: 1.0 },
      { tipo: "techo", t: 1.1, nivel: 0.62 },
      { tipo: "barrer", t: 2.2, dur: 1.0 },
      { tipo: "resaltar", t: 3.3, indices: [7, 9, 10] },
    ],
    contador: { etiqueta: "Facturación mensual", prefijo: "US$ ", sufijo: " / mes", de: 0, a: 1500, t0: 0.2, t1: 1.2 },
  },
};

export const CATALOGO = [BARRAS_3D];
