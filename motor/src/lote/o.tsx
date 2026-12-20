// Estilo O «Número 3D» v2 (base: Pruebas IA/Estilo 13; mejoras pedidas por Alen el 08/12):
// 1. Números 3D REALES (Three.js, ver numero3d.tsx) DETRÁS de la persona: bisel, brillo, reflejos; entran desde la cámara.
// 2. Subtítulo palabra por palabra: la clave grande en negrita del color de la marca, el resto chico; tachadura roja
//    tipo marcador sobre la palabra que se corrige.
// 3. Placa de chat en 3D (pantalla inclinada en perspectiva que gira lento, globos que crecen escribiéndose).
// 4. Sobre la cámara: fila de avatares con anillo brillante, tarjetas de comentarios con barra roja/verde, chips blancos
//    de vidrio, proceso en pasos con íconos unidos por línea punteada.
// 5. Titular grande detrás de la cabeza. 6. Anillo de foco alrededor de la cara (SIN tocar el color de la imagen).
// 7. Pantalla partida: la persona arriba en tarjeta redondeada, grilla de capturas abajo, pastilla en la costura.
// 8. Silueta blanca de apertura. 9. Sonido. 10. Ritmo: algo nuevo cada 2-4 s.
import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { ReelBase, ap, clamp, duracionBase, usarCara, type AnuncioBase, type Grupo, type Palabra, usarEfecto } from "./base";
import { C, CARA, CARA_Y, CARPETA, MENTON, P_MUESTRA, W, aclarar, oscurecer, tamanoQueEntra } from "./comun";
import { SvgIcono, type Icono } from "./iconos";
import { Numero3D } from "./numero3d";
import { fuente, type Tema } from "../g/tema";

const Sonido: React.FC<{ src: string; en?: number; vol?: number }> = ({ src, en = 0, vol = 1 }) => {
  // el efecto baja si cae mientras se habla (la base sabe cuándo): la voz queda siempre ≥ 14 dB arriba
  const ef = usarEfecto(), { fps } = useVideoConfig();
  return <Sequence from={Math.max(0, en)} durationInFrames={60} layout="none"><Audio src={staticFile(src)} volume={vol * ef(Math.max(0, en) / fps)} /></Sequence>;
};
const POP = "anuncios/comun/sfx/pop.wav", GOLPE = "anuncios/k/sfx/golpe.wav", WHOOSH = "anuncios/k/sfx/whoosh.wav";
const limpia = (w: string) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

/** Subtítulo: palabras que aparecen de a una; la clave grande y negrita del color principal; `tachar` = palabras que se
 *  tachan con un trazo rojo de marcador al decirse. */
const subO = (clave: string[], tachar: string[] = []): React.FC<{ g: Grupo; t: number; a: AnuncioBase }> => ({ g, t, a }) => {
  const P = a.palabras;
  const idx = g.t.split(" ").map((_, j) => g.i0 + j);
  let iK = idx.findIndex((i) => clave.includes(limpia(P[i].w)));
  if (iK < 0) iK = idx.reduce((m, i, j) => (limpia(P[i].w).length > limpia(P[idx[m]].w).length ? j : m), 0);
  const palabra = (i: number, j: number) => {
    const p = P[i], on = j === iK, k = interpolate(t, [p.s - 0.03, p.s + 0.12], [0, 1], clamp);
    const kt = tachar.includes(limpia(p.w)) ? interpolate(t, [p.e, p.e + 0.25], [0, 1], clamp) : 0;
    return (
      <span key={i} style={{ position: "relative", display: "inline-block", margin: "0 8px", opacity: k, transform: `translateY(${(1 - k) * 12}px) scale(${on ? 0.85 + 0.15 * k : 1})`,
        fontFamily: fuente(on ? a.tema.fuenteTitulo : a.tema.fuenteTexto), fontWeight: on ? 900 : 600, fontSize: on ? 84 : 40, letterSpacing: on ? -3 : 0, lineHeight: 1,
        color: on ? a.tema.principal : "#fff", textShadow: on ? `0 0 24px ${a.tema.principal}66, 0 4px 14px rgba(0,0,0,.35)` : "0 2px 8px rgba(0,0,0,.75)", whiteSpace: "nowrap" }}>
        {p.w.replace(/[,]$/, "")}
        {kt > 0 && <svg style={{ position: "absolute", left: -6, top: "38%", width: "calc(100% + 12px)", height: 40, overflow: "visible" }} viewBox="0 0 100 20" preserveAspectRatio="none">
          <path d="M0 12 C 20 4, 40 16, 60 8 S 90 12, 100 6" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - kt} fill="none" stroke="#E5383B" strokeWidth={6} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>}
      </span>
    );
  };
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: MENTON + 55, textAlign: "center" }}>
      {iK > 0 && <div>{idx.slice(0, iK).map((i, j) => palabra(i, j))}</div>}
      <div>{palabra(idx[iK], iK)}</div>
      {iK < idx.length - 1 && <div>{idx.slice(iK + 1).map((i, j) => palabra(i, iK + 1 + j))}</div>}
    </div>
  );
};

