// Estilo L «Titular detrás» v2 (base: Pruebas IA/Estilo 10; mejoras pedidas por Alen el 08/12):
// 1. TITULAR que se escribe letra por letra (cada letra salta al entrar), con textura de marcador (bordes irregulares
//    que «hierven»), DETRÁS de la cabeza. Primero la línea chica, después la palabra grande. Sale borrado por bloques
//    blancos sobre guías finas de diseño. Tecleo por letra.
// 2. APERTURA: la persona como silueta blanca que se revela (aperturaSilueta en la base).
// 3. Palabra en NEÓN detrás de la cabeza: degradé de dos tonos de la marca, se enciende de izquierda a derecha; caen
//    tarjetas de interfaz encima.
// 4. Placas reales: lienzo blanco con guías y cruces + cursor que hace clic sobre los anuncios; celular girando en 3D
//    sobre cuadrícula con barrido de luz y globos de chat con «escribiendo…».
// 5. PANTALLA PARTIDA: arriba el anuncio, abajo la persona, la palabra que se dice en una pastilla blanca en la costura.
// 6. ABANICO de miniaturas con borde blanco grueso, una por una con rebote, detrás de la cabeza.
// 7. Transiciones: entrada a placas con acercamiento y desenfoque de movimiento; vuelta a la persona (la favorita).
import React from "react";
import { AbsoluteFill, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { ReelBase, ap, clamp, duracionBase, type AnuncioBase, type Grupo, type Palabra, usarEfecto } from "./base";
import { C, CARA, CARA_Y, CARPETA, Celular, Cuadricula, MENTON, P_MUESTRA, W, aclarar, oscurecer, tamanoQueEntra } from "./comun";
import { fuente, type Tema } from "../g/tema";

const L = "anuncios/l/";
const Sonido: React.FC<{ src: string; en?: number; vol?: number }> = ({ src, en = 0, vol = 1 }) => {
  // el efecto baja si cae mientras se habla (la base sabe cuándo): la voz queda siempre ≥ 14 dB arriba
  const ef = usarEfecto(), { fps } = useVideoConfig();
  return <Sequence from={Math.max(0, en)} durationInFrames={45} layout="none"><Audio src={staticFile(`${L}sfx/${src}.wav`)} volume={vol * ef(Math.max(0, en) / fps)} /></Sequence>;
};

/** Filtro SVG de trazo de marcador: bordes irregulares que cambian cada 3 frames (como letra pintada a mano). */
const Aspero: React.FC<{ id: string; fuerza: number }> = ({ id, fuerza }) => {
  const f = useCurrentFrame();
  return (
    <svg width="0" height="0" style={{ position: "absolute" }}>
      <filter id={id}><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={Math.floor(f / 3) % 7} /><feDisplacementMap in="SourceGraphic" scale={fuerza} /></filter>
    </svg>
  );
};

/** Una palabra, mayúsculas, translúcida, en el pecho. */
const SubL: React.FC<{ g: Grupo; t: number; a: AnuncioBase }> = ({ g, t, a }) => {
  const k = Math.min(1, (t - g.s) / 0.1);
  return <div style={{ position: "absolute", left: 0, right: 0, top: MENTON + 150, textAlign: "center", fontFamily: fuente(a.tema.fuenteTitulo), fontWeight: 800, fontSize: 52, letterSpacing: 3,
    textTransform: "uppercase", color: "#fff", opacity: 0.8 * k, transform: `scale(${1.08 - 0.08 * k})`, textShadow: "0 2px 12px rgba(0,0,0,.45)" }}>{g.t.replace(/[.,]/g, "")}</div>;
};

/** Texto que se escribe letra por letra; cada letra salta (escala 1,5 → 1) al aparecer. Devuelve también los frames de cada letra. */
const Tipeado: React.FC<{ texto: string; en: number; paso: number; estilo: React.CSSProperties; salta?: boolean }> = ({ texto, en, paso, estilo, salta = true }) => {
  const f = useCurrentFrame();
  return (
    <span style={{ whiteSpace: "nowrap", ...estilo }}>
      {texto.split("").map((ch, i) => {
        const fi = en + i * paso;
        const k = interpolate(f, [fi, fi + 5], [0, 1], clamp);
        return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: f >= fi ? 1 : 0, transform: salta ? `scale(${1.5 - 0.5 * k}) translateY(${(1 - k) * -14 + (random(`j${i}`) - 0.5) * 4}px) rotate(${(random(`r${i}`) - 0.5) * 4}deg)` : undefined }}>{ch}</span>;
      })}
    </span>
  );
};

