import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile } from "remotion";
import { loadFont as cargarCormorant } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as cargarCaveat } from "@remotion/google-fonts/Caveat";
import { loadFont as cargarInter } from "@remotion/google-fonts/Inter";
import { clamp, frena, suave, useT } from "../piezas";

// RECURSO "pagina-notas" (referencia: Estilos2.mp4, "Notes on slow light").
// Página editorial de papel: cabecera, título serif (con palabra en itálica), foto REAL, texto en dos columnas que se
// escribe solo, y anotaciones a mano que se dibujan (texto manuscrito, flecha, círculo, subrayado).
// Entra como una plancha en perspectiva que se acuesta. Todo con datos; tiempos relativos al inicio del bloque.

export type Anotacion =
  | { tipo: "texto"; t: number; texto: string; x: number; y: number; rot?: number; tam?: number }
  | { tipo: "flecha"; t: number; d: string }               // path SVG en px de la página
  | { tipo: "circulo"; t: number; x: number; y: number; w: number; h: number }
  | { tipo: "subrayado"; t: number; x: number; y: number; w: number };

export type PaginaNotasProps = {
  cabecera: [string, string];
  titulo: { texto: string; t: number }[][];   // líneas de palabras; *itálica*
  foto: { src: string; t: number; posicion?: string };
  cuerpo: string;                              // texto real (se reparte en 2 columnas)
  escribir: [number, number];                  // t0, t1 del tipeo del cuerpo
  anotaciones: Anotacion[];
  tinta: string;                               // color de la mano (azul de la marca)
  papel?: string;
  empuje?: number;                             // acercamiento lento de cámara al final (escala extra)
};

const W = 1080, H = 1920, M = 84;

const dibujo = (t: number, t0: number, dur = 0.55) => interpolate(t, [t0, t0 + dur], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.2, 1) });

