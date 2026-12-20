// Base común de los estilos J a O (08/12/2026). Cada estilo arma su anuncio como una lista de «capas» con tiempos
// en índices de palabra, y esta base resuelve lo repetido:
// - cámara a pantalla completa con zoom suave y continuo (nunca salta);
// - capas DETRÁS de la persona (texto u objetos que la persona tapa): se dibujan entre la cámara y el recorte de la
//   persona (`persona.webm`, WebM con alfa hecho con scripts/recortar_persona.py);
// - capas ENCIMA (sobre la cámara) y capas PANTALLA (placas a pantalla completa);
// - las placas a pantalla completa duran como mínimo MIN_PLACA s (regla de Alen: un fondo de color de 1 s queda mal)
//   y entran y salen con fundido + desenfoque + escala suaves (nada de cortes secos ni destellos de 2 frames);
// - subtítulos con el componente de cada estilo, ocultos mientras haya una capa que «tapa» (texto una sola vez).
import React from "react";
import { AbsoluteFill, Easing, getInputProps, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { type Tema } from "../g/tema";

export type Palabra = { w: string; s: number; e: number };
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const SUAVE = Easing.bezier(0.45, 0, 0.25, 1);
export const FRENA = Easing.bezier(0.16, 1, 0.3, 1);
export const MIN_PLACA = 2.5;
/** Zona segura de Instagram (Reels): arriba tapa la cabecera, abajo el texto/usuario y a la derecha (desde y=1000) los
 *  botones. Ningún texto ni botón importante fuera de esta zona (regla del 08/12). */
export const ZONA = { arriba: 270, abajo: 1250, derecha: 960 }; // zona segura de anuncios (regla general de Alen, 12/12)
export type Cara = { t: number; x: number; y: number; w: number; h: number; boca: number; menton: number };
/** Cara de la persona en coordenadas de PANTALLA (ya con el zoom de la cámara aplicado), en el cuadro actual. */
const CaraCtx = React.createContext<Cara | null>(null);
/** Factor para los efectos de cada estilo: 0,4 si el cuadro actual es de voz, 0,9 si es pausa (lo pone la base). */
export const EfectoCtx = React.createContext<(tSeg: number) => number>(() => 0.6);
export const usarEfecto = () => React.useContext(EfectoCtx);
export const usarCara = () => React.useContext(CaraCtx);

export type Capa = {
  donde: "detras" | "encima" | "pantalla";
  desde: number; hasta: number; // índices de palabra (hasta = -1: hasta el final)
  tapa?: boolean; // oculta el subtítulo mientras está (por defecto: true en pantalla y detrás, false encima)
  min?: number; // duración mínima en s (por defecto MIN_PLACA en pantalla)
  propia?: boolean; // la capa resuelve su propia entrada y salida (sin el fundido del envoltorio), p. ej. borrado por bloques
  C: React.FC<{ dur: number; rel: (i: number) => number }>; // rel(i) = frame de la palabra i dentro de la capa
};
export type Grupo = { t: string; s: number; e: number; i0: number };
export type AnuncioBase = {
  carpeta: string; // public/<carpeta>/base.mp4 (+ persona.webm si hay capas detrás)
  palabras: Palabra[];
  tema: Tema;
  caraY: number;
  capas: Capa[];
  Sub?: React.FC<{ g: Grupo; t: number; a: AnuncioBase }>; // subtítulo del estilo
  maxPalabras?: number; // palabras por subtítulo (por defecto 3)
  cierreSeg: number;
  sinCamara?: boolean; // estilos sin persona (solo la voz)
  // Vuelta a la persona (Alen, 08/12, segundo 13 de «estilo 8-2»): al terminar una placa y volver a cámara, primero SUBE
  // la persona recortada (sin fondo) desde abajo sobre la placa y recién después la placa se desvanece y se completa el
  // fondo real. SOLO para volver a la persona: nunca con objetos (a Alen le quedó mal). Necesita persona.webm.
  vueltaPersona?: boolean;
  aperturaSilueta?: boolean; // el video arranca con la persona como silueta blanca que se revela (~0,5 s); necesita persona.webm
  entradaPlaca?: "suave" | "zoom" | "atraves"; // zoom: acercamiento + desenfoque de movimiento (~0,4 s);
  // atraves («zoom a través», estilo 12): la escena que sale se acerca fuerte y se desenfoca (la cámara se mete) y la que
  // entra llega grande y desenfocada y se asienta. Las placas seguidas no se funden: la cámara «viaja» de una a otra.
  // Zona segura de anuncios (12/12): baja la cámara N px para que entren el título arriba de la cabeza y el subtítulo
  // debajo del mentón dentro de y 270–1250. La franja de arriba que se descubre se completa con la misma toma desenfocada.
  bajar?: number;
  fondo?: string;
  zoom?: (t: number, total: number) => number;
  sfx?: { carpeta?: string; swoosh?: boolean; musica?: boolean };
  cara?: Cara[]; // seguimiento de la cara (scripts/seguir_cara.py): el zoom se centra en la cara, los gráficos la siguen
  voz?: string; // voz tratada (scripts/tratar_voz.sh): reemplaza el audio de base.mp4
  musica?: string; // pista del estilo (public/...), por defecto anuncios/comun/sfx/musica.wav
  ambiente?: boolean; // ambiente de sala muy bajo bajo todo el video (nunca silencio digital); por defecto sí
};

const fin = (a: AnuncioBase) => a.palabras[a.palabras.length - 1].e + 0.3;
export const duracionBase = (a: AnuncioBase, fps = 30) => Math.round((fin(a) + a.cierreSeg) * fps);

export const agrupar = (P: Palabra[], max = 3): Grupo[] => {
  const g: Grupo[] = [];
  let act: number[] = [];
  const cerrar = () => { if (act.length) g.push({ t: act.map((i) => P[i].w).join(" "), s: P[act[0]].s, e: P[act[act.length - 1]].e, i0: act[0] }); act = []; };
  P.forEach((p, i) => {
    const largo = [...act, i].map((k) => P[k].w).join(" ").length > 6 * max;
    if (act.length && (act.length >= max || largo || p.s - P[act[act.length - 1]].e > 0.3)) cerrar();
    act.push(i);
    if (/[,.?!:]$/.test(p.w)) cerrar();
  });
  cerrar();
  return g.map((x, k) => ({ ...x, e: Math.max(x.e, g[k + 1] ? Math.min(g[k + 1].s, x.e + 0.4) : x.e + 0.4) }));
};

/** Envoltorio de las placas a pantalla completa: entra y sale con fundido, desenfoque y escala suaves (~0,4 s). */
const VUELTA_SUBE = 15; // frames que tarda la persona recortada en subir sobre la placa
const VUELTA_FONDO = 12; // frames en que después se desvanece la placa y aparece el fondo real
const Suave: React.FC<{ dur: number; sigue?: boolean; vuelta?: boolean; zoom?: boolean; atraves?: boolean; children: React.ReactNode }> = ({ dur, sigue, vuelta, zoom, atraves, children }) => {
  const f = useCurrentFrame();
  const e = Math.min(12, Math.floor(dur / 3));
  if (atraves) {
    const kIn = interpolate(f, [0, e], [0, 1], { ...clamp, easing: FRENA });
    const kOut = sigue ? interpolate(f, [dur - 14, dur], [0, 1], { ...clamp, easing: (x) => x * x }) : 0;
    const op = interpolate(f, [0, 5], [0, 1], clamp) * (sigue ? 1 : interpolate(f, [dur - e, dur], [1, 0], { ...clamp, easing: SUAVE }));
    const esc = (1.5 - 0.5 * kIn) * (1 + 0.8 * kOut);
    const des = (1 - kIn) * 24 + kOut * 18;
    return <AbsoluteFill style={{ opacity: op, transform: `scale(${esc})`, filter: des > 0.3 ? `blur(${des}px)` : undefined }}>{children}</AbsoluteFill>;
  }
  const k = sigue ? interpolate(f, [0, e], [0, 1], { ...clamp, easing: SUAVE })
    : vuelta ? interpolate(f, [0, e, dur - VUELTA_FONDO, dur], [0, 1, 1, 0], { ...clamp, easing: SUAVE })
    : interpolate(f, [0, e, dur - e, dur], [0, 1, 1, 0], { ...clamp, easing: SUAVE });
  if (vuelta && f > e) return <AbsoluteFill style={{ opacity: k }}>{children}</AbsoluteFill>; // la salida es solo fundido: la persona ya está encima
  const s = interpolate(f, [0, e], [zoom ? 1.3 : 1.04, 1], { ...clamp, easing: FRENA });
  if (zoom && f < e) return <AbsoluteFill style={{ opacity: k, filter: `blur(${(1 - interpolate(f, [0, e], [0, 1], clamp)) * 22}px)`, transform: `scale(${s})` }}>{children}</AbsoluteFill>;
  return <AbsoluteFill style={{ opacity: k, filter: k < 1 ? `blur(${(1 - k) * 14}px)` : undefined, transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};
/** Capas sobre la cámara (encima o detrás): solo fundido suave. */
const Fundido: React.FC<{ dur: number; sigue?: boolean; vuelta?: boolean; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const e = Math.min(9, Math.floor(dur / 3));
  return <AbsoluteFill style={{ opacity: interpolate(f, [0, e, dur - e, dur], [0, 1, 1, 0], { ...clamp, easing: SUAVE }) }}>{children}</AbsoluteFill>;
};

export const ReelBase: React.FC<{ a: AnuncioBase }> = ({ a }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const P = a.palabras;
  const FIN = fin(a);
  const total = duracionBase(a, fps);
  const finFrames = Math.round(FIN * fps);

  // tiempos de las capas: las de pantalla duran al menos MIN_PLACA y no se pisan entre sí
  let corre = 0;
  const capas = a.capas.map((c) => {
    const pant = c.donde === "pantalla";
    let d = Math.max(0, P[c.desde].s - 0.08);
    if (pant) d = Math.max(d, corre);
    let h = c.hasta < 0 ? FIN + a.cierreSeg : P[c.hasta].s - 0.08;
    h = Math.max(h, d + (c.min ?? (pant ? MIN_PLACA : 1.2)));
    if (pant) corre = h;
    return { ...c, d, h, tapa: c.tapa ?? c.donde !== "encima", encadena: false };
  });
  // placas seguidas: la de abajo no se desvanece, la siguiente entra encima (fundido cruzado, sin pasar por negro)
  capas.forEach((c, i) => {
    if (c.donde !== "pantalla") return;
    const sig = capas.find((o, j) => j > i && o.donde === "pantalla");
    if (sig && sig.d - c.h < 0.1) c.encadena = true;
  });
  // La vuelta a la persona es la favorita de Alen, pero sin abusar (08/12): solo en la MITAD de las vueltas a cámara
  // (la 1.ª, la 3.ª, la 5.ª…); en las demás, el fundido suave de siempre.
  const vueltas = capas.filter((c) => !!a.vueltaPersona && !a.sinCamara && c.donde === "pantalla" && !c.encadena && c.hasta >= 0);
  const conVuelta = (c: (typeof capas)[number]) => vueltas.indexOf(c) >= 0 && vueltas.indexOf(c) % 2 === 0;
  const tapa = capas.some((c) => c.tapa && t >= c.d && t < c.h);
  // una placa «tapa» el subtítulo mientras se ve, incluido el tramo en que se funde con la siguiente
  const pantallaActiva = capas.some((c) => c.donde === "pantalla" && c.tapa && t >= c.d - 0.05 && t < c.h + (c.encadena ? 14 / fps : 0));
  const zoom = a.zoom ? a.zoom(t, total / fps) : 1.035 - 0.035 * Math.cos((2 * Math.PI * t) / 14);
  // cara del cuadro actual: el zoom se centra en ella y se pasa en coordenadas de pantalla a los gráficos
  const c0 = a.cara ? a.cara[Math.min(a.cara.length - 1, Math.max(0, Math.round(t * 30)))] : null;
  const ox = c0 ? c0.x : 540, oy = c0 ? c0.y : a.caraY;
  const bajar = a.sinCamara ? 0 : a.bajar ?? 0;
  const enPantalla = (v: number, o: number) => o + (v - o) * zoom + bajar;
  const cara: Cara | null = c0 ? { ...c0, x: ox, y: oy + bajar, w: c0.w * zoom, h: c0.h * zoom, boca: enPantalla(c0.boca, oy), menton: enPantalla(c0.menton, oy) } : null;
  // el subtítulo nunca tapa la boca: si el mentón baja, el subtítulo baja con él
  // (con `bajar`, los subtítulos de cada estilo ya están puestos más abajo: el empuje cuenta desde ahí y nunca pasa de 20 px)
  const empuje = cara ? Math.min(bajar ? 20 : Infinity, Math.max(0, cara.menton + 50 - 1090 - bajar)) : 0;
  const soloFondo = !!getInputProps().soloFondo; // para medir la mezcla: render sin la voz
  // música que baja ~8 dB mientras se habla y sube en las pausas (rampas de ~0,25 s)
  const tramos: [number, number][] = [];
  P.forEach((p) => { const u = tramos[tramos.length - 1]; if (u && p.s - u[1] < 0.5) u[1] = p.e; else tramos.push([p.s, p.e]); });
  // Alen (08/12): el audio estaba mejor ANTES de la pulida → sin bajadas automáticas de música ni de efectos.
  const AUDIO_PULIDO = false;
  const duck = (tt: number) => {
    if (!AUDIO_PULIDO) return 1;
    let d = Infinity;
    for (const [s0, e0] of tramos) { if (tt >= s0 - 0.2 && tt <= e0 + 0.25) return 0.4; d = Math.min(d, Math.abs(tt - s0 + 0.2), Math.abs(tt - e0 - 0.25)); }
    return interpolate(d, [0, 0.3], [0.4, 1], clamp);
  };
  /** Volumen de un efecto que suena en `tt`: si cae mientras se habla, va ~8 dB más bajo (la voz siempre ≥ 14 dB arriba). */
  const efectoBajo = (tt: number) => (!AUDIO_PULIDO ? 1 : duck(tt) < 0.6 ? 0.4 : 0.9);
  const grupos = agrupar(P, a.maxPalabras ?? 3);
  const g = grupos.find((x) => t >= x.s && t < x.e);
  const hayDetras = capas.some((c) => c.donde === "detras");
  const camara = { transform: `translateY(${bajar}px) scale(${zoom})`, transformOrigin: `${ox}px ${oy}px` };
  const sfx = a.sfx?.carpeta ?? "anuncios/comun/sfx";

  const capa = (c: (typeof capas)[number], i: number) => {
    const desde = Math.round(c.d * fps);
    const dur = Math.max(8, Math.round(c.h * fps) - desde + (c.encadena ? 14 : 0) + (conVuelta(c) ? VUELTA_FONDO : 0));
    const rel = (k: number) => Math.round((P[k].s - c.d) * fps);
    const W = c.donde === "pantalla" ? Suave : Fundido;
    return <Sequence key={i} name={`${c.donde} ${i + 1}`} from={desde} durationInFrames={dur}>
      {/* los efectos de la capa saben si caen mientras se habla (tiempo relativo a la capa → absoluto) */}
      <EfectoCtx.Provider value={(ts: number) => efectoBajo(c.d + ts)}>
      {c.propia ? <c.C dur={dur} rel={rel} /> : <W dur={dur} sigue={c.encadena} vuelta={conVuelta(c)} zoom={a.entradaPlaca === "zoom"} atraves={a.entradaPlaca === "atraves"}><c.C dur={dur} rel={rel} /></W>}
      </EfectoCtx.Provider>
    </Sequence>;
  };
  /** La persona recortada sube desde abajo sobre la placa (mismo zoom y mismo cuadro que la cámara de abajo). */
  const vuelta = (c: (typeof capas)[number], i: number) => {
    const desde = Math.max(0, Math.round(c.h * fps) - VUELTA_SUBE);
    return (
      <Sequence key={`v${i}`} name="Vuelta a la persona" from={desde} durationInFrames={VUELTA_SUBE + VUELTA_FONDO}>
        <SubePersona carpeta={a.carpeta} camara={camara} trim={desde} />
      </Sequence>
    );
  };

  return (
    <CaraCtx.Provider value={cara}><EfectoCtx.Provider value={efectoBajo}>
    <AbsoluteFill style={{ background: a.fondo ?? "#000" }}>
      {a.voz && !soloFondo && <Audio src={staticFile(a.voz)} />}
      {a.sinCamara ? (
        !a.voz && !soloFondo && <Audio src={staticFile(`${a.carpeta}/base.mp4`)} />
      ) : (
        <>
          {bajar > 0 && (
            // franja de arriba: la misma toma ampliada y desenfocada, fundida con la de adelante (no se nota el corte)
            <AbsoluteFill style={{ transform: `scale(${1.25 * zoom})`, transformOrigin: "50% 0%", filter: "blur(26px)" }}><Video src={staticFile(`${a.carpeta}/base.mp4`)} muted objectFit="cover" style={{ width: "100%", height: "100%" }} /></AbsoluteFill>
          )}
          <AbsoluteFill style={{ ...camara, ...(bajar > 0 ? { WebkitMaskImage: `linear-gradient(to bottom, transparent 0px, #000 ${Math.round(bajar * 0.9)}px)`, maskImage: `linear-gradient(to bottom, transparent 0px, #000 ${Math.round(bajar * 0.9)}px)` } : {}) }}><Video src={staticFile(`${a.carpeta}/base.mp4`)} muted={!!a.voz || soloFondo} objectFit="cover" style={{ width: "100%", height: "100%" }} /></AbsoluteFill>
          {/* lo que va detrás de la persona se mueve con la cámara: parece parte de la habitación */}
          <AbsoluteFill style={camara}>{capas.map((c, i) => (c.donde === "detras" ? capa(c, i) : null))}</AbsoluteFill>
          {hayDetras && (
            <AbsoluteFill style={camara}><OffthreadVideo src={staticFile(`${a.carpeta}/persona.webm`)} transparent muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></AbsoluteFill>
          )}
        </>
      )}
      {a.aperturaSilueta && !a.sinCamara && (
        <Sequence name="Silueta de apertura" durationInFrames={18}><Silueta carpeta={a.carpeta} camara={camara} /></Sequence>
      )}
      {capas.map((c, i) => (c.donde === "encima" ? capa(c, i) : null))}
      {capas.map((c, i) => (c.donde === "pantalla" ? capa(c, i) : null))}
      {capas.map((c, i) => (conVuelta(c) ? vuelta(c, i) : null))}
      {/* el subtítulo va arriba de todo: sobre una placa solo si esa placa no «tapa» (p. ej. imágenes de apoyo) */}
      {a.Sub && !tapa && !pantallaActiva && g && frame < finFrames && <AbsoluteFill style={{ transform: `translateY(${empuje}px)` }}><a.Sub key={g.s} g={g} t={t} a={a} /></AbsoluteFill>}

      {a.sfx?.swoosh !== false && capas.filter((c) => c.donde === "pantalla").map((c, i) => (
        <Sequence key={`sw${i}`} from={Math.max(0, Math.round(c.d * fps) - 3)} durationInFrames={30} layout="none"><Audio src={staticFile(`${sfx}/swoosh.wav`)} volume={efectoBajo(c.d)} /></Sequence>
      ))}
      {a.sfx?.musica !== false && (
        <Sequence name="Música" durationInFrames={total} layout="none">
          <Audio src={staticFile(a.musica ?? `${sfx}/musica.wav`)} volume={(fr) => interpolate(fr, [0, 15, total - 30, total], [0, 1, 1, 0], clamp) * duck(fr / fps)} />
        </Sequence>
      )}
      {a.ambiente === true && <Audio src={staticFile("anuncios/comun/sfx/ambiente.wav")} loop />}
    </AbsoluteFill>
    </EfectoCtx.Provider></CaraCtx.Provider>
  );
};

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9$]/g, "");
export const buscador = (P: Palabra[]) => (frase: string, desde = 0): number => {
  const ws = frase.split(" ").map(norm);
  for (let i = desde; i < P.length; i++) if (ws.every((w, j) => P[i + j] && norm(P[i + j].w) === w)) return i;
  throw new Error(`No encontré «${frase}» en las palabras`);
};

/** La persona como silueta blanca (su recorte lleno de blanco) que se desvanece y deja ver la imagen real. */
const Silueta: React.FC<{ carpeta: string; camara: React.CSSProperties }> = ({ carpeta, camara }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ ...camara, opacity: interpolate(f, [4, 18], [1, 0], { ...clamp, easing: SUAVE }) }}>
      <OffthreadVideo src={staticFile(`${carpeta}/persona.webm`)} transparent muted style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0) invert(1)" }} />
    </AbsoluteFill>
  );
};

/** Persona recortada que sube desde abajo (frames 0 a VUELTA_SUBE) y se queda mientras la placa de abajo se desvanece. */
const SubePersona: React.FC<{ carpeta: string; camara: React.CSSProperties; trim: number }> = ({ carpeta, camara, trim }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, VUELTA_SUBE], [0, 1], { ...clamp, easing: FRENA });
  return (
    <AbsoluteFill style={{ transform: `translateY(${(1 - k) * 1100}px)`, opacity: interpolate(f, [0, 4], [0, 1], clamp) }}>
      <AbsoluteFill style={camara}><OffthreadVideo src={staticFile(`${carpeta}/persona.webm`)} trimBefore={trim} transparent muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Aparición 0 → 1 desde el frame `en`. */
export const ap = (f: number, en: number, largo = 12, e = FRENA) => interpolate(f, [en, en + largo], [0, 1], { ...clamp, easing: e });
