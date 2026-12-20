// Motor de anuncios con el estilo G «Placas premium»: la persona a cámara a pantalla completa con un zoom suave y
// continuo (nunca saltos de encuadre), subtítulos de 1 a 3 palabras bajo el mentón y, cada pocos segundos, una placa
// principal, una placa de pausa, tarjetas flotantes o la grilla de anuncios. Sobre las placas no va subtítulo
// (cada cosa escrita una sola vez). Colores y letras: el tema de la marca (pedido.tema).
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { fuente, type Tema } from "./tema";
import { Grilla, PlacaNeutra, PlacaPrincipal, Tarjetas, type Tarjeta } from "./piezas";

export type Palabra = { w: string; s: number; e: number };
export type EscenaG =
  | { tipo: "principal"; desde: number; hasta: number; lineas: string[]; tam?: number }
  | { tipo: "pausa"; desde: number; hasta: number; lineas: string[]; tam?: number }
  | { tipo: "tarjetas"; desde: number; hasta: number; tarjetas: Tarjeta[]; ancho?: number }
  | { tipo: "grilla"; desde: number; hasta: number; videos: string[]; rotulo?: string; destacados?: number[] };

export type AnuncioG = {
  carpeta: string; // public/<carpeta>/base.mp4
  sfx?: string;
  palabras: Palabra[];
  tema: Tema;
  escenas: EscenaG[]; // desde/hasta = índice de palabra (hasta = -1: hasta el final del cierre)
  caraY: number; // altura de la cara en el cuadro (centro del zoom)
  subY: number; // borde superior del subtítulo (debajo del mentón)
  cierreSeg: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const fin = (a: AnuncioG) => a.palabras[a.palabras.length - 1].e + 0.3;
export const duracionG = (a: AnuncioG, fps = 30) => Math.round((fin(a) + a.cierreSeg) * fps);

/** Grupos de 1 a 3 palabras (corta en pausas y signos), con tiempos. */
const agrupar = (P: Palabra[]) => {
  const g: { t: string; s: number; e: number; i0: number }[] = [];
  let act: number[] = [];
  const cerrar = () => { if (act.length) g.push({ t: act.map((i) => P[i].w).join(" "), s: P[act[0]].s, e: P[act[act.length - 1]].e, i0: act[0] }); act = []; };
  P.forEach((p, i) => {
    const largo = [...act, i].map((k) => P[k].w).join(" ").length > 18;
    if (act.length && (act.length >= 3 || largo || p.s - P[act[act.length - 1]].e > 0.3)) cerrar();
    act.push(i);
    if (/[,.?!:]$/.test(p.w)) cerrar();
  });
  cerrar();
  return g.map((x, k) => ({ ...x, e: Math.max(x.e, g[k + 1] ? Math.min(g[k + 1].s, x.e + 0.4) : x.e + 0.4) }));
};

export const ReelG: React.FC<{ a: AnuncioG }> = ({ a }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const P = a.palabras;
  const T = (i: number) => P[i].s;
  const FIN = fin(a);
  const total = duracionG(a, fps);
  const finFrames = Math.round(FIN * fps);
  const esc = a.escenas.map((e) => ({ ...e, d: T(e.desde), h: e.hasta < 0 ? FIN + a.cierreSeg : T(e.hasta) }));

  // Zoom suave y continuo, centrado en la cara: respira entre 1,00 y 1,07 cada ~14 s. Nunca salta.
  const zoom = 1.035 - 0.035 * Math.cos((2 * Math.PI * t) / 14);

  const grupos = agrupar(P);
  const enPlaca = esc.some((e) => t >= e.d - 0.05 && t < e.h);
  const g = grupos.find((x) => t >= x.s && t < x.e);

  return (
    <AbsoluteFill style={{ background: a.tema.fondo }}>
      <Sequence name="Cámara" durationInFrames={finFrames}>
        <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `540px ${a.caraY}px` }}>
          <Video src={staticFile(`${a.carpeta}/base.mp4`)} objectFit="cover" style={{ width: "100%", height: "100%" }} />
        </AbsoluteFill>
      </Sequence>

      <Sequence name="Subtítulos" durationInFrames={finFrames}>
        {!enPlaca && g && (
          <div style={{ position: "absolute", left: 60, right: 60, top: a.subY, textAlign: "center", fontFamily: fuente(a.tema.fuenteSubtitulo), fontWeight: 700, fontSize: 60, color: "#fff",
            textShadow: "0 3px 12px rgba(0,0,0,0.75), 0 1px 2px rgba(0,0,0,0.9)", opacity: interpolate(t, [g.s, g.s + 0.08], [0.4, 1], clamp) }}>{g.t}</div>
        )}
      </Sequence>

      {esc.map((e, i) => {
        const desde = Math.round(e.d * fps);
        const dur = Math.max(6, Math.round(e.h * fps) - desde);
        return (
          <Sequence key={i} name={`${e.tipo} ${i + 1}`} from={desde} durationInFrames={dur}>
            {e.tipo === "principal" && <PlacaPrincipal tema={a.tema} lineas={e.lineas} dur={dur} tam={e.tam} />}
            {e.tipo === "pausa" && <PlacaNeutra tema={a.tema} lineas={e.lineas} dur={dur} tam={e.tam} />}
            {e.tipo === "tarjetas" && <Tarjetas tema={a.tema} tarjetas={e.tarjetas} dur={dur} ancho={e.ancho} />}
            {e.tipo === "grilla" && <Grilla tema={a.tema} videos={e.videos} dur={dur} rotulo={e.rotulo} destacados={e.destacados} desdeDestacar={e.destacados ? Math.round(dur * 0.55) : undefined} />}
          </Sequence>
        );
      })}

      {/* Sonido (wav ya mezclados con mezcla_sfx.py): swoosh suave en cada placa y música baja */}
      {esc.map((e, i) => (
        <Sequence key={`sw${i}`} from={Math.max(0, Math.round(e.d * fps) - 3)} durationInFrames={30} layout="none"><Audio src={staticFile(`${a.sfx ?? "anuncios/comun/sfx"}/swoosh.wav`)} /></Sequence>
      ))}
      <Sequence name="Música" durationInFrames={total} layout="none">
        <Audio src={staticFile(`${a.sfx ?? "anuncios/comun/sfx"}/musica.wav`)} volume={(fr) => interpolate(fr, [0, 15, total - 30, total], [0, 1, 1, 0], clamp)} />
      </Sequence>
    </AbsoluteFill>
  );
};

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9$]/g, "");
/** Índice de la primera palabra de `frase` (desde `desde`). */
export const buscadorG = (P: Palabra[]) => (frase: string, desde = 0): number => {
  const ws = frase.split(" ").map(norm);
  for (let i = desde; i < P.length; i++) if (ws.every((w, j) => P[i + j] && norm(P[i + j].w) === w)) return i;
  throw new Error(`No encontré «${frase}» en las palabras`);
};
