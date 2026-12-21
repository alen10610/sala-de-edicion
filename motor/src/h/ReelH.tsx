// Motor de anuncios con el estilo «Pizarra dibujada a mano»: persona a cámara a pantalla completa con zoom suave y continuo,
// subtítulos de 1 a 3 palabras en mayúsculas a la altura del pecho y, cada pocos segundos, una de estas piezas:
//   gigante   palabra o número enorme arriba de la cabeza (sobre la cámara)
//   pizarra   tablet blanca con un esquema que se dibuja a mano (pantalla completa)
//   arbol     íconos conectados sobre la plancha de corte (pantalla completa)
//   degrade   placa de manchas de color con una lista que se escribe (pantalla completa)
//   garabatos rayos a mano alrededor de la persona (sobre la cámara, deja el subtítulo)
//   cta       tres flechas hacia abajo (sobre la cámara, deja el subtítulo)
// Colores y letras: el tema de la marca. Sobre gigante/pizarra/árbol/degradé no va subtítulo (texto una sola vez).
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { Img } from "remotion";
import { type Tema } from "../g/tema";
import { Arbol, Destello, FlechasCTA, Garabatos, Gigante, PlacaDegrade, Pizarra, SubtituloH, type Icono } from "./piezas";

export type Palabra = { w: string; s: number; e: number };
// `en` (índice de palabra) = cuándo aparece ese ítem dentro de la escena
export type EscenaH =
  | { tipo: "gigante"; desde: number; hasta: number; lineas: { t: string; tam?: number }[]; acento?: number; y?: number } // y: borde superior (por defecto 40; sin persona, dentro de la zona segura)
  | { tipo: "pizarra"; desde: number; hasta: number; filas: { a: string; b: string; en: number }[]; titulo?: string; tacharEn?: number }
  | { tipo: "arbol"; desde: number; hasta: number; raiz: { icono: Icono; rotulo?: string }; hijos: { icono: Icono; rotulo: string; en: number }[] }
  | { tipo: "degrade"; desde: number; hasta: number; items: { t: string; en: number }[]; tam?: number; lista?: boolean }
  | { tipo: "garabatos"; desde: number; hasta: number }
  | { tipo: "cta"; desde: number; hasta: number };

