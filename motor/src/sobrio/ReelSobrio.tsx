// Estilo «Sobrio premium» (base: videos de vocero de Enty, 12/12/2026).
// Una persona habla a cámara y todo lo que se agrega ilustra la palabra que dice en ese momento:
// subtítulo en dos niveles (conector fino arriba, palabra clave en negrita abajo), tarjetas de foto
// flotantes y toma de apoyo arriba, las dos DETRÁS de la persona (recorte con alfa: nunca tapan la cara),
// pantalla completa con resaltado del color de la marca, lista numerada e íconos que marcan cosas del video.
// Todo el texto va en la zona segura de anuncios (y 270–1250).
// Zoom de cámara continuo y suave (nunca saltos de escala). Colores y letra: los de la marca (Tema).
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { completarTema, fuente, type Tema } from "../g/tema";

export type Palabra = { w: string; s: number; e: number };
// segundos del video original; `base` = ese tramo ya cortado (empieza en 0) y `persona` = su recorte con alfa (WebM)
export type TramoVocero = { desde: number; hasta: number; base?: string; persona?: string };
type Resalte = { w: number; hasta: number; x: number; y: number; ancho: number; alto: number };
export type EventoSobrio =
  | { tipo: "tarjetas"; items: { w: number; src: string }[]; hasta: number }
  | { tipo: "arriba"; w: number; hasta: number; src: string; foto?: boolean; desde?: number }
  | { tipo: "completa"; w: number; hasta: number; src: string; desde?: number; resaltes?: Resalte[] }
  | { tipo: "lista"; w: number; hasta: number; n: number; lineas: [string, string] }
  // Íconos: solo para marcar algo que se ve en el video (un marco, un error, una ubicación), en x/y de pantalla. Nunca en el subtítulo.
  | { tipo: "icono"; w: number; hasta: number; icono: "check" | "error" | "pin" | "flecha"; x: number; y: number };

export type AnuncioSobrio = {
  palabras: Palabra[]; // transcripción completa del video del vocero (los índices de abajo son de esta lista)
  vocero: string;
  tramos: TramoVocero[];
  tema?: Partial<Tema>;
  clave: number[]; // palabras en negrita (renglón de abajo)
  eventos: EventoSobrio[];
  correcciones?: Record<number, string>;
  cara: { x: number; y: number }; // centro de la cara en el video del vocero (origen del zoom)
  musica?: string;
  sfx?: { obturador?: string; glitch?: string; swoosh?: string }; // obturador: tarjetas; glitch: lista; swoosh: tomas
};

const FPS = 30;
// Zona segura de anuncios (regla general de Alen, 12/12): todo el texto entre y=270 y y=1250 (14 % arriba y 35 % abajo libres).
export const ZONA_ANUNCIOS = { arriba: 270, abajo: 1250 };
const SUB_ABAJO = 1235; // borde de abajo del subtítulo y de la lista (dentro de la zona segura, debajo del mentón)
const suave = Easing.bezier(0.45, 0, 0.25, 1);

// ---------- tiempos: del video original a la línea de tiempo del anuncio ----------
const armarTiempo = (tramos: TramoVocero[]) => {
  let acc = 0;
  const tabla = tramos.map((t) => { const r = { ...t, acc }; acc += t.hasta - t.desde; return r; });
  return {
    total: acc,
    tabla,
    salida: (s: number) => { const t = tabla.find((x) => s >= x.desde - 0.01 && s <= x.hasta + 0.01); return t ? t.acc + (s - t.desde) : null; },
  };
};

// Termina justo al final del último tramo, con un fundido corto (así no se cuela la frase siguiente).
export const duracionSobrio = (a: AnuncioSobrio) => Math.floor(armarTiempo(a.tramos).total * FPS);

type PalabraSalida = { i: number; w: string; s: number; e: number };
const palabrasSalida = (a: AnuncioSobrio): PalabraSalida[] => {
  const { salida } = armarTiempo(a.tramos);
  const out: PalabraSalida[] = [];
  a.palabras.forEach((p, i) => {
    const s = salida(p.s), e = salida(p.e);
    if (s != null && e != null) out.push({ i, w: a.correcciones?.[i] ?? p.w, s, e });
  });
  return out;
};