/** Bloque blanco que borra un renglón al salir: crece de izquierda a derecha, se oculta el texto y se retira. */
const usarBorrado = (dur: number) => {
  const f = useCurrentFrame();
  const crece = interpolate(f, [dur - 14, dur - 8], [0, 1], { ...clamp, easing: (x) => x * (2 - x) });
  const retira = interpolate(f, [dur - 7, dur - 1], [0, 1], clamp);
  return { textoVisible: f < dur - 8, bloque: { left: `${retira * 100}%`, width: `${(crece - retira) * 100}%` } };
};
const Renglon: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const b = usarBorrado(dur);
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <div style={{ visibility: b.textoVisible ? "visible" : "hidden" }}>{children}</div>
      <div style={{ position: "absolute", top: "8%", bottom: "8%", background: "#fff", ...b.bloque }} />
    </div>
  );
};

/** Guías de diseño: líneas finas que se trazan al principio y se desvanecen. */
const Guias: React.FC = () => {
  const f = useCurrentFrame();
  const k = ap(f, 0, 14);
  return (
    <AbsoluteFill style={{ opacity: interpolate(f, [0, 6, 40, 55], [0, 0.55, 0.55, 0], clamp) }}>
      {[110, 970].map((x) => <div key={x} style={{ position: "absolute", left: x, top: 0, width: 2, height: 1920 * k, background: "#fff" }} />)}
      {[150, 560].map((y) => <div key={y} style={{ position: "absolute", top: y, left: 0, height: 2, width: 1080 * k, background: "#fff" }} />)}
    </AbsoluteFill>
  );
};

/** Titular (capa «detras», salida propia): línea chica tipeada, después la grande letra por letra, borrado por bloques. */
const Titular: React.FC<{ tema: Tema; id: string; chico: string; grande: string[]; enGrande: number; dur: number }> = ({ tema, id, chico, grande, enGrande, dur }) => {
  const f = useCurrentFrame();
  const entra = interpolate(f, [0, 4], [0, 1], clamp);
  const pasoG = 2;
  const letras: number[] = [];
  let n = 0;
  grande.forEach((l) => l.split("").forEach((ch) => { if (ch !== " ") letras.push(enGrande + n * pasoG); n++; }));
  return (
    <AbsoluteFill style={{ opacity: entra }}>
      <Aspero id={`asp-${id}`} fuerza={6} />
      <Guias />
      <div style={{ position: "absolute", top: grande.length > 1 ? 228 : 218, width: "100%", textAlign: "center" }}>
        <Renglon dur={dur}><Tipeado texto={chico.toUpperCase()} en={2} paso={1} salta={false} estilo={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 46, letterSpacing: 3, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,.35)" }} /></Renglon>
        {grande.map((l, i) => {
          const antes = grande.slice(0, i).join("").length;
          const tam = tamanoQueEntra(l.toUpperCase(), 860, fuente(tema.fuenteTitulo), 900, grande.length > 1 ? 150 : 190, 0.82, -4);
          return (
            <div key={i}>
              <Renglon dur={dur}>
                <Tipeado texto={l.toUpperCase()} en={enGrande + antes * pasoG} paso={pasoG} estilo={{ display: "inline-block", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: tam, lineHeight: 0.86,
                  letterSpacing: -4, color: tema.principal, transform: "scaleX(.82)", filter: `url(#asp-${id}) drop-shadow(0 10px 24px rgba(0,0,0,.35))` }} />
              </Renglon>
            </div>
          );
        })}
      </div>
      {letras.filter((_, i) => i % 2 === 0).map((fr, i) => <Sonido key={i} src={`tecla${[1, 3, 5][i % 3]}`} en={fr} vol={0.8} />)}
    </AbsoluteFill>
  );
};