/** Fila de avatares redondos con anillo brillante del color de la marca; aparecen uno por uno con rebote. */
const Avatares: React.FC<{ tema: Tema; fotos: { src: string; en: number; rotulo: string }[]; y?: number }> = ({ tema, fotos, y = 300 }) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: y, width: "100%", display: "flex", justifyContent: "center", gap: 420 }}>
      {fotos.map((p, i) => {
        const s = spring({ frame: f - p.en, fps, config: { damping: 10, stiffness: 150 } });
        return (
          <div key={i} style={{ textAlign: "center", opacity: f >= p.en ? 1 : 0, transform: `scale(${s})` }}>
            <div style={{ width: 220, height: 220, borderRadius: 999, padding: 7, background: `conic-gradient(from ${f * 3}deg, ${tema.principal}, ${aclarar(tema.principal, 0.6)}, ${tema.principal})`, boxShadow: `0 0 40px ${tema.principal}` }}>
              <Img src={staticFile(p.src)} style={{ width: "100%", height: "100%", borderRadius: 999, objectFit: "cover", border: "5px solid #0c0d10" }} />
            </div>
            <div style={{ marginTop: 10, fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 38, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,.7)" }}>{p.rotulo}</div>
          </div>
        );
      })}
      {fotos.map((p, i) => <Sonido key={i} src={POP} en={p.en} vol={0.6} />)}
    </div>
  );
};

/** Tarjetas de comentarios estilo red social que se apilan, con barra roja (mal) o verde (bien) a la izquierda. */
const Comentarios: React.FC<{ tema: Tema; items: { usuario: string; texto: string; bien?: boolean; en: number }[]; y?: number }> = ({ tema, items, y = 1150 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: y, left: 90, right: 90 }}>
      {items.map((c, i) => {
        const k = ap(f, c.en, 12);
        return (
          <div key={i} style={{ display: "flex", gap: 18, marginBottom: 16, padding: "18px 22px", borderRadius: 22, background: "rgba(16,18,24,.88)", border: "1px solid rgba(255,255,255,.12)", backdropFilter: "blur(8px)",
            opacity: k, transform: `translateY(${(1 - k) * 40}px)`, boxShadow: "0 18px 40px rgba(0,0,0,.4)" }}>
            <div style={{ width: 8, borderRadius: 8, background: c.bien ? "#2BB673" : "#E5383B" }} />
            <div style={{ width: 54, height: 54, borderRadius: 40, background: `linear-gradient(135deg, ${tema.principal}, ${oscurecer(tema.principal, 0.5)})`, flexShrink: 0 }} />
            <div><div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 700, fontSize: 28, color: "#9aa3b2" }}>{c.usuario}</div>
              <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 500, fontSize: 36, color: "#fff", lineHeight: 1.2 }}>{c.texto}</div></div>
          </div>
        );
      })}
      {items.map((c, i) => <Sonido key={i} src={POP} en={c.en} vol={0.5} />)}
    </div>
  );
};

/** Chips blancos de vidrio con el texto del color de la marca, y una insignia del número con contorno neón. */
const Chips: React.FC<{ tema: Tema; numero?: string; chips: { t: string; en: number }[]; y?: number }> = ({ tema, numero, chips, y = 1350 }) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: y, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 22 }}>
      {numero && <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 80, color: "transparent", WebkitTextStroke: `3px ${aclarar(tema.principal, 0.3)}`, filter: `drop-shadow(0 0 12px ${tema.principal})`, opacity: ap(f, 0, 10) }}>{numero}</div>}
      {chips.map((c, i) => {
        const s = spring({ frame: f - c.en, fps, config: { damping: 11, stiffness: 160 } });
        return <div key={i} style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 40, color: tema.principal, background: "rgba(255,255,255,.92)", padding: "14px 26px", borderRadius: 14,
          boxShadow: `0 12px 30px rgba(0,0,0,.35), 0 0 0 2px ${tema.principal}55`, textTransform: "uppercase", opacity: f >= c.en ? 1 : 0, transform: `scale(${s}) rotate(${(i % 2 ? 3 : -3) * s}deg)`, whiteSpace: "nowrap" }}>{c.t}</div>;
      })}
      {chips.map((c, i) => <Sonido key={i} src={POP} en={c.en} vol={0.6} />)}
    </div>
  );
};

