// Piezas compartidas por los estilos J a O y el guion de muestra (primeros 24 s de «Cinco anuncios», remera blanca).
import React from "react";
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { Video } from "@remotion/media";
import { fitText } from "@remotion/layout-utils";
import p from "../anuncios/cinco-anuncios-v2.palabras.json";
import caraJson from "../anuncios/cinco-anuncios-v2.cara.json";
import { buscador, clamp, type Palabra } from "./base";
import { aclarar, oscurecer } from "../g/piezas";

export const P_MUESTRA = (p as Palabra[]).filter((x) => x.s < 24.5);
export const W = buscador(P_MUESTRA);
export const CARPETA = "anuncios/cinco-anuncios-v2";
/** Seguimiento de la cara (scripts/seguir_cara.py) y voz tratada (scripts/tratar_voz.sh) del avatar de la muestra. */
export const CARA = caraJson as { t: number; x: number; y: number; w: number; h: number; boca: number; menton: number }[];
export const VOZ = `${"anuncios/cinco-anuncios-v2"}/voz.wav`;
export const MUSICA = (estilo: string) => `anuncios/comun/musicas/musica_${estilo}.wav`;
export const CARA_Y = 700; // ojos del avatar de remera blanca
export const MENTON = 1000;
export const C = "anuncios/comun/";
export { aclarar, oscurecer };

/** Imagen o video que llena su caja (src relativo a public). */
export const Medio: React.FC<{ src: string; style?: React.CSSProperties }> = ({ src, style }) =>
  src.endsWith(".mp4") ? <Video src={staticFile(src)} muted loop objectFit="cover" style={{ width: "100%", height: "100%", ...style }} /> : <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", ...style }} />;

/** Celular con marco oscuro y pantalla (imagen o video). `giro` = inclinación 3D en grados. */
export const Celular: React.FC<{ src: string; ancho?: number; giro?: number; inclina?: number; style?: React.CSSProperties }> = ({ src, ancho = 560, giro = -14, inclina = 8, style }) => (
  <div style={{ perspective: 1800, ...style }}>
    <div style={{ width: ancho, height: ancho * 2.05, borderRadius: ancho * 0.13, background: "#111", padding: ancho * 0.035, boxShadow: "0 50px 90px rgba(0,0,0,.6), inset 0 0 0 3px #3b3b40, inset 0 0 0 7px #1a1a1d",
      transform: `rotateY(${giro}deg) rotateX(${inclina}deg) rotateZ(${giro / 4}deg)`, transformStyle: "preserve-3d" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: ancho * 0.1, overflow: "hidden", position: "relative", background: "#000" }}>
        <Medio src={src} />
        <div style={{ position: "absolute", top: ancho * 0.03, left: "50%", width: ancho * 0.28, height: ancho * 0.07, marginLeft: -ancho * 0.14, borderRadius: 99, background: "#000" }} />
      </div>
    </div>
  </div>
);

/** Fondo de cuadrícula fina sobre un color (plancha / lienzo). */
export const Cuadricula: React.FC<{ color: string; linea?: string; paso?: number; children?: React.ReactNode }> = ({ color, linea = "rgba(255,255,255,.08)", paso = 54, children }) => (
  <AbsoluteFill style={{ background: color, backgroundImage: `linear-gradient(${linea} 1.5px, transparent 1.5px), linear-gradient(90deg, ${linea} 1.5px, transparent 1.5px)`, backgroundSize: `${paso}px ${paso}px` }}>{children}</AbsoluteFill>
);

/** Grano de película sutil (para imágenes de apoyo, nunca sobre la cámara de Alen). */
export const Grano: React.FC<{ fuerza?: number }> = ({ fuerza = 0.12 }) => {
  const f = useCurrentFrame();
  const sem = Math.floor(f / 2);
  return (
    <AbsoluteFill style={{ opacity: fuerza, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <svg width="1080" height="1920"><filter id={`g${sem}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={sem} /></filter><rect width="1080" height="1920" filter={`url(#g${sem})`} /></svg>
    </AbsoluteFill>
  );
};

/** Acercamiento lento de una imagen de apoyo (Ken Burns), de 1 a 1+k a lo largo de `dur`. */
export const usarKen = (dur: number, k = 0.08) => {
  const f = useCurrentFrame();
  return interpolate(f, [0, dur], [1, 1 + k], clamp);
};

/** Partículas brillantes que flotan (para placas). */
export const Chispas: React.FC<{ color: string; n?: number }> = ({ color, n = 40 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {Array.from({ length: n }, (_, i) => {
        const y = (((random(`y${i}`) * 2000 - f * (0.5 + random(`v${i}`))) % 2000) + 2000) % 2000 - 40;
        const r = 2 + random(`r${i}`) * 6;
        return <div key={i} style={{ position: "absolute", left: random(`x${i}`) * 1080, top: y, width: r, height: r, borderRadius: 9, background: color, opacity: 0.25 + 0.5 * Math.abs(Math.sin(f / 20 + i)), filter: "blur(1px)" }} />;
      })}
    </AbsoluteFill>
  );
};

/** Tamaño de letra para que `texto` entre en UNA línea dentro de `ancho` px (nunca más grande que `base`).
 *  Regla de Alen (08/12, todas las ediciones): ningún titular puede partirse dejando una letra o palabra colgada
 *  abajo. Usar siempre junto con `whiteSpace: "nowrap"`. `escalaX` = compresión horizontal aplicada (p. ej. .82). */
export const tamanoQueEntra = (texto: string, ancho: number, familia: string, peso: number, base: number, escalaX = 1, espaciado = 0) => {
  try {
    const { fontSize } = fitText({ text: texto, withinWidth: ancho / escalaX, fontFamily: familia, fontWeight: String(peso), letterSpacing: `${espaciado}px`, validateFontIsLoaded: false });
    return Math.min(base, Math.floor(fontSize * 0.97));
  } catch {
    return Math.min(base, Math.floor(ancho / escalaX / (texto.length * 0.62)));
  }
};