export const PaginaNotas: React.FC<PaginaNotasProps> = (p) => {
  const t = useT();
  const fuentes = useMemo(() => ({
    serif: cargarCormorant("normal", { weights: ["500", "600"], subsets: ["latin"] }).fontFamily,
    serifIt: cargarCormorant("italic", { weights: ["500", "600"], subsets: ["latin"] }).fontFamily,
    mano: cargarCaveat("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily,
    sans: cargarInter("normal", { weights: ["500", "600"], subsets: ["latin"] }).fontFamily,
  }), []);
  const papel = p.papel ?? "#F3EFE6";

  // entrada: plancha que se acuesta (perspectiva) y queda plana
  const ent = interpolate(t, [0, 0.75], [0, 1], { ...clamp, easing: frena });
  const empuje = 1 + (p.empuje ?? 0.05) * interpolate(t, [0.75, 6], [0, 1], { ...clamp, easing: suave });

  // cuerpo: se escribe solo, con cursor
  const total = p.cuerpo.length;
  const n = Math.floor(interpolate(t, p.escribir, [0, total], clamp));
  const mitad = (() => { const i = p.cuerpo.indexOf(" ", Math.floor(total / 2)); return i > 0 ? i + 1 : Math.floor(total / 2); })();
  const col1 = p.cuerpo.slice(0, Math.min(n, mitad));
  const col2 = n > mitad ? p.cuerpo.slice(mitad, n) : "";
  const cursor = n < total && Math.floor(t * 4) % 2 === 0;
  const fotoK = interpolate(t, [p.foto.t, p.foto.t + 0.6], [0, 1], { ...clamp, easing: frena });

  const estiloCuerpo: React.CSSProperties = { fontFamily: fuentes.serif, fontSize: 31, lineHeight: 1.38, color: "#2B2925", fontWeight: 500, textAlign: "justify", hyphens: "auto" };

  return (
    <AbsoluteFill style={{ background: "#0E0D0B", perspective: 1800 }}>
      <AbsoluteFill style={{
        background: papel, transformOrigin: "50% 100%",
        transform: `translateY(${(1 - ent) * 260}px) rotateX(${(1 - ent) * 24}deg) scale(${(0.92 + 0.08 * ent) * empuje})`,
        opacity: interpolate(ent, [0, 0.25], [0, 1], clamp), boxShadow: "0 40px 120px #000",
      }}>
        {/* textura de papel */}
        <AbsoluteFill style={{ opacity: 0.35, mixBlendMode: "multiply",
          backgroundImage: "radial-gradient(rgba(120,100,70,0.18) 1px, transparent 1.2px)", backgroundSize: "5px 5px" }} />
        {/* cabecera */}
        <div style={{ position: "absolute", left: M, right: M, top: 150, display: "flex", justifyContent: "space-between", fontFamily: fuentes.sans,
          fontSize: 22, fontWeight: 600, letterSpacing: 4, color: "#2B2925", opacity: 0.75 }}>
          <span>{p.cabecera[0]}</span><span>{p.cabecera[1]}</span>
        </div>
        <div style={{ position: "absolute", left: M, right: M, top: 196, height: 2, background: "#2B2925", opacity: 0.6,
          transform: `scaleX(${interpolate(t, [0.3, 1], [0, 1], { ...clamp, easing: frena })})`, transformOrigin: "left" }} />

        {/* título serif, palabra por palabra */}
        <div style={{ position: "absolute", left: M - 6, right: M, top: 226, fontFamily: fuentes.serif, fontSize: 158, lineHeight: 0.98, color: "#1E1C19", letterSpacing: -3 }}>
          {p.titulo.map((linea, li) => (
            <div key={li}>
              {linea.map((w, wi) => {
                const k = interpolate(t, [w.t, w.t + 0.45], [0, 1], { ...clamp, easing: frena });
                const it = w.texto.startsWith("*");
                return (
                  <span key={wi} style={{ display: "inline-block", marginRight: 34, opacity: k, filter: `blur(${(1 - k) * 10}px)`,
                    transform: `translateY(${(1 - k) * 22}px)`, fontFamily: it ? fuentes.serifIt : fuentes.serif, fontStyle: it ? "italic" : "normal" }}>
                    {w.texto.replace(/\*/g, "")}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        {/* foto real */}
        <div style={{ position: "absolute", left: M, right: M, top: 600, height: 620, overflow: "hidden", opacity: fotoK, background: "#d8d2c5" }}>
          <Img src={staticFile(p.foto.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: p.foto.posicion ?? "50% 50%",
            transform: `scale(${1.12 - 0.08 * fotoK + 0.03 * interpolate(t, [p.foto.t, p.foto.t + 6], [0, 1], clamp)})` }} />
        </div>
        <div style={{ position: "absolute", left: M, top: 1232, fontFamily: fuentes.serifIt, fontStyle: "italic", fontSize: 24, color: "#2B2925", opacity: 0.6 * fotoK }}>
          Fig. 1
        </div>

        {/* cuerpo en dos columnas, escribiéndose */}
        <div style={{ position: "absolute", left: M, right: M, top: 1290, display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 44 }}>
          <div style={estiloCuerpo}>{col1}{n <= mitad && cursor ? <span style={{ borderLeft: "3px solid #2B2925", marginLeft: 2 }} /> : null}</div>
          <div style={estiloCuerpo}>{col2}{n > mitad && cursor ? <span style={{ borderLeft: "3px solid #2B2925", marginLeft: 2 }} /> : null}</div>
        </div>

        {/* anotaciones a mano */}
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {p.anotaciones.map((a, i) => {
            const k = dibujo(t, a.t, a.tipo === "texto" ? 0.7 : 0.5);
            if (k <= 0) return null;
            const trazo = { fill: "none", stroke: p.tinta, strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
            if (a.tipo === "flecha") return <path key={i} d={a.d} {...trazo} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - k} />;
            if (a.tipo === "subrayado") {
              const d = `M ${a.x} ${a.y} C ${a.x + a.w * 0.3} ${a.y + 6}, ${a.x + a.w * 0.7} ${a.y - 4}, ${a.x + a.w} ${a.y + 3}`;
              return <path key={i} d={d} {...trazo} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - k} />;
            }
            if (a.tipo === "circulo") {
              // óvalo a mano: no cierra perfecto y se pasa un poco
              const j = (s: string) => (random(`${s}${i}`) - 0.5) * 14;
              const { x, y, w, h } = a;
              const d = `M ${x + w * 0.62} ${y - h / 2 + j("a")} C ${x + w * 1.08} ${y - h * 0.46}, ${x + w * 1.1} ${y + h * 0.5}, ${x + w * 0.5} ${y + h / 2 + j("b")}`
                + ` C ${x - w * 0.12} ${y + h * 0.52}, ${x - w * 0.1} ${y - h * 0.55}, ${x + w * 0.7} ${y - h / 2 - 8}`;
              return <path key={i} d={d} {...trazo} strokeWidth={5.5} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - k} />;
            }
            return null;
          })}
        </svg>
        {p.anotaciones.filter((a) => a.tipo === "texto").map((a, i) => {
          if (a.tipo !== "texto") return null;
          const k = dibujo(t, a.t, 0.7);
          return (
            <div key={`tx${i}`} style={{ position: "absolute", left: a.x, top: a.y, transform: `rotate(${a.rot ?? -4}deg)`, fontFamily: fuentes.mano,
              fontWeight: 700, fontSize: a.tam ?? 64, color: p.tinta, whiteSpace: "nowrap", textShadow: "0 0 10px rgba(243,239,230,0.9), 0 0 3px rgba(243,239,230,0.9)", clipPath: `inset(-20px ${(1 - k) * 100}% -20px -20px)` }}>
              {a.texto}
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