/** Proceso en pasos: íconos en círculos del color de la marca unidos por línea punteada, con rótulo debajo. */
const Proceso: React.FC<{ tema: Tema; pasos: { i: Icono; t: string; en: number }[]; y?: number }> = ({ tema, pasos, y = 1150 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: y, left: 90, right: 90, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div style={{ position: "absolute", top: 60, left: 80, right: 80, borderTop: `5px dotted ${aclarar(tema.principal, 0.3)}`, clipPath: `inset(0 ${(1 - ap(f, pasos[0].en, (pasos[pasos.length - 1].en - pasos[0].en) || 20)) * 100}% 0 0)` }} />
      {pasos.map((p, i) => {
        const k = ap(f, p.en, 10);
        return <div key={i} style={{ position: "relative", width: 230, textAlign: "center", opacity: k, transform: `scale(${0.6 + 0.4 * k})` }}>
          <div style={{ width: 120, height: 120, margin: "0 auto", borderRadius: 99, background: tema.principal, display: "grid", placeItems: "center", boxShadow: `0 0 30px ${tema.principal}99` }}><SvgIcono i={p.i} color="#fff" tam={70} /></div>
          <div style={{ marginTop: 12, fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 34, color: "#fff", background: "rgba(10,10,14,.75)", borderRadius: 10, padding: "6px 10px", display: "inline-block" }}>{p.t}</div>
        </div>;
      })}
      {pasos.map((p, i) => <Sonido key={i} src={POP} en={p.en} vol={0.5} />)}
    </div>
  );
};

/** Titular grande detrás de la cabeza, blanco con degradé hacia abajo; entra en una línea siempre. */
const TitularDetras: React.FC<{ tema: Tema; t: string; chico?: string }> = ({ tema, t, chico }) => {
  const f = useCurrentFrame();
  const k = ap(f, 2, 16);
  const tam = tamanoQueEntra(t.toUpperCase(), 980, fuente(tema.fuenteTitulo), 900, 170, 1, -4);
  return (
    <div style={{ position: "absolute", top: 262, width: "100%", textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
      {chico && <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 600, fontSize: 44, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,.5)" }}>{chico}</div>}
      <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: tam, letterSpacing: -4, lineHeight: 1, whiteSpace: "nowrap", textTransform: "uppercase",
        backgroundImage: `linear-gradient(180deg, #fff 30%, ${aclarar(tema.principal, 0.55)} 100%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: "drop-shadow(0 8px 24px rgba(0,0,0,.35))" }}>{t}</div>
    </div>
  );
};

/** Anillo de foco alrededor de la cara: SIGUE la cara (no toca el color de la imagen: solo un círculo con halo que respira). */
const AnilloFoco: React.FC<{ tema: Tema; cx?: number; cy: number; r?: number }> = ({ tema, cx: cx0 = 540, cy: cy0, r: r0 = 280 }) => {
  const f = useCurrentFrame();
  // sigue la cara (seguimiento de la base): centro y tamaño del anillo según la cara del cuadro actual
  const cara = usarCara();
  const cx = cara ? cara.x : cx0, cy = cara ? cara.y + cara.h * 0.05 : cy0, r = cara ? Math.max(cara.w, cara.h) * 0.62 : r0;
  const k = ap(f, 0, 14);
  const rr = r * (1.3 - 0.3 * k) + Math.sin(f / 10) * 4;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: 999, border: `4px solid ${aclarar(tema.principal, 0.4)}`, opacity: k,
        boxShadow: `0 0 40px ${tema.principal}, inset 0 0 40px ${tema.principal}88` }} />
      <div style={{ position: "absolute", left: cx - rr - 26, top: cy - rr - 26, width: (rr + 26) * 2, height: (rr + 26) * 2, borderRadius: 999, border: `2px dashed ${tema.principal}88`, opacity: k * 0.8, transform: `rotate(${f * 0.6}deg)` }} />
    </AbsoluteFill>
  );
};

/** Placa de chat en 3D: pantalla oscura inclinada en perspectiva, gira lento; globos que crecen mientras se escriben. */
const Chat3D: React.FC<{ tema: Tema; dur: number; contacto: string; mensajes: { t: string; en: number; mio?: boolean }[] }> = ({ tema, dur, contacto, mensajes }) => {
  const f = useCurrentFrame();
  const ry = interpolate(f, [0, dur], [-18, -6], clamp), rx = interpolate(f, [0, dur], [10, 4], clamp);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 60% at 50% 40%, ${oscurecer(tema.principal, 0.7)} 0%, #050608 75%)`, perspective: 1600 }}>
      <div style={{ position: "absolute", left: 120, top: 230, width: 840, height: 1380, borderRadius: 50, background: "#0e1116", border: "2px solid rgba(255,255,255,.08)", boxShadow: "0 60px 120px rgba(0,0,0,.7)",
        transform: `rotateY(${ry}deg) rotateX(${rx}deg)`, padding: "70px 50px" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 170, height: 170, margin: "0 auto", borderRadius: 99, padding: 5, background: tema.principal }}><Img src={staticFile("anuncios/k/pareja_gris.jpg")} style={{ width: "100%", height: "100%", borderRadius: 99, objectFit: "cover" }} /></div>
          <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 600, fontSize: 44, color: "#fff", marginTop: 18 }}>{contacto}</div>
          <div style={{ fontFamily: fuente(tema.fuenteTexto), fontSize: 30, color: "#7d8595" }}>Ver perfil</div>
        </div>
        <div style={{ marginTop: 60, display: "flex", flexDirection: "column", gap: 22 }}>
          {mensajes.map((m, i) => {
            const n = Math.round(m.t.length * interpolate(f, [m.en, m.en + Math.max(10, m.t.length * 0.9)], [0, 1], clamp));
            if (f < m.en) return null;
            return <div key={i} style={{ alignSelf: m.mio ? "flex-end" : "flex-start", maxWidth: "82%", fontFamily: fuente(tema.fuenteTexto), fontWeight: 500, fontSize: 50, lineHeight: 1.25,
              color: m.mio ? "#fff" : "#e8eaf0", background: m.mio ? tema.principal : "#252a33", padding: "18px 26px", borderRadius: 30, boxShadow: m.mio ? `0 0 30px ${tema.principal}66` : "none" }}>{m.t.slice(0, n)}</div>;
          })}
        </div>
      </div>
      {mensajes.map((m, i) => [0, 6, 12, 18].map((d) => <Sonido key={`${i}${d}`} src={`anuncios/l/sfx/tecla${[1, 3, 5][(i + d) % 3]}.wav`} en={m.en + d} vol={0.6} />))}
      <Sonido src={WHOOSH} en={0} />
    </AbsoluteFill>
  );
};