export type AnuncioH = {
  carpeta: string; // public/<carpeta>/base.mp4
  sfx?: string;
  palabras: Palabra[];
  tema: Tema;
  escenas: EscenaH[]; // desde/hasta = índice de palabra (hasta = -1: hasta el final del cierre)
  caraY: number; // altura de los ojos (centro del zoom)
  subY: number; // borde superior del subtítulo (pecho, debajo del mentón)
  cierreSeg: number;
  pastilla?: boolean; // subtítulos en minúscula con pastilla oscura (variante del anuncio de las 5 lecciones)
  // SIN persona (pedido de Alen, 10/12): en vez de base.mp4, una secuencia de tomas (stock de la marca, IA o banco) que
  // cambian en cada índice de palabra, con el mismo zoom suave y continuo; la voz va aparte en `voz`.
  tomas?: { desde: number; src: string; foto?: boolean; desdeSeg?: number; posicion?: string }[];
  voz?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const PANTALLA = ["pizarra", "arbol", "degrade"];
const SIN_SUBS = [...PANTALLA, "gigante"];
const fin = (a: AnuncioH) => a.palabras[a.palabras.length - 1].e + 0.3;
export const duracionH = (a: AnuncioH, fps = 30) => Math.round((fin(a) + a.cierreSeg) * fps);

/** Grupos de 1 a 3 palabras (corta en pausas y signos), con tiempos. */
const agrupar = (P: Palabra[]) => {
  const g: { t: string; s: number; e: number }[] = [];
  let act: number[] = [];
  const cerrar = () => { if (act.length) g.push({ t: act.map((i) => P[i].w.replace(/[.,]$/, "")).join(" "), s: P[act[0]].s, e: P[act[act.length - 1]].e }); act = []; };
  P.forEach((p, i) => {
    const largo = [...act, i].map((k) => P[k].w).join(" ").length > 16;
    if (act.length && (act.length >= 3 || largo || p.s - P[act[act.length - 1]].e > 0.3)) cerrar();
    act.push(i);
    if (/[,.?!:]$/.test(p.w)) cerrar();
  });
  cerrar();
  return g.map((x, k) => ({ ...x, e: Math.max(x.e, g[k + 1] ? Math.min(g[k + 1].s, x.e + 0.4) : x.e + 0.4) }));
};

export const ReelH: React.FC<{ a: AnuncioH }> = ({ a }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const P = a.palabras;
  const T = (i: number) => P[i].s;
  const FIN = fin(a);
  const total = duracionH(a, fps);
  const finFrames = Math.round(FIN * fps);
  const esc = a.escenas.map((e) => ({ ...e, d: T(e.desde), h: e.hasta < 0 ? FIN + a.cierreSeg : T(e.hasta) }));
  const rel = (d: number, i: number) => Math.round((T(i) - d) * fps); // frame relativo a la escena

  const zoom = 1.035 - 0.035 * Math.cos((2 * Math.PI * t) / 14); // continuo, nunca salta
  const grupos = agrupar(P);
  const tapa = esc.some((e) => SIN_SUBS.includes(e.tipo) && t >= e.d - 0.05 && t < e.h);
  const g = grupos.find((x) => t >= x.s && t < x.e);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Cámara" durationInFrames={Math.max(finFrames, total)}>
        <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `540px ${a.caraY}px` }}>
          {a.tomas ? <Tomas a={a} /> : <Video src={staticFile(`${a.carpeta}/base.mp4`)} objectFit="cover" style={{ width: "100%", height: "100%" }} />}
        </AbsoluteFill>
      </Sequence>

      {a.voz && <Audio src={staticFile(a.voz)} />}
      <Sequence name="Subtítulos" durationInFrames={finFrames}>
        {!tapa && g && <SubtituloH key={g.s} tema={a.tema} texto={g.t} y={a.subY} desde={Math.round(g.s * fps)} pastilla={a.pastilla} />}
      </Sequence>

      {esc.map((e, i) => {
        const desde = Math.round(e.d * fps);
        const dur = Math.max(8, Math.round(e.h * fps) - desde);
        return (
          <Sequence key={i} name={`${e.tipo} ${i + 1}`} from={desde} durationInFrames={dur}>
            {e.tipo === "gigante" && <Gigante tema={a.tema} lineas={e.lineas} dur={dur} acento={e.acento} y={e.y} />}
            {e.tipo === "pizarra" && <Pizarra tema={a.tema} dur={dur} titulo={e.titulo} filas={e.filas.map((r) => ({ ...r, en: rel(e.d, r.en) }))} tachar={e.tacharEn !== undefined ? rel(e.d, e.tacharEn) : undefined} />}
            {e.tipo === "arbol" && <Arbol tema={a.tema} dur={dur} raiz={e.raiz} hijos={e.hijos.map((h) => ({ ...h, en: rel(e.d, h.en) }))} />}
            {e.tipo === "degrade" && <PlacaDegrade tema={a.tema} dur={dur} tam={e.tam} lista={e.lista} items={e.items.map((x) => ({ ...x, en: rel(e.d, x.en) }))} />}
            {e.tipo === "garabatos" && <Garabatos dur={dur} cy={a.caraY + 60} />}
            {e.tipo === "cta" && <FlechasCTA dur={dur} y={a.subY + 150} />}
          </Sequence>
        );
      })}

      {/* Destello con los colores de la marca en la entrada y la salida de cada placa a pantalla completa */}
      {esc.filter((e) => PANTALLA.includes(e.tipo)).flatMap((e, i) => [e.d, e.h].map((s, k) => (
        <Sequence key={`d${i}${k}`} name="Destello" from={Math.max(0, Math.round(s * fps) - 6)} durationInFrames={12}><Destello tema={a.tema} dur={12} /></Sequence>
      )))}

      {/* Sonido (wav ya mezclados con mezcla_sfx.py): swoosh en cada pieza y música baja */}
      {esc.map((e, i) => (
        <Sequence key={`sw${i}`} from={Math.max(0, Math.round(e.d * fps) - 3)} durationInFrames={30} layout="none"><Audio src={staticFile(`${a.sfx ?? "anuncios/comun/sfx"}/${e.tipo === "gigante" ? "pop" : "swoosh"}.wav`)} /></Sequence>
      ))}
      <Sequence name="Música" durationInFrames={total} layout="none">
        <Audio src={staticFile(`${a.sfx ?? "anuncios/comun/sfx"}/musica.wav`)} volume={(fr) => interpolate(fr, [0, 15, total - 30, total], [0, 1, 1, 0], clamp)} />
      </Sequence>
    </AbsoluteFill>
  );
};

/** Tomas de fondo (sin persona): cada una entra con un fundido corto sobre la anterior, sin pasar por negro. */
const Tomas: React.FC<{ a: AnuncioH }> = ({ a }) => {
  const { fps } = useVideoConfig();
  const P = a.palabras;
  const total = duracionH(a, fps);
  const L = a.tomas!;
  return (
    <>
      {L.map((tm, k) => {
        const desde = k === 0 ? 0 : Math.round((P[tm.desde].s - 0.08) * fps);
        const hasta = k + 1 < L.length ? Math.round((P[L[k + 1].desde].s - 0.08) * fps) + 8 : total;
        return (
          <Sequence key={k} name={`toma ${k + 1}`} from={desde} durationInFrames={Math.max(8, hasta - desde)}>
            <FundidoToma primera={k === 0}>
              {tm.foto ? <Img src={staticFile(tm.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: tm.posicion ?? "50% 50%" }} />
                : <Video src={staticFile(tm.src)} muted trimBefore={Math.round((tm.desdeSeg ?? 0) * fps)} objectFit="cover" style={{ width: "100%", height: "100%", objectPosition: tm.posicion ?? "50% 50%" }} />}
            </FundidoToma>
          </Sequence>
        );
      })}
    </>
  );
};
const FundidoToma: React.FC<{ primera: boolean; children: React.ReactNode }> = ({ primera, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#000", opacity: primera ? 1 : interpolate(f, [0, 8], [0, 1], clamp) }}>{children}</AbsoluteFill>;
};

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9$]/g, "");
/** Índice de la primera palabra de `frase` (desde `desde`). */
export const buscadorH = (P: Palabra[]) => (frase: string, desde = 0): number => {
  const ws = frase.split(" ").map(norm);
  for (let i = desde; i < P.length; i++) if (ws.every((w, j) => P[i + j] && norm(P[i + j].w) === w)) return i;
  throw new Error(`No encontré «${frase}» en las palabras`);
};
