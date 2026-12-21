import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { loadFont as cargarInter } from "@remotion/google-fonts/Inter";
import { Marca, mezclar } from "./marca";
import { fuente } from "../g/tema";

// PIEZAS COMPARTIDAS de los recursos 2D (estilo "vidrio oscuro" de la referencia, con la marca del cliente).
// Todos los tiempos que reciben son en segundos, RELATIVOS al inicio del bloque donde se usan.

export const FPS = 30;
export const fuenteInter = cargarInter("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] }).fontFamily;
/** Letra de la marca (tipografia). Con Inter (las marcas de siempre) es exactamente la misma de antes. */
export const fuenteDe = (m: Marca) => (m.tipografia && m.tipografia !== "Inter" ? fuente(m.tipografia) : fuenteInter);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const suave = Easing.bezier(0.45, 0, 0.25, 1);
export const frena = Easing.bezier(0.16, 1, 0.3, 1);
export const pop = Easing.bezier(0.34, 1.56, 0.64, 1);

export const useT = () => useCurrentFrame() / FPS;
export const miles = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Degradado de las palabras clave: principal → secundario (sobre fondo oscuro siempre legible). */
export const degradeTexto = (m: Marca): React.CSSProperties => ({
  backgroundImage: `linear-gradient(90deg, ${m.principal} 0%, ${m.secundario} 100%)`,
  WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
});

/** Entrada con desenfoque + leve ascenso (y salida con desenfoque). Devuelve el estilo para un instante t. */
export const entrada = (t: number, t0: number, salida?: number, dur = 0.35): React.CSSProperties => {
  const k = interpolate(t, [t0, t0 + dur], [0, 1], { ...clamp, easing: frena });
  const s = salida !== undefined ? interpolate(t, [salida, salida + 0.2], [0, 1], { ...clamp, easing: suave }) : 0;
  return {
    opacity: k * (1 - s),
    filter: `blur(${(1 - k) * 14 + s * 10}px)`,
    transform: `translateY(${(1 - k) * 16 - s * 8}px)`,
  };
};

/** Tarjeta de vidrio oscuro con borde en degradado y brillo suave. */
export const Vidrio: React.FC<{ m: Marca; radio?: number; brillo?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ m, radio = 28, brillo = 0.5, style, children }) => (
  <div style={{
    position: "relative", borderRadius: radio, padding: 2,
    background: `linear-gradient(135deg, ${m.principal}, ${m.secundario} 55%, ${mezclar(m.principal, m.fondo, 0.5)})`,
    boxShadow: `0 0 ${60 * brillo}px ${m.principal}${Math.round(0x55 * brillo).toString(16).padStart(2, "0")}, 0 30px 80px #00000099`,
    ...style,
  }}>
    <div style={{ borderRadius: radio - 2, background: `linear-gradient(180deg, ${mezclar(m.superficie, "#ffffff", 0.04)}, ${m.superficie})`, width: "100%", height: "100%", overflow: "hidden", position: "relative" }}>
      {children}
    </div>
  </div>
);

/** Titular cinético: palabras que entran una por una; las marcadas con *asteriscos* van en degradado. */
export const Titular: React.FC<{ m: Marca; lineas: { texto: string; t: number }[][]; salida?: number; tam?: number; style?: React.CSSProperties }> = ({ m, lineas, salida, tam = 92, style }) => {
  const t = useT();
  return (
    <div style={{ fontFamily: fuenteDe(m), fontWeight: 800, fontSize: tam, letterSpacing: -tam * 0.035, lineHeight: 1.05, color: m.texto, textAlign: "center", ...style }}>
      {lineas.map((l, i) => (
        <div key={i}>
          {l.map((p, j) => {
            const clave = p.texto.startsWith("*");
            const txt = p.texto.replace(/\*/g, "");
            return (
              <span key={j} style={{ display: "inline-block", marginRight: tam * 0.24, ...entrada(t, p.t, salida), ...(clave ? degradeTexto(m) : {}) }}>{txt}</span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** Fondo de las placas: color de marca con una mancha de luz que respira. */
export const FondoPlaca: React.FC<{ m: Marca; y?: number }> = ({ m, y = 45 }) => {
  const t = useT();
  const r = 1 + 0.05 * Math.sin(t * 1.3);
  return (
    <div style={{ position: "absolute", inset: 0, background: m.fondo }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${r})`,
        background: `radial-gradient(ellipse 60% 32% at 50% ${y}%, ${m.principal}2E 0%, ${m.secundario}10 45%, transparent 75%)` }} />
    </div>
  );
};
