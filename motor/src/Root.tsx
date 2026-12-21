// Composiciones de esta instalación.
// - Tus piezas (las que edita Claude) se registran en src/piezas/index.tsx.
// - Tus estilos propios (creador de estilos) se registran en src/mios/index.tsx.
// Esas dos carpetas son tuyas: «Volver a la versión original» no las toca.
// Los archivos muestra.* y lote/j.tsx… son ejemplos de cómo se armó cada estilo del paquete.
import React from "react";
import { MisPiezas } from "./piezas";
import { MisEstilos } from "./mios";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MisPiezas />
      <MisEstilos />
    </>
  );
};
