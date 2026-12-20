// Estilo I «Elegante» (base: Pruebas IA/Estilo 14.mp4, 08/12/2026). Se adapta a la marca (tema de src/g/tema.ts).
// - Frases «al pecho»: debajo del micrófono (subY + 120). Blancas con sombra doble para leerse sobre ropa clara.
// - Cámara a pantalla completa con un acercamiento lento y continuo (de 1,00 a 1,06 en todo el video).
// - Tipografía cinética: cada frase aparece palabra por palabra (de gris desenfocado a blanco nítido) al lado de la
//   persona; la palabra clave (fin de oración o marcada) va en su propio renglón, más grande y en negrita.
// - Placas planas de una sola palabra: oscura (fondo de la marca) o clara (texto de la marca), corte seco.
// - Abre con una cortina negra que se corre y cierra con fundido a negro. Sin efectos de sonido: solo música baja.
import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { fuente, pesoTitulo, type Tema } from "../g/tema";

export type Palabra = { w: string; s: number; e: number };
export type PlacaI = { desde: number; hasta: number; texto: string; clara?: boolean; minSeg?: number }; // índices de palabra
/** Duración mínima de cada placa de color (pedido de Alen, 08/12: de 2 a 3 s; en 1 s queda mal). */
export const PLACA_MIN_SEG = 2.5;
export type AnuncioI = {
  carpeta: string;
  palabras: Palabra[];
  tema: Tema;
  caraY: number; // altura de los ojos
  subY: number; // debajo del mentón (frases «al pecho»)
  ladoX?: number; // borde izquierdo de las frases «al costado» de la cabeza (por defecto 760)
  enfasis?: string[]; // palabras o frases que van en negrita además del final de cada oración
  placas: PlacaI[];
  cierreSeg: number;
  sfx?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SUAVE = Easing.bezier(0.45, 0, 0.25, 1);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9$]/g, "");
const fin = (a: AnuncioI) => a.palabras[a.palabras.length - 1].e + 0.3;
export const duracionI = (a: AnuncioI, fps = 30) => Math.round((fin(a) + a.cierreSeg) * fps);

type Frase = { idx: number[]; s: number; e: number; fuerte: Set<number>; lado: boolean };
/** Frases de hasta 6 palabras (corta en signos y pausas); marca en negrita el final de oración y las palabras de `enfasis`. */
const armarFrases = (P: Palabra[], enfasis: string[]): Frase[] => {
  const fuertes = new Set<number>();
  P.forEach((p, i) => { if (/[.?!]$/.test(p.w)) fuertes.add(i); });
  enfasis.forEach((fr) => {
    const ws = fr.split(" ").map(norm);
    for (let i = 0; i < P.length; i++) if (ws.every((w, j) => P[i + j] && norm(P[i + j].w) === w)) ws.forEach((_, j) => fuertes.add(i + j));
  });
  const fr: Frase[] = [];
  let act: number[] = [];
  const cerrar = () => { if (act.length) fr.push({ idx: act, s: P[act[0]].s, e: P[act[act.length - 1]].e, fuerte: new Set(act.filter((i) => fuertes.has(i))), lado: false }); act = []; };
  P.forEach((p, i) => {
    if (act.length && (act.length >= 6 || p.s - P[act[act.length - 1]].e > 0.35)) cerrar();
    act.push(i);
    if (/[,.?!:]$/.test(p.w)) cerrar();
  });
  cerrar();
  // frases cortas alternan al costado de la cabeza (una de cada tres), el resto va al pecho
  fr.forEach((f, k) => {
    const largo = f.idx.map((i) => P[i].w).join(" ").length;
    const fuerteLargo = Math.max(0, ...[...f.fuerte].map((i) => P[i].w.length));
    f.lado = k % 3 === 1 && largo <= 18 && fuerteLargo <= 9;
  });
  return fr.map((f, k) => ({ ...f, e: Math.min(fr[k + 1] ? fr[k + 1].s : f.e + 0.6, f.e + 0.6) }));
};

/** Renglones: las palabras normales se agrupan hasta ~14 letras; cada tramo en negrita va en su propio renglón. */
const renglones = (P: Palabra[], f: Frase) => {
  const r: { idx: number[]; fuerte: boolean }[] = [];
  f.idx.forEach((i) => {
    const fu = f.fuerte.has(i);
    const ult = r[r.length - 1];
    const cabe = ult && ult.fuerte === fu && (fu || [...ult.idx, i].map((k) => P[k].w).join(" ").length <= 14);
    if (cabe) ult.idx.push(i); else r.push({ idx: [i], fuerte: fu });
  });
  return r;
};