/** Tarjeta de interfaz chica (perfil): círculo del color de la marca, dos líneas y tres cifras. */
const TarjetaPerfil: React.FC<{ tema: Tema; y: number; en: number }> = ({ tema, y, en }) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  const s = spring({ frame: f - en, fps, config: { damping: 11, stiffness: 120 } });
  return (
    <div style={{ position: "absolute", left: 300, top: y, width: 480, height: 104, borderRadius: 18, background: "#fff", display: "flex", alignItems: "center", gap: 18, padding: "0 20px",
      boxShadow: "0 18px 40px rgba(0,0,0,.35)", transform: `translateY(${(1 - s) * -160}px)`, opacity: f >= en ? 1 : 0 }}>
      <div style={{ width: 64, height: 64, borderRadius: 40, background: `linear-gradient(135deg, ${tema.principal}, ${oscurecer(tema.principal, 0.4)})` }} />
      <div style={{ flex: 1 }}><div style={{ height: 12, width: "70%", background: "#222", borderRadius: 6 }} /><div style={{ height: 10, width: "45%", background: "#bbb", borderRadius: 6, marginTop: 10 }} /></div>
      {[0, 1, 2].map((i) => <div key={i} style={{ width: 36, textAlign: "center" }}><div style={{ height: 12, background: "#222", borderRadius: 4 }} /><div style={{ height: 8, background: "#ccc", borderRadius: 4, marginTop: 6 }} /></div>)}
    </div>
  );
};

/** Palabra en neón detrás de la cabeza: degradé de dos tonos de la marca, se enciende de izquierda a derecha, con titileo. */
const Neon: React.FC<{ tema: Tema; chico: string; palabra: string; enPalabra: number; dur: number }> = ({ tema, chico, palabra, enPalabra, dur }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [enPalabra, enPalabra + 14], [0, 1], { ...clamp, easing: (x) => 1 - (1 - x) ** 3 });
  const tit = f - enPalabra < 10 ? [1, 0.4, 1, 0.6, 1, 0.3, 1, 0.9, 1, 1][Math.max(0, f - enPalabra)] : 1;
  const sale = interpolate(f, [dur - 10, dur], [1, 0], clamp);
  const c2 = aclarar(tema.principal, 0.55);
  return (
    <AbsoluteFill style={{ opacity: sale }}>
      <TarjetaPerfil tema={tema} y={20} en={enPalabra + 10} />
      <TarjetaPerfil tema={tema} y={132} en={enPalabra + 16} />
      <div style={{ position: "absolute", top: 250, width: "100%", textAlign: "center" }}>
        <Tipeado texto={chico.toUpperCase()} en={2} paso={1} salta={false} estilo={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 44, letterSpacing: 3, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,.4)" }} />
      </div>
      <div style={{ position: "absolute", top: 285, width: "100%", textAlign: "center", clipPath: `inset(0 ${(1 - k) * 100}% 0 0)`, opacity: tit }}>
        <span style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontStyle: "italic", fontSize: tamanoQueEntra(palabra, 980, fuente(tema.fuenteTitulo), 900, 160, 1, -4), letterSpacing: -4, whiteSpace: "nowrap", backgroundImage: `linear-gradient(90deg, ${c2}, ${tema.principal} 60%, ${oscurecer(tema.principal, 0.1)})`,
          WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: `drop-shadow(0 0 12px ${tema.principal}) drop-shadow(0 0 40px ${tema.principal})` }}>{palabra}</span>
      </div>
      <Sonido src="neon" en={enPalabra} />
    </AbsoluteFill>
  );
};

/** Cursor de flecha (SVG) con onda al hacer clic. */
const Cursor: React.FC<{ x: number; y: number; clic: number; tema: Tema }> = ({ x, y, clic, tema }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [clic, clic + 12], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y }}>
      {f >= clic && o < 1 && <div style={{ position: "absolute", left: -40 * o, top: -40 * o, width: 80 * o, height: 80 * o, borderRadius: 99, border: `4px solid ${tema.principal}`, opacity: 1 - o }} />}
      <svg width="54" height="64" viewBox="0 0 27 32" style={{ filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))", transform: `scale(${f >= clic && f < clic + 5 ? 0.85 : 1})` }}><path d="M1 1 L1 25 L7.5 19 L12 30 L16 28.5 L11.5 18 L20 18 Z" fill="#111" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /></svg>
    </div>
  );
};

