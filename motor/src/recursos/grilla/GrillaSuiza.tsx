import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { loadFont as cargarInter } from "@remotion/google-fonts/Inter";
import { clamp, frena, useT } from "../piezas";

// RECURSO "grilla-suiza" (referencia: Estilos2.mp4, /swiss-grid "Form follows motion.").
// Papel con grilla estricta, un campo de color y un círculo negro que salta de celda en celda (rápido y frenando en seco),
// y una pila de titulares en sans muy pesada que entran línea por línea desde la izquierda, con su número de índice.
// Pensado para enumerar 2 o 3 cosas. Cada "paso" mueve el círculo y el campo y suma una línea. Tiempos relativos al bloque.
// El desenfoque de movimiento lo da la capa <Terminacion movimiento>.

export type PasoGrilla = {
  t: number;
  linea: string;                                   // titular que entra en este paso
  circulo: [number, number];                       // centro del círculo (px)
  campo: [number, number, number, number];         // x, y, ancho, alto del campo de color (px, alineado a la grilla)
};
export type GrillaSuizaProps = {
  pasos: PasoGrilla[];
  acento: string;                                  // color del campo (el de la marca)
  papel?: string;
  celda?: number;                                  // tamaño del módulo de la grilla
  yTexto?: number;                                 // y de la primera línea de titulares
};

const W = 1080, H = 1920;
const salto = Easing.bezier(0.7, 0, 0.1, 1); // arranca de golpe y frena en seco

export const GrillaSuiza: React.FC<GrillaSuizaProps> = (p) => {
  const t = useT();
  const inter = useMemo(() => cargarInter("normal", { weights: ["600", "800", "900"], subsets: ["latin"] }).fontFamily, []);
  const C = p.celda ?? 180;
  const papel = p.papel ?? "#EFEBE1";
  const grilla = interpolate(t, [0, 0.6], [0, 1], { ...clamp, easing: frena });
  const tramado = interpolate(t, [0, 0.15, 0.55], [0, 0.9, 0], clamp);

  // estado del círculo y del campo: interpola de un paso al siguiente con salto seco
  let cx = p.pasos[0].circulo[0], cy = -260;
  let campo = [...p.pasos[0].campo] as number[];
  let campoK = 0;
  p.pasos.forEach((s, i) => {
    const k = interpolate(t, [s.t - 0.05, s.t + 0.28], [0, 1], { ...clamp, easing: salto });
    if (i === 0) {
      cy = interpolate(k, [0, 1], [-260, s.circulo[1]]);
      cx = s.circulo[0];
      campoK = interpolate(t, [s.t, s.t + 0.32], [0, 1], { ...clamp, easing: salto });
      campo = [...s.campo];
    } else if (k > 0) {
      const prev = p.pasos[i - 1];
      cx = interpolate(k, [0, 1], [prev.circulo[0], s.circulo[0]]);
      cy = interpolate(k, [0, 1], [prev.circulo[1], s.circulo[1]]);
      campo = prev.campo.map((v, j) => interpolate(k, [0, 1], [v, s.campo[j]]));
    }
  });
  // al aterrizar, el círculo se aplasta un poco y vuelve
  const ultimo = [...p.pasos].reverse().find((s) => t >= s.t + 0.25);
  const dt = ultimo ? t - (ultimo.t + 0.25) : -1;
  const aplaste = dt > 0 ? 0.07 * Math.exp(-dt * 10) * Math.cos(dt * 30) : 0;

  return (
    <AbsoluteFill style={{ background: papel }}>
      {/* campo de color */}
      <div style={{ position: "absolute", left: campo[0], top: campo[1], width: campo[2], height: campo[3] * campoK, background: p.acento }} />
      {/* grilla */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: Math.ceil(W / C) + 1 }, (_, i) => i * C).map((x) => (
          <line key={`v${x}`} x1={x} x2={x} y1={0} y2={H * grilla} stroke="#1A1A1A" strokeWidth={1.6} opacity={0.75} />
        ))}
        {Array.from({ length: Math.ceil(H / C) + 1 }, (_, i) => i * C).map((y) => (
          <line key={`h${y}`} y1={y} y2={y} x1={0} x2={W * grilla} stroke="#1A1A1A" strokeWidth={1.6} opacity={0.75} />
        ))}
      </svg>
      {/* tramado de puntos del arranque (como una prueba de imprenta) */}
      <AbsoluteFill style={{ opacity: tramado, backgroundImage: "radial-gradient(#1A1A1A 1.6px, transparent 1.8px)", backgroundSize: "9px 9px" }} />
      {/* círculo */}
      <div style={{ position: "absolute", left: cx - 110, top: cy - 110, width: 220, height: 220, borderRadius: "50%", background: "#111",
        transform: `scale(${1 + aplaste}, ${1 - aplaste})` }} />
      {/* titulares: entran desde la izquierda y frenan en seco */}
      {p.pasos.map((s, i) => {
        const k = interpolate(t, [s.t, s.t + 0.32], [0, 1], { ...clamp, easing: salto });
        if (k <= 0) return null;
        const y = (p.yTexto ?? 1180) + i * 168;
        return (
          <div key={i} style={{ position: "absolute", left: 52, top: y, display: "flex", alignItems: "flex-start", gap: 16,
            transform: `translateX(${(1 - k) * -700}px)`, opacity: interpolate(k, [0, 0.15], [0, 1], clamp) }}>
            <span style={{ fontFamily: inter, fontWeight: 900, fontSize: 158, lineHeight: 1, letterSpacing: -8, color: "#111" }}>{s.linea}</span>
            <span style={{ fontFamily: inter, fontWeight: 600, fontSize: 24, color: "#111", marginTop: 14, opacity: interpolate(t, [s.t + 0.3, s.t + 0.5], [0, 1], clamp) }}>
              {String(i + 1).padStart(2, "0")}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
