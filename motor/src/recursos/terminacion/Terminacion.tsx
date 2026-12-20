import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CameraMotionBlur } from "@remotion/motion-blur";

// CAPA DE TERMINACIÓN — envuelve CUALQUIER recurso gráfico y le da el acabado "tipo After Effects":
//  1. desenfoque de movimiento (lo que se mueve rápido se estira)
//  2. desenfoque de profundidad en los bordes (arriba y abajo, como una lente)
//  3. corrimiento de color leve (aberración cromática)
//  4. grano fino animado
//  5. viñeta
// SOLO para gráficos. Nunca envolver la imagen de cámara de Alen (regla: sin corrección de color).
// En la app es el interruptor "calidad final": todo se configura con datos y se puede apagar por partes.

export type TerminacionProps = {
  children: React.ReactNode;
  nitido?: React.ReactNode;                           // textos y contadores: van por encima, sin desenfoque ni aberración
  fondo?: string;                                     // color de la viñeta (el fondo de la marca)
  movimiento?: { muestras: number; obturador: number } | false; // obturador en grados (180 = cine)
  bordes?: number | false;                            // px de desenfoque arriba y abajo
  aberracion?: number | false;                        // px de corrimiento rojo/azul
  grano?: number | false;                             // opacidad del grano (0.04-0.1)
  vineta?: number | false;                            // 0..1
};

export const TERMINACION_DEFECTO = {
  movimiento: { muestras: 8, obturador: 200 },
  bordes: 7,
  aberracion: 1,
  grano: 0.07,
  vineta: 0.85,
} as const;

let n = 0;

export const Terminacion: React.FC<TerminacionProps> = ({
  children, nitido, fondo = "#000000",
  movimiento = TERMINACION_DEFECTO.movimiento, bordes = TERMINACION_DEFECTO.bordes,
  aberracion = TERMINACION_DEFECTO.aberracion, grano = TERMINACION_DEFECTO.grano, vineta = TERMINACION_DEFECTO.vineta,
}) => {
  const frame = useCurrentFrame();
  const id = React.useMemo(() => `term${n++}`, []);
  const contenido = movimiento ? (
    <CameraMotionBlur samples={movimiento.muestras} shutterAngle={movimiento.obturador}>
      <AbsoluteFill>{children}</AbsoluteFill>
    </CameraMotionBlur>
  ) : <AbsoluteFill>{children}</AbsoluteFill>;

  return (
    <AbsoluteFill style={{ background: fondo }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          {/* aberración: separa rojo y azul unos px en sentidos opuestos */}
          <filter id={`${id}-ab`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feOffset in="r" dx={aberracion || 0} dy="0" result="r2" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feOffset in="b" dx={-(aberracion || 0)} dy="0" result="b2" />
            <feBlend in="r2" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b2" mode="screen" />
          </filter>
          {/* grano: ruido que cambia en cada cuadro */}
          <filter id={`${id}-gr`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 97} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
      </svg>

      <AbsoluteFill style={{ filter: aberracion ? `url(#${id}-ab)` : undefined }}>{contenido}</AbsoluteFill>

      {/* desenfoque de lente en los bordes: el centro queda nítido */}
      {bordes ? (
        <>
          <AbsoluteFill style={{ backdropFilter: `blur(${bordes}px)`, WebkitBackdropFilter: `blur(${bordes}px)`,
            maskImage: "linear-gradient(to bottom, black 0%, transparent 20%, transparent 91%, black 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 0%, transparent 20%, transparent 91%, black 100%)" }} />
          <AbsoluteFill style={{ backdropFilter: `blur(${bordes * 0.5}px)`, WebkitBackdropFilter: `blur(${bordes * 0.5}px)`,
            maskImage: "linear-gradient(to right, black 0%, transparent 18%, transparent 82%, black 100%)",
            WebkitMaskImage: "linear-gradient(to right, black 0%, transparent 18%, transparent 82%, black 100%)" }} />
        </>
      ) : null}

      {vineta ? (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 70% at 50% 50%, transparent 50%, ${fondo} 100%)`, opacity: vineta }} />
      ) : null}

      {nitido ? <AbsoluteFill>{nitido}</AbsoluteFill> : null}

      {grano ? (
        <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: grano * 2.2 }}>
          <svg width="100%" height="100%"><rect width="100%" height="100%" filter={`url(#${id}-gr)`} /></svg>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