/** Pantalla partida: la persona arriba en una tarjeta redondeada (cámara real), grilla de capturas difuminadas abajo, pastilla en la costura. */
const Partida: React.FC<{ tema: Tema; desdeFrame: number; palabras: { w: string; f: number }[]; fotos: string[] }> = ({ tema, desdeFrame, palabras, fotos }) => {
  const f = useCurrentFrame();
  const w = [...palabras].reverse().find((p) => f >= p.f);
  return (
    <AbsoluteFill style={{ background: "#f2f2f4" }}>
      <div style={{ position: "absolute", left: 40, top: 40, width: 1000, height: 860, borderRadius: 40, overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,.25)" }}>
        <div style={{ position: "absolute", left: -40, top: -330, width: 1080, height: 1920 }}><Video src={staticFile(`${CARPETA}/base.mp4`)} trimBefore={desdeFrame} muted objectFit="cover" style={{ width: "100%", height: "100%" }} /></div>
      </div>
      <div style={{ position: "absolute", left: 40, top: 960, width: 1000, height: 920, borderRadius: 40, overflow: "hidden", background: "#16181d", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, padding: 10 }}>
        {fotos.map((s, i) => <Img key={i} src={staticFile(s)} style={{ width: "100%", height: 290, objectFit: "cover", borderRadius: 14, filter: "blur(6px)", opacity: ap(f, i * 2, 10) }} />)}
      </div>
      <div style={{ position: "absolute", top: 905, width: "100%", display: "flex", justifyContent: "center" }}>
        {w && <div key={w.f} style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 42, color: "#111", background: "#fff", padding: "8px 24px", borderRadius: 12, boxShadow: "0 8px 20px rgba(0,0,0,.25)", transform: `scale(${1.1 - 0.1 * ap(f, w.f, 5)})` }}>{w.w.replace(/[.,]/g, "")}</div>}
      </div>
      <Sonido src={WHOOSH} en={0} />
    </AbsoluteFill>
  );
};