/** Lienzo blanco con guías y cruces; las tarjetas entran y el cursor hace clic en cada una cuando se nombra. */
const Lienzo: React.FC<{ tema: Tema; tarjetas: { src: string; rotulo: string; en: number }[]; dur: number }> = ({ tema, tarjetas, dur }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur], [1, 1.06], clamp);
  const pos = [{ x: 90, y: 430 }, { x: 560, y: 430 }]; // rótulos dentro de la zona segura de anuncios
  // el cursor viaja de abajo a la derecha hacia cada tarjeta un poco antes de nombrarla
  const destinos = tarjetas.map((c, i) => ({ en: c.en, x: pos[i].x + 300, y: pos[i].y + 420 }));
  let cx = 900, cy = 1650;
  destinos.forEach((d) => { const k = interpolate(f, [d.en - 14, d.en], [0, 1], { ...clamp, easing: (x) => x * x * (3 - 2 * x) }); cx = cx + (d.x - cx) * k; cy = cy + (d.y - cy) * k; });
  const act = tarjetas.reduce((a, c, i) => (f >= c.en ? i : a), -1);
  return (
    <Cuadricula color="#fbfbfa" linea="rgba(0,0,0,.06)" paso={180}>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        {[110, 970].map((x) => <div key={x} style={{ position: "absolute", left: x, top: 0, width: 2, height: 1920, background: "rgba(0,0,0,.18)" }} />)}
        {[400, 1500].map((y) => <div key={y} style={{ position: "absolute", top: y, left: 0, height: 2, width: 1080, background: "rgba(0,0,0,.18)" }} />)}
        {[[110, 400], [970, 400], [110, 1500], [970, 1500]].map(([x, y], i) => <div key={i} style={{ position: "absolute", left: x - 8, top: y - 8, width: 18, height: 18, background: "#fff", border: "2px solid #111" }} />)}
        {tarjetas.map((c, i) => {
          const k = ap(f, Math.min(c.en - 16, 4 + i * 8), 16);
          const sel = act === i;
          return (
            <div key={i} style={{ position: "absolute", left: pos[i].x, top: pos[i].y, width: 430, opacity: k, transform: `translateY(${(1 - k) * 80}px) scale(${(0.9 + 0.1 * k) * (sel ? 1.04 : 1)})` }}>
              <div style={{ background: "#fff", borderRadius: 24, padding: 12, border: sel ? `4px solid ${tema.principal}` : "1px solid #e3e3e3", boxShadow: sel ? `0 24px 60px ${tema.principal}55` : "0 24px 50px rgba(0,0,0,.14)" }}>
                <Img src={staticFile(c.src)} style={{ width: "100%", height: 680, objectFit: "cover", borderRadius: 14 }} />
                <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 42, color: "#16161a", padding: "12px 6px 2px" }}>{c.rotulo}</div>
              </div>
            </div>
          );
        })}
        <Cursor x={cx} y={cy} clic={tarjetas[Math.max(0, act)]?.en ?? 9999} tema={tema} />
      </AbsoluteFill>
      {tarjetas.map((c, i) => <Sonido key={i} src="clic" en={c.en} />)}
      <Sonido src="whoosh" en={0} />
    </Cuadricula>
  );
};