// ---------- subtítulos en dos niveles ----------
type Bloque = { palabras: PalabraSalida[]; desde: number; hasta: number };
const armarBloques = (ps: PalabraSalida[], clave: Set<number>, ocultas: Set<number>): Bloque[] => {
  const bloques: Bloque[] = [];
  let actual: PalabraSalida[] = [];
  const cerrar = () => { if (actual.length) bloques.push({ palabras: actual, desde: actual[0].s, hasta: 0 }); actual = []; };
  ps.forEach((p, k) => {
    if (ocultas.has(p.i)) { cerrar(); return; }
    const prev = actual[actual.length - 1];
    if (prev) {
      const corte = /[.,?!:;]$/.test(prev.w) || p.s - prev.e > 0.3 || actual.length >= 4 || (clave.has(prev.i) && !clave.has(p.i));
      if (corte) cerrar();
    }
    actual.push(p);
    void k;
  });
  cerrar();
  bloques.forEach((b, k) => {
    const ultima = b.palabras[b.palabras.length - 1];
    const sig = bloques[k + 1]?.desde ?? Infinity;
    // también corta donde arranca la palabra siguiente aunque esté oculta (lista numerada): nunca se pisan
    const siguiente = ps[ps.indexOf(ultima) + 1]?.s ?? Infinity;
    b.hasta = Math.min(sig, siguiente, ultima.e + 0.6);
  });
  return bloques;
};

const limpiar = (w: string) => w.replace(/[.,;:]$/, "");

const Subtitulo: React.FC<{ b: Bloque; t: number; y: number; clave: Set<number>; tema: Tema }> = ({ b, t, y, clave, tema }) => {
  const fam = fuente(tema.fuenteSubtitulo);
  const salida = interpolate(t, [b.hasta - 0.12, b.hasta], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const finas = b.palabras.filter((p) => !clave.has(p.i));
  const gruesas = b.palabras.filter((p) => clave.has(p.i));
  const palabra = (p: PalabraSalida) => {
    const v = interpolate(t, [p.s - 0.04, p.s + 0.14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
    return (
      <span key={p.i} style={{ display: "inline-block", opacity: v, transform: `translateY(${(1 - v) * 10}px)`, filter: `blur(${(1 - v) * 5}px)`, margin: "0 0.13em" }}>{limpiar(p.w)}</span>
    );
  };
  const sombra = "0 2px 14px rgba(0,0,0,.55), 0 0 3px rgba(0,0,0,.35)";
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, transform: "translateY(-100%)", textAlign: "center", color: "#fff", fontFamily: fam, opacity: salida, textShadow: sombra, lineHeight: 1.02 }}>
      {finas.length > 0 && <div style={{ fontSize: gruesas.length ? 44 : 50, fontWeight: 400, letterSpacing: -0.3 }}>{finas.map(palabra)}</div>}
      {gruesas.length > 0 && <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: -1.5, marginTop: finas.length ? -2 : 0 }}>{gruesas.map(palabra)}</div>}
    </div>
  );
};

// ---------- piezas ----------
const ventana = (t: number, a: number, b: number, entra = 0.28, sale = 0.28) =>
  interpolate(t, [a - entra * 0.3, a + entra * 0.7, b - sale * 0.5, b + sale * 0.5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });

const Icono: React.FC<{ icono: string; color: string }> = ({ icono, color }) => {
  const p = { fill: "none", stroke: color, strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={64} height={64} viewBox="0 0 48 48" style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,.45))" }}>
      {icono === "check" && (<><circle cx={24} cy={24} r={18} {...p} /><path d="M16 24.5l5.5 5.5L32.5 19" {...p} /></>)}
      {icono === "error" && (<><circle cx={24} cy={24} r={18} {...p} /><path d="M17 17l14 14M31 17L17 31" {...p} /></>)}
      {icono === "flecha" && (<><path d="M8 36l11-11 7 7 14-15" {...p} /><path d="M31 17h9v9" {...p} /></>)}
      {icono === "pin" && (<><path d="M24 42s13-12.5 13-22a13 13 0 10-26 0c0 9.5 13 22 13 22z" {...p} /><circle cx={24} cy={20} r={4.5} {...p} /></>)}
    </svg>
  );
};