const FraseI: React.FC<{ a: AnuncioI; f: Frase; t: number }> = ({ a, f, t }) => {
  const P = a.palabras;
  const sale = interpolate(t, [f.e - 0.18, f.e], [1, 0], clamp);
  const fino = fuente(a.tema.fuenteTexto), grueso = fuente(a.tema.fuenteTitulo);
  const pos: React.CSSProperties = f.lado
    ? { left: a.ladoX ?? 760, width: 1040 - (a.ladoX ?? 760), top: a.caraY - 70, textAlign: "left" }
    : { left: 60, right: 60, top: a.subY + 120, textAlign: "center" };
  return (
    <div style={{ position: "absolute", ...pos, opacity: sale, filter: `blur(${(1 - sale) * 6}px)` }}>
      {renglones(P, f).map((r, k) => (
        <div key={k} style={{ fontFamily: r.fuerte ? grueso : fino, fontWeight: r.fuerte ? Math.max(pesoTitulo(a.tema.fuenteTitulo), 700) : 400,
          fontSize: r.fuerte ? 86 : 56, lineHeight: r.fuerte ? 0.95 : 0.98, letterSpacing: r.fuerte ? -1.5 : -0.8, color: "#fff",
          textShadow: "0 2px 6px rgba(0,0,0,.55), 0 4px 26px rgba(0,0,0,.6)" }}>
          {r.idx.map((i, j) => {
            const k2 = interpolate(t, [P[i].s - 0.04, P[i].s + 0.22], [0, 1], { ...clamp, easing: SUAVE });
            return <span key={i} style={{ opacity: t < P[i].s - 0.04 ? 0 : 0.3 + 0.7 * k2, filter: `blur(${(1 - k2) * 5}px)`, display: "inline-block", whiteSpace: "pre" }}>{(j ? " " : "") + P[i].w}</span>;
          })}
        </div>
      ))}
    </div>
  );
};

/** Palabra de la placa: entra con un fundido y un desenfoque suaves y se acerca apenas mientras dura. */
const TextoPlaca: React.FC<{ color: string; familia: string; texto: string; dur: number }> = ({ color, familia, texto, dur }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [2, 16], [0, 1], { ...clamp, easing: SUAVE });
  const sale = interpolate(f, [dur - 8, dur], [1, 0], clamp);
  return <div style={{ fontFamily: familia, fontWeight: 400, fontSize: 64, letterSpacing: -1, color, opacity: k * sale, filter: `blur(${(1 - k) * 8}px)`, transform: `scale(${1 + 0.05 * (f / dur)})` }}>{texto}</div>;
};

export const ReelI: React.FC<{ a: AnuncioI }> = ({ a }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const P = a.palabras;
  const FIN = fin(a);
  const total = duracionI(a, fps);
  const finFrames = Math.round(FIN * fps);
  // Cada placa dura al menos PLACA_MIN_SEG; si una se alarga, la siguiente arranca cuando termina la anterior.
  let corre = 0;
  const placas = a.placas.map((p) => {
    const d = Math.max(P[p.desde].s - 0.05, corre);
    const h = p.hasta < 0 ? FIN + a.cierreSeg : Math.max(P[p.hasta].s - 0.05, d + (p.minSeg ?? PLACA_MIN_SEG));
    corre = h;
    return { ...p, d, h };
  });
  const frases = armarFrases(P, a.enfasis ?? []);
  const enPlaca = placas.some((p) => t >= p.d && t < p.h);
  const fr = frases.find((x) => t >= x.s - 0.05 && t < x.e);

  // acercamiento lento y continuo, con curva suave al principio y al final
  const zoom = interpolate(frame, [0, total], [1, 1.06], { ...clamp, easing: Easing.bezier(0.4, 0, 0.6, 1) });
  const cortina = interpolate(frame, [4, 26], [0, 1], { ...clamp, easing: Easing.bezier(0.65, 0, 0.2, 1) });
  const negro = interpolate(frame, [total - Math.round(a.cierreSeg * fps), total - 4], [0, 1], { ...clamp, easing: SUAVE });

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `540px ${a.caraY}px` }}>
        <Video src={staticFile(`${a.carpeta}/base.mp4`)} objectFit="cover" style={{ width: "100%", height: "100%" }} />
      </AbsoluteFill>

      {!enPlaca && fr && frame < finFrames && <FraseI key={fr.s} a={a} f={fr} t={t} />}

      {placas.map((p, i) => {
        const desde = Math.round(p.d * fps);
        return (
          <Sequence key={i} name={`placa ${p.texto}`} from={desde} durationInFrames={Math.max(4, Math.round(p.h * fps) - desde)}>
            <AbsoluteFill style={{ background: p.clara ? a.tema.texto : a.tema.fondo, display: "grid", placeItems: "center" }}>
              <TextoPlaca color={p.clara ? a.tema.fondo : a.tema.texto} familia={fuente(a.tema.fuenteTexto)} texto={p.texto} dur={Math.max(4, Math.round(p.h * fps) - desde)} />
            </AbsoluteFill>
          </Sequence>
        );
      })}

      {/* cortina negra de apertura: dos paños que se corren hacia los costados */}
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 540 * (1 - cortina), background: "#000" }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: 540 * (1 - cortina), background: "#000" }} />
      <AbsoluteFill style={{ background: "#000", opacity: negro }} />

      <Sequence name="Música" durationInFrames={total} layout="none">
        <Audio src={staticFile(`${a.sfx ?? "anuncios/comun/sfx"}/musica.wav`)} volume={(fr2) => interpolate(fr2, [0, 20, total - 40, total], [0, 1, 1, 0], clamp)} />
      </Sequence>
    </AbsoluteFill>
  );
};

/** Índice de la primera palabra de `frase` (desde `desde`). */
export const buscadorI = (P: Palabra[]) => (frase: string, desde = 0): number => {
  const ws = frase.split(" ").map(norm);
  for (let i = desde; i < P.length; i++) if (ws.every((w, j) => P[i + j] && norm(P[i + j].w) === w)) return i;
  throw new Error(`No encontré «${frase}» en las palabras`);
};