/** Pantalla partida: arriba el anuncio que se nombra, abajo la persona (cámara real), pastilla blanca en la costura. */
const Partida: React.FC<{ tema: Tema; carpeta: string; desdeFrame: number; arriba: { src: string; en: number }[]; palabras: { w: string; f: number }[] }> = ({ tema, carpeta, desdeFrame, arriba, palabras }) => {
  const f = useCurrentFrame();
  const act = arriba.reduce((a, c, i) => (f >= c.en ? i : a), 0);
  const w = [...palabras].reverse().find((p) => f >= p.f);
  return (
    <AbsoluteFill style={{ background: "#0d0d0f" }}>
      <div style={{ position: "absolute", left: 0, top: 130, width: 1080, height: 810, overflow: "hidden" }}>
        {arriba.map((c, i) => (
          <AbsoluteFill key={i} style={{ opacity: i === act ? ap(f, c.en, 10) : i === act - 1 ? 1 : 0 }}>
            <Video src={staticFile(c.src)} muted objectFit="cover" style={{ width: "100%", height: "100%" }} />
          </AbsoluteFill>
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, top: 980, width: 1080, height: 940, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: -300, width: 1080, height: 1920 }}>
          <Video src={staticFile(`${carpeta}/base.mp4`)} trimBefore={desdeFrame} muted objectFit="cover" style={{ width: "100%", height: "100%" }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 930, width: "100%", display: "flex", justifyContent: "center" }}>
        {w && <div key={w.f} style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 700, fontSize: 44, color: "#111", background: "#fff", padding: "8px 26px", borderRadius: 16, border: `3px solid ${tema.principal}`,
          transform: `scale(${1.1 - 0.1 * ap(f, w.f, 5)})` }}>{w.w.replace(/[.,]/g, "")}</div>}
      </div>
      <Sonido src="whoosh" en={0} />
    </AbsoluteFill>
  );
};

/** Abanico de miniaturas arriba de la cabeza (capa «detras»): borde blanco grueso, una por una con rebote. */
const Abanico: React.FC<{ tema: Tema; tarjetas: { src: string; en: number }[]; act: number }> = ({ tema, tarjetas, act }) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: 120, width: "100%", height: 420, display: "flex", justifyContent: "center" }}>
      {tarjetas.map((c, i) => {
        const s = spring({ frame: f - c.en, fps, config: { damping: 10, stiffness: 140 } });
        const sel = i === act;
        return <div key={i} style={{ position: "absolute", top: 40, width: 250, height: 340, borderRadius: 20, overflow: "hidden", border: "10px solid #fff", zIndex: sel ? 5 : i,
          boxShadow: sel ? `0 0 0 4px ${tema.principal}, 0 24px 50px rgba(0,0,0,.5)` : "0 24px 50px rgba(0,0,0,.45)", opacity: f >= c.en ? 1 : 0,
          transform: `translateX(${(i - 1) * 230}px) translateY(${(1 - s) * 200 + (i === 1 ? -20 : 10)}px) rotate(${(i - 1) * 12 * s}deg) scale(${(0.6 + 0.4 * s) * (sel ? 1.08 : 1)})` }}>
          <Img src={staticFile(c.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>;
      })}
    </div>
  );
};

/** Celular girando en 3D sobre cuadrícula con barrido de luz; globos de chat con «escribiendo…» antes de cada uno. */
const CelularChat: React.FC<{ tema: Tema; globos: { t: string; en: number }[]; dur: number }> = ({ tema, globos, dur }) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  const giro = interpolate(f, [0, dur], [28, -8], clamp);
  return (
    <Cuadricula color={oscurecer(tema.principal, 0.75)} linea={`${aclarar(tema.principal, 0.4)}33`} paso={90}>
      <AbsoluteFill style={{ background: `linear-gradient(115deg, transparent 30%, ${tema.principal}55 45%, transparent 60%)`, transform: `translateX(${interpolate(f, [0, dur], [-900, 900])}px)` }} />
      <div style={{ position: "absolute", top: 300, left: 70 }}><Celular src={C + "ad3.mp4"} ancho={500} giro={giro} inclina={6} /></div>
      {globos.map((g, i) => {
        const escribiendo = f >= g.en - 12 && f < g.en;
        const s = spring({ frame: f - g.en, fps, config: { damping: 12, stiffness: 160 } });
        return (
          <div key={i} style={{ position: "absolute", right: 60, top: 760 + i * 150 }}>
            {escribiendo && <div style={{ display: "flex", gap: 10, padding: "22px 26px", borderRadius: 40, background: "#e9e9eb" }}>
              {[0, 1, 2].map((d) => <div key={d} style={{ width: 16, height: 16, borderRadius: 9, background: "#8e8e93", transform: `translateY(${Math.sin((f + d * 4) / 3) * 5}px)` }} />)}
            </div>}
            {f >= g.en && <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 600, fontSize: 50, color: "#fff", background: tema.principal, padding: "18px 34px", borderRadius: 44,
              transform: `scale(${s})`, transformOrigin: "right bottom", boxShadow: `0 12px 30px ${tema.principal}77` }}>{g.t}</div>}
          </div>
        );
      })}
      {globos.map((g, i) => <Sonido key={i} src="clic" en={g.en} vol={0.7} />)}
      <Sonido src="whoosh" en={0} />
    </Cuadricula>
  );
};