const palabrasEntre = (P: Palabra[], i0: number, i1: number, d: number) => P.slice(i0, i1).map((p) => ({ w: p.w, f: Math.round((p.s - d) * 30) }));
const FOTOS = [1, 2, 3, 4, 5].map((i) => `${C}ad${i}.jpg`).concat(["anuncios/k/obra_gris.jpg", "anuncios/k/mujer_gris.jpg", "anuncios/k/presupuestos_gris.jpg", "anuncios/k/arquitecto_gris.jpg"]);

export const muestraO = (tema: Tema): AnuncioBase => ({
  carpeta: CARPETA, palabras: P_MUESTRA, tema, caraY: CARA_Y, cierreSeg: 1.8, maxPalabras: 3, vueltaPersona: true, aperturaSilueta: true, sfx: { swoosh: false }, cara: CARA, bajar: 40, // zona segura de anuncios
  Sub: subO(["anuncios", "aberturas", "familias", "arquitectos", "medida", "problema", "obra", "comparar", "entrega", "segmentacion", "creativa", "ciegas"], ["ciegas"]),
  capas: [
    { donde: "detras", desde: W("5"), hasta: W("Le traen"), tapa: false, C: ({ dur }) => <Numero3D t="5" color={tema.principal} dur={dur} sonido={GOLPE} /> },
    { donde: "encima", desde: W("Le traen"), hasta: W("Cada uno"), C: ({ rel }) => <Avatares tema={tema} fotos={[{ src: "anuncios/k/pareja_gris.jpg", en: rel(W("familias")), rotulo: "Público 1" }, { src: "anuncios/k/arquitecto_gris.jpg", en: rel(W("arquitectos,")), rotulo: "Público 2" }]} /> },
    { donde: "encima", desde: W("y ninguno"), hasta: W("Cada uno"), tapa: true, C: ({ rel }) => <Comentarios tema={tema} items={[{ usuario: "competencia_1", texto: "Aberturas a medida", en: 0 }, { usuario: "competencia_2", texto: "Fabricamos a medida", en: rel(W("medida.")) }]} y={1005} /> },
    { donde: "pantalla", desde: W("Cada uno"), hasta: W("Uno, a"), C: ({ dur, rel }) => <Chat3D tema={tema} dur={dur} contacto="Tu cliente · Obra" mensajes={[{ t: "¿Llegan las aberturas antes del techo?", en: 8 }, { t: "Sí, te paso el plazo exacto hoy", en: rel(W("distinto")), mio: true }]} /> },
    { donde: "detras", desde: W("Uno, a"), hasta: W("Otro, a la"), tapa: false, C: ({ dur }) => <Numero3D t="1º" color={tema.principal} dur={dur} sonido={GOLPE} /> },
    { donde: "encima", desde: W("Uno, a"), hasta: W("Otro, a la"), C: ({ rel }) => <Chips tema={tema} chips={[{ t: "Familias", en: 10 }, { t: "Plazos", en: rel(W("frena")) }]} y={295} /> },
    { donde: "pantalla", desde: W("Otro, a la"), hasta: W("Otro, al"), C: () => { const d = P_MUESTRA[W("Otro, a la")].s - 0.08; return <Partida tema={tema} desdeFrame={Math.round(d * 30)} fotos={FOTOS} palabras={palabrasEntre(P_MUESTRA, W("Otro, a la"), W("Otro, al"), d)} />; } },
    { donde: "detras", desde: W("Otro, al"), hasta: W("A eso"), tapa: false, C: ({ dur }) => <Numero3D t="3º" color={tema.principal} dur={dur} sonido={GOLPE} /> },
    { donde: "encima", desde: W("arquitecto"), hasta: W("A eso"), C: () => <AnilloFoco tema={tema} cy={CARA_Y + 20} /> },
    { donde: "detras", desde: W("A eso"), hasta: W("No probamos"), C: () => <TitularDetras tema={tema} chico="A eso le decimos" t="Segmentación" /> },
    { donde: "encima", desde: W("A eso"), hasta: W("No probamos"), tapa: true, C: ({ rel }) => <Proceso tema={tema} pasos={[{ i: "personas", t: "Público", en: 4 }, { i: "rayo", t: "Problema", en: 14 }, { i: "play", t: "Anuncio", en: rel(W("creativa.")) }]} y={1060} /> },
  ],
});
export const durO = duracionBase(muestraO({} as Tema));
export const MuestraO: React.FC<{ tema: Tema }> = ({ tema }) => <ReelBase a={muestraO(tema)} />;