const Tarjeta: React.FC<{ src: string; x: number; v: number; desdeFrame: number }> = ({ src, x, v, desdeFrame }) => {
  const esVideo = /\.mp4$/i.test(src);
  return (
    <div style={{ position: "absolute", left: x, top: 300, width: 220, height: 352, borderRadius: 24, overflow: "hidden", border: "3px solid rgba(255,255,255,.92)", boxShadow: "0 18px 40px rgba(0,0,0,.35)", opacity: v, transform: `translateY(${(1 - v) * 24}px) scale(${0.86 + v * 0.14})` }}>
      {esVideo ? (
        <Sequence from={desdeFrame} layout="none"><OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></Sequence>
      ) : (
        <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      )}
    </div>
  );
};

// ---------- reel ----------
export const ReelSobrio: React.FC<{ a: AnuncioSobrio }> = ({ a }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = frame / FPS;
  const tema = completarTema(a.tema);
  const tiempo = armarTiempo(a.tramos);
  const ps = palabrasSalida(a);
  const W = (i: number) => ps.find((p) => p.i === i) as PalabraSalida;
  const ini = (i: number) => W(i).s;
  const fin = (i: number) => W(i).e;
  // fin con margen, pero nunca más allá de donde arranca la palabra siguiente (no cruza cortes ni pantallas completas)
  const finSeguro = (i: number, extra: number) => { const k = ps.indexOf(W(i)); const sig = ps[k + 1]?.s ?? Infinity; return Math.min(W(i).e + extra, Math.max(W(i).e, sig - 0.05)); };
  const clave = new Set(a.clave);

  const ocultas = new Set<number>();
  a.eventos.forEach((ev) => { if (ev.tipo === "lista") for (let i = ev.w; i <= ev.hasta; i++) ocultas.add(i); });
  const bloques = armarBloques(ps, clave, ocultas);

  // Zoom continuo: un objetivo por frase, de una a la otra con curva (nunca vuelve de golpe).
  const objetivos = [1.0, 1.05, 1.02, 1.08, 1.03, 1.07, 1.01, 1.06]; // máx. 1,08: el mentón nunca baja hasta el subtítulo
  const frases = ps.filter((p, k) => k === 0 || /[.?!]$/.test(ps[k - 1].w)).map((p) => p.s);
  const llaves = [...frases, tiempo.total + 1];
  let escala = objetivos[0];
  for (let k = 0; k < llaves.length - 1; k++) {
    if (t >= llaves[k] && t < llaves[k + 1]) {
      const de = objetivos[k % objetivos.length], a2 = objetivos[(k + 1) % objetivos.length];
      escala = interpolate(t, [llaves[k], llaves[k + 1]], [de, a2], { easing: suave, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    }
  }
  const arribas = a.eventos.filter((e): e is Extract<EventoSobrio, { tipo: "arriba" }> => e.tipo === "arriba");
  const completas = a.eventos.filter((e): e is Extract<EventoSobrio, { tipo: "completa" }> => e.tipo === "completa");
  const enCompleta = completas.some((e) => t >= ini(e.w) - 0.1 && t <= fin(e.hasta) + 0.15);

  const subY = SUB_ABAJO;
  void enCompleta;
  const camara: React.CSSProperties = { transform: `scale(${escala})`, transformOrigin: `${a.cara.x}px ${a.cara.y}px` };
  const bloque = bloques.find((b) => t >= b.desde - 0.05 && t < b.hasta);
  const musicaFin = durationInFrames / FPS;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <AbsoluteFill style={{ backgroundColor: tema.fondo, opacity: interpolate(frame, [durationInFrames - 10, durationInFrames - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
      {/* Vocero: tramos pegados; el zoom sigue de largo entre tramos */}
      <AbsoluteFill style={camara}>
        {tiempo.tabla.map((tr, k) => (
          <Sequence key={k} from={Math.round(tr.acc * FPS)} durationInFrames={Math.round((tr.hasta - tr.desde) * FPS) + 1}>
            <OffthreadVideo src={staticFile(tr.base ?? a.vocero)} startFrom={tr.base ? 0 : Math.round(tr.desde * FPS)} volume={(f) => (k === tiempo.tabla.length - 1 ? interpolate(f, [Math.round((tr.hasta - tr.desde) * FPS) - 9, Math.round((tr.hasta - tr.desde) * FPS)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1)} style={{ width: 1080, height: 1920, objectFit: "cover" }} />
          </Sequence>
        ))}
      </AbsoluteFill>

      {/* Toma arriba: baja como una cortina detrás de la persona y se funde hacia abajo */}
      {arribas.map((e, k) => {
        const v = ventana(t, ini(e.w), fin(e.hasta) + 0.15, 0.7, 0.7);
        if (v <= 0) return null;
        const desde = Math.round(ini(e.w) * FPS) - 10;
        const alto = 980;
        const mascara = "linear-gradient(to bottom, #000 0%, #000 66%, transparent 100%)";
        const kb = interpolate(t, [ini(e.w), fin(e.hasta)], [1.04, 1.12]);
        return (
          <div key={k} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: alto, transform: `translateY(${(v - 1) * alto * 0.55}px)`, opacity: Math.min(1, v * 1.6), WebkitMaskImage: mascara, maskImage: mascara, overflow: "hidden" }}>
            {e.foto ? (
              <Img src={staticFile(e.src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${kb})` }} />
            ) : (
              <Sequence from={desde} layout="none"><OffthreadVideo src={staticFile(e.src)} startFrom={Math.round((e.desde ?? 0) * FPS)} muted style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%" }} /></Sequence>
            )}
          </div>
        );
      })}

      {/* Tarjetas flotantes */}
      {a.eventos.map((e, k) => {
        if (e.tipo !== "tarjetas") return null;
        const n = e.items.length, ancho = 220, sep = n > 2 ? 70 : 40;
        const x0 = (1080 - (n * ancho + (n - 1) * sep)) / 2;
        const salida = finSeguro(e.hasta, 0.35);
        return e.items.map((it, j) => (
          <Tarjeta key={`${k}-${j}`} src={it.src} x={x0 + j * (ancho + sep)} v={ventana(t, ini(it.w), salida, 0.32, 0.3)} desdeFrame={Math.round(ini(it.w) * FPS) - 6} />
        ));
      })}

      {/* La persona recortada encima de tarjetas y tomas: las imágenes quedan detrás de ella */}
      <AbsoluteFill style={camara}>
        {tiempo.tabla.map((tr, k) => tr.persona ? (
          <Sequence key={k} from={Math.round(tr.acc * FPS)} durationInFrames={Math.round((tr.hasta - tr.desde) * FPS) + 1}>
            <OffthreadVideo src={staticFile(tr.persona)} transparent muted style={{ width: 1080, height: 1920 }} />
          </Sequence>
        ) : null)}
      </AbsoluteFill>

      {/* Pantalla completa con resaltado del color de la marca */}
      {completas.map((e, k) => {
        const a0 = ini(e.w), b0 = fin(e.hasta) + 0.15;
        const v = interpolate(t, [a0 - 0.1, a0 + 0.18, b0 - 0.12, b0 + 0.12], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
        if (v <= 0) return null;
        const asienta = interpolate(t, [a0 - 0.1, a0 + 0.6], [1.06, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: suave });
        return (
          <AbsoluteFill key={k} style={{ opacity: v }}>
            <AbsoluteFill style={{ transform: `scale(${asienta})` }}>
              <Sequence from={Math.round(a0 * FPS) - 4} layout="none"><OffthreadVideo src={staticFile(e.src)} startFrom={Math.round((e.desde ?? 0) * FPS)} muted style={{ width: 1080, height: 1920, objectFit: "cover" }} /></Sequence>
              {(e.resaltes || []).map((r, j) => {
                const rv = ventana(t, ini(r.w), fin(r.hasta) + 0.25, 0.4, 0.35);
                if (rv <= 0) return null;
                return (
                  <div key={j} style={{ position: "absolute", left: r.x, top: r.y, width: r.ancho, height: r.alto, borderRadius: 22, background: `${tema.principal}55`, border: `4px solid ${tema.principal}`, boxShadow: `0 0 40px ${tema.principal}88`, opacity: rv, transform: `scale(${0.92 + rv * 0.08})` }} />
                );
              })}
            </AbsoluteFill>
            {/* franja oscura suave para que el subtítulo se lea sobre la pantalla */}
            <div style={{ position: "absolute", left: 0, right: 0, top: 960, height: 400, background: "linear-gradient(to bottom, transparent, rgba(0,0,0,.72) 40%, rgba(0,0,0,.72) 60%, transparent)" }} />
          </AbsoluteFill>
        );
      })}

      {/* Lista numerada (reemplaza al subtítulo mientras se dice) */}
      {a.eventos.map((e, k) => {
        if (e.tipo !== "lista") return null;
        const v = ventana(t, ini(e.w), finSeguro(e.hasta, 0.5), 0.3, 0.3);
        if (v <= 0) return null;
        const fam = fuente(tema.fuenteTitulo);
        return (
          <div key={k} style={{ position: "absolute", left: 0, right: 0, top: subY, transform: `translateY(calc(-100% + ${(1 - v) * 14}px))`, display: "flex", justifyContent: "center", alignItems: "center", gap: 20, opacity: v, fontFamily: fam, color: "#fff", textShadow: "0 2px 14px rgba(0,0,0,.55)" }}>
            <div style={{ fontSize: 150, fontWeight: 800, lineHeight: 1, color: tema.principal, letterSpacing: -4 }}>{e.n}</div>
            <div style={{ fontSize: 54, fontWeight: 700, lineHeight: 1.02, letterSpacing: -1 }}>
              <div>{e.lineas[0]}</div><div>{e.lineas[1]}</div>
            </div>
          </div>
        );
      })}

      {/* Íconos que marcan algo del video (en su lugar de la pantalla) */}
      {a.eventos.map((e, k) => {
        if (e.tipo !== "icono") return null;
        const v = ventana(t, ini(e.w), finSeguro(e.hasta, 0.4), 0.3, 0.3);
        if (v <= 0) return null;
        return (
          <div key={k} style={{ position: "absolute", left: e.x - 32, top: e.y - 32, opacity: v, transform: `scale(${0.8 + v * 0.2})` }}>
            <Icono icono={e.icono} color="#fff" />
          </div>
        );
      })}

      {bloque && <Subtitulo b={bloque} t={t} y={subY} clave={clave} tema={tema} />}
    </AbsoluteFill>

      {/* Sonido: voz del video; música baja con los medios recortados; obturador, glitch y swoosh suaves */}
      {a.musica && (
        <Audio src={staticFile(a.musica)} volume={(f) => interpolate(f / FPS, [0, 0.8, musicaFin - 1, musicaFin], [0, 0.06, 0.06, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      )}
      {a.sfx?.obturador && a.eventos.flatMap((e) => (e.tipo === "tarjetas" ? e.items.map((it) => it.w) : e.tipo === "icono" ? [e.w] : [])).map((w, k) => (
        <Sequence key={`o${k}`} from={Math.max(0, Math.round(ini(w) * FPS) - 2)} durationInFrames={20}><Audio src={staticFile(a.sfx!.obturador!)} volume={0.14} /></Sequence>
      ))}
      {a.sfx?.glitch && a.eventos.flatMap((e) => (e.tipo === "lista" ? [e.w] : [])).map((w, k) => (
        <Sequence key={`g${k}`} from={Math.max(0, Math.round(ini(w) * FPS) - 2)} durationInFrames={20}><Audio src={staticFile(a.sfx!.glitch!)} volume={0.08} /></Sequence>
      ))}
      {a.sfx?.swoosh && a.eventos.flatMap((e) => (e.tipo === "arriba" || e.tipo === "completa" ? [e.w] : [])).map((w, k) => (
        <Sequence key={`s${k}`} from={Math.max(0, Math.round(ini(w) * FPS) - 8)} durationInFrames={40}><Audio src={staticFile(a.sfx!.swoosh!)} volume={0.1} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