const palabrasEntre = (P: Palabra[], i0: number, i1: number, d: number, fps = 30) => P.slice(i0, i1).map((p) => ({ w: p.w, f: Math.round((p.s - d) * fps) }));

export const muestraL = (tema: Tema): AnuncioBase => ({
  carpeta: CARPETA, palabras: P_MUESTRA, tema, caraY: CARA_Y, cierreSeg: 2, maxPalabras: 1, Sub: SubL,
  vueltaPersona: true, aperturaSilueta: true, entradaPlaca: "zoom", sfx: { swoosh: false }, cara: CARA, bajar: 80, // zona segura de anuncios
  capas: [
    { donde: "detras", desde: 0, hasta: W("Le traen"), propia: true, C: ({ dur, rel }) => <Titular tema={tema} id="t1" dur={dur} chico="Estos son los" grande={["5 anuncios"]} enGrande={rel(W("5"))} /> },
    { donde: "pantalla", desde: W("Le traen"), hasta: W("Cada uno"), C: ({ dur, rel }) => <Lienzo tema={tema} dur={dur} tarjetas={[{ src: C + "ad1.jpg", rotulo: "Familias", en: rel(W("familias")) }, { src: C + "ad4.jpg", rotulo: "Arquitectos", en: rel(W("arquitectos,")) }]} /> },
    { donde: "detras", desde: W("Cada uno"), hasta: W("Uno, a"), propia: true, C: ({ dur, rel }) => <Titular tema={tema} id="t2" dur={dur} chico="Cada uno le habla a un" grande={["problema", "distinto"]} enGrande={rel(W("problema"))} /> },
    { donde: "pantalla", desde: W("Uno, a"), hasta: W("Otro, al"), C: ({ rel }) => {
      const d = P_MUESTRA[W("Uno, a")].s - 0.08;
      return <Partida tema={tema} carpeta={CARPETA} desdeFrame={Math.round(d * 30)} arriba={[{ src: C + "ad1.mp4", en: 0 }, { src: C + "ad2.mp4", en: rel(W("Otro, a la")) }]}
        palabras={palabrasEntre(P_MUESTRA, W("Uno, a"), W("Otro, al"), d)} />;
    } },
    { donde: "detras", desde: W("Otro, al"), hasta: W("A eso"), tapa: false, C: ({ rel }) => <Abanico tema={tema} act={2} tarjetas={[{ src: C + "ad1.jpg", en: 0 }, { src: C + "ad2.jpg", en: 5 }, { src: C + "ad4.jpg", en: rel(W("arquitecto")) }]} /> },
    { donde: "pantalla", desde: W("A eso"), hasta: W("No probamos"), C: ({ dur, rel }) => <CelularChat tema={tema} dur={dur} globos={[{ t: "Segmentación", en: rel(W("segmentación")) }, { t: "creativa", en: rel(W("creativa.")) }]} /> },
    { donde: "detras", desde: W("No probamos"), hasta: -1, propia: true, C: ({ dur }) => <Neon tema={tema} dur={dur} chico="No probamos" palabra="a ciegas" enPalabra={8} /> },
  ],
});
export const durL = duracionBase(muestraL({} as Tema));
export const MuestraL: React.FC<{ tema: Tema }> = ({ tema }) => <ReelBase a={muestraL(tema)} />;
