// Estilo N «Historia» v2 (base: Pruebas IA/Estilo 12; mejoras pedidas por Alen el 08/12). SIN persona: relato con voz.
// 1. Escenas ARMADAS EN CAPAS (dioramas): recortes sin fondo sobre la cuadrícula negra, con profundidad (cada capa se
//    mueve a su ritmo: fondo lento, frente rápido).
// 2. Transición «zoom a través» entre escenas (entradaPlaca: "atraves" en la base).
// 3. COLOR SELECTIVO: todo en blanco y negro salvo UN elemento por escena en el color de la marca.
// 4. Ambiente: partículas que caen, rayos de luz desde arriba, destellos.
// 5. Retrato con nombre (dos renglones al costado, leve separación de color en los bordes).
// 6. Manos que interactúan (mano con celular mostrando los anuncios).
// 7. Ritmo: una escena cada 2,5-3,5 s, siempre en movimiento.
// 8. Cifra grande con partículas detrás. 9. Cierre digital con objeto 3D y logo. 10. Sonido. 11. Pastilla del subtítulo.
import React from "react";
import { AbsoluteFill, Img, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { ReelBase, ap, clamp, duracionBase, type AnuncioBase, type Grupo, usarEfecto } from "./base";
import { C, CARPETA, Cuadricula, Grano, Medio, P_MUESTRA, W, aclarar, oscurecer, tamanoQueEntra } from "./comun";
import { SvgIcono, type Icono } from "./iconos";
import { fuente, type Tema } from "../g/tema";

const N = "anuncios/n/";
const Sonido: React.FC<{ src: string; en?: number; vol?: number }> = ({ src, en = 0, vol = 1 }) => {
  // el efecto baja si cae mientras se habla (la base sabe cuándo): la voz queda siempre ≥ 14 dB arriba
  const ef = usarEfecto(), { fps } = useVideoConfig();
  return <Sequence from={Math.max(0, en)} durationInFrames={75} layout="none"><Audio src={staticFile(`${N}sfx/${src}.wav`)} volume={vol * ef(Math.max(0, en) / fps)} /></Sequence>;
};

/** Pastilla blanca chica con 1-2 palabras en mayúsculas, centrada (como el original). */
export const SubN: React.FC<{ g: Grupo; t: number; a: AnuncioBase }> = ({ g, t, a }) => {
  const k = Math.min(1, (t - g.s) / 0.08);
  return <div style={{ position: "absolute", top: 1180, width: "100%", display: "flex", justifyContent: "center", opacity: 0.6 + 0.4 * k, transform: `scale(${0.95 + 0.05 * k})` }}>
    <div style={{ fontFamily: fuente(a.tema.fuenteTitulo), fontWeight: 800, fontSize: 38, letterSpacing: 0.5, textTransform: "uppercase", background: "#fff", color: "#0b0b0d", padding: "7px 16px", borderRadius: 9, boxShadow: "0 6px 20px rgba(0,0,0,.5)", whiteSpace: "nowrap" }}>{g.t.replace(/[.,]/g, "")}</div>
  </div>;
};

/** Recorte (PNG sin fondo). `marca`: se pinta del color de la marca (el único color de la escena); si no, blanco y negro. */
export const Recorte: React.FC<{ src: string; ancho: number; tema?: Tema; marca?: boolean; style?: React.CSSProperties }> = ({ src, ancho, tema, marca, style }) => (
  <div style={{ position: "absolute", width: ancho, ...style }}>
    <Img src={staticFile(src)} style={{ width: "100%", display: "block", filter: marca ? "grayscale(1) contrast(1.1) brightness(1.15)" : "grayscale(1) contrast(1.15)" }} />
    {marca && tema && <div style={{ position: "absolute", inset: 0, background: tema.principal, mixBlendMode: "color", WebkitMaskImage: `url(${staticFile(src)})`, maskImage: `url(${staticFile(src)})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />}
    <div style={{ position: "absolute", inset: 0, filter: "blur(30px)", zIndex: -1, background: marca && tema ? `${tema.principal}33` : "transparent" }} />
  </div>
);

/** Movimiento de una capa según su profundidad (0 = fondo lento, 1 = frente rápido). */
export const usarCapa = (dur: number, prof: number, dir = 1) => {
  const f = useCurrentFrame();
  const p = f / dur;
  return { transform: `translate(${dir * prof * 70 * p}px, ${-prof * 30 * p}px) scale(${1 + prof * 0.12 * p})` } as React.CSSProperties;
};

export const Negro: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <Cuadricula color="#050506" linea="rgba(255,255,255,.07)" paso={60}>{children}<Grano fuerza={0.1} /></Cuadricula>
);

/** Rayos de luz desde arriba, teñidos apenas del color de la marca. */
export const Rayos: React.FC<{ tema: Tema; x?: number }> = ({ tema, x = 540 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.55 + 0.15 * Math.sin(f / 18) }}>
      {[-22, -10, 0, 9, 20].map((a, i) => <div key={i} style={{ position: "absolute", left: x - 60, top: -200, width: 120, height: 1500, transformOrigin: "50% 0", transform: `rotate(${a + Math.sin(f / 40 + i) * 2}deg)`,
        background: `linear-gradient(180deg, ${aclarar(tema.principal, 0.6)}aa 0%, transparent 85%)`, filter: "blur(18px)" }} />)}
    </AbsoluteFill>
  );
};

/** Partículas que caen (imágenes chicas que giran). */
export const Lluvia: React.FC<{ srcs: string[]; n?: number; ancho?: number; en?: number; tema?: Tema; marcaCada?: number }> = ({ srcs, n = 14, ancho = 150, en = 0, tema, marcaCada }) => {
  const f = useCurrentFrame() - en;
  if (f < 0) return null;
  return (
    <AbsoluteFill>
      {Array.from({ length: n }, (_, i) => {
        const x = random(`lx${i}`) * 1000 - 40, v = 9 + random(`lv${i}`) * 9, y0 = -300 - random(`ly${i}`) * 900;
        const marca = marcaCada !== undefined && i % marcaCada === 0;
        return <Recorte key={i} src={srcs[i % srcs.length]} ancho={ancho * (0.7 + random(`la${i}`) * 0.6)} tema={tema} marca={marca}
          style={{ left: x, top: y0 + f * v, transform: `rotate(${(random(`lr${i}`) - 0.5) * 80 + f * (random(`lg${i}`) - 0.5) * 4}deg)` }} />;
      })}
    </AbsoluteFill>
  );
};

/** Destellos (estrellitas) que titilan alrededor de un punto. */
export const Destellos: React.FC<{ tema: Tema; x: number; y: number; r?: number }> = ({ tema, x, y, r = 260 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {Array.from({ length: 16 }, (_, i) => {
        const a = random(`da${i}`) * Math.PI * 2, d = random(`dd${i}`) * r, s = 10 + random(`ds${i}`) * 22, o = Math.max(0, Math.sin(f / 6 + i * 1.7));
        return <svg key={i} width={s * 2} height={s * 2} style={{ position: "absolute", left: x + Math.cos(a) * d - s, top: y + Math.sin(a) * d - s, opacity: o }}><path d={`M${s},0 L${s * 1.15},${s * 0.85} L${s * 2},${s} L${s * 1.15},${s * 1.15} L${s},${s * 2} L${s * 0.85},${s * 1.15} L0,${s} L${s * 0.85},${s * 0.85}Z`} fill={aclarar(tema.principal, 0.5)} /></svg>;
      })}
    </AbsoluteFill>
  );
};

// ---------- escenas ----------
/** Vista aérea en blanco y negro atravesando nubes; un pin del color de la marca cae sobre una casa. */
export const Aerea: React.FC<{ tema: Tema; dur: number; enPin: number; pines?: [number, number][] }> = ({ tema, dur, enPin, pines = [[560, 820]] }) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur], [1, 1.3], clamp);
    return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${z})` }}><Img src={staticFile(`${N}barrio.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1) contrast(1.15)" }} /></AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.6), transparent 25%, transparent 70%, rgba(0,0,0,.7))" }} />
      {/* nubes que se abren hacia los costados: la cámara baja atravesándolas */}
      <Recorte src={`${N}obj/nubes.png`} ancho={1100} style={{ left: -380 - f * 9, top: 260 - f * 2, opacity: interpolate(f, [0, dur * 0.7], [0.95, 0], clamp) }} />
      <Recorte src={`${N}obj/nubes.png`} ancho={1000} style={{ left: 420 + f * 9, top: 900 + f * 3, opacity: interpolate(f, [0, dur * 0.7], [0.9, 0], clamp), transform: "scaleX(-1)" }} />
      {pines.map(([px, py], i) => {
        const si = spring({ frame: f - enPin - i * 5, fps, config: { damping: 9, stiffness: 120 } });
        return <div key={i} style={{ position: "absolute", left: px, top: py, opacity: f >= enPin + i * 5 ? 1 : 0, transform: `translateY(${(1 - si) * -300}px)` }}>
          <svg width="120" height="160" viewBox="0 0 100 130" style={{ filter: `drop-shadow(0 0 24px ${tema.principal})` }}><path d="M50 128C50 128 8 76 8 46a42 42 0 0184 0c0 30-42 82-42 82z" fill={tema.principal} stroke="#fff" strokeWidth="5" /><circle cx="50" cy="46" r="17" fill="#fff" /></svg>
        </div>;
      })}
      <Grano fuerza={0.12} />
      <Sonido src="subida" en={0} /><Sonido src="ding" en={enPin} vol={0.7} />
    </AbsoluteFill>
  );
};

/** Diorama: la casa en obra sobre su porción de terreno, con rayos de luz; los dos públicos aparecen arriba en círculos. */
export const Diorama: React.FC<{ tema: Tema; dur: number; publicos: { src: string; en: number }[] }> = ({ tema, dur, publicos }) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  return (
    <Negro>
      <Rayos tema={tema} />
      <div style={{ position: "absolute", left: 140, top: 880, ...usarCapa(dur, 0.4) }}><Recorte src={`${N}obj/casa.png`} ancho={800} style={{ position: "relative", transform: `translateY(${Math.sin(f / 25) * 8}px)` }} /></div>
      {publicos.map((p, i) => {
        const s = spring({ frame: f - p.en, fps, config: { damping: 11, stiffness: 130 } });
        return <div key={i} style={{ position: "absolute", left: i ? 600 : 170, top: 380, width: 310, height: 310, borderRadius: 999, overflow: "hidden", border: `8px solid ${tema.principal}`,
          boxShadow: `0 0 50px ${tema.principal}88`, opacity: f >= p.en ? 1 : 0, transform: `scale(${s}) ${usarCapaTr(f, dur, 0.9, i ? 1 : -1)}` }}>
          <Img src={staticFile(p.src)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1) contrast(1.1)" }} />
        </div>;
      })}
      {publicos.map((p, i) => <Sonido key={i} src="ding" en={p.en} vol={0.5} />)}
    </Negro>
  );
};
const usarCapaTr = (f: number, dur: number, prof: number, dir: number) => `translate(${dir * prof * 40 * (f / dur)}px, ${-prof * 20 * (f / dur)}px)`;

/** Un objeto del rubro en el color de la marca (el único color), flotando con destellos y rayos. */
export const ObjetoMarca: React.FC<{ tema: Tema; dur: number; src: string; ancho: number }> = ({ tema, dur, src, ancho }) => {
  const f = useCurrentFrame();
  return (
    <Negro>
      <Rayos tema={tema} />
      <div style={{ position: "absolute", left: 540 - ancho / 2, top: 330, ...usarCapa(dur, 0.6) }}>
        <Recorte src={src} ancho={ancho} tema={tema} marca style={{ position: "relative", transform: `translateY(${Math.sin(f / 22) * 14}px) rotate(${Math.sin(f / 30) * 3}deg)` }} />
      </div>
      <Destellos tema={tema} x={540} y={760} r={420} />
    </Negro>
  );
};

/** Mano con celular (blanco y negro); en la pantalla, los anuncios en color pasando uno tras otro. */
export const ManoCelular: React.FC<{ tema: Tema; dur: number; anuncios: string[] }> = ({ tema, dur, anuncios }) => {
  const f = useCurrentFrame();
  const cada = Math.max(20, Math.floor(dur / anuncios.length));
  const i = Math.min(anuncios.length - 1, Math.floor(f / cada));
  // pantalla medida sobre mano.png (654x900): centro (192, 306), ~217 x 613, girada -14,4°; la mano se dibuja a 1.4x.
  // Regla de mockups (Alen, 08/12): la imagen va recortada con la máscara exacta de la pantalla y con el mismo ángulo.
  const E = 1.4, ox = 220, oy = 300;
  return (
    <Negro>
      <div style={{ position: "absolute", left: 0, top: 0, ...usarCapa(dur, 0.5, -1) }}>
        {/* la imagen se recorta con la máscara EXACTA de la pantalla (mano_pantalla.png): nunca se sale del celular */}
        <div style={{ position: "absolute", left: ox, top: oy, width: 654 * E, height: 900 * E, WebkitMaskImage: `url(${staticFile(`${N}obj/mano_pantalla.png`)})`, maskImage: `url(${staticFile(`${N}obj/mano_pantalla.png`)})`,
          WebkitMaskSize: "100% 100%", maskSize: "100% 100%", background: "#000" }}>
          <div style={{ position: "absolute", left: (192 - 118) * E, top: (306 - 326) * E, width: 236 * E, height: 652 * E, transform: "rotate(-14.4deg)", transformOrigin: "50% 50%" }}>
            <div key={i} style={{ width: "100%", height: "100%", opacity: ap(f - i * cada, 0, 6) }}><Medio src={anuncios[i]} /></div>
          </div>
        </div>
        <Img src={staticFile(`${N}obj/mano.png`)} style={{ position: "absolute", left: ox, top: oy, width: 654 * E, filter: "grayscale(1) contrast(1.1)" }} />
      </div>
      <Destellos tema={tema} x={380} y={500} r={300} />
    </Negro>
  );
};

/** Retrato en blanco y negro con el nombre en dos renglones al costado y leve separación de color en los bordes. */
export const Retrato: React.FC<{ tema: Tema; dur: number; img: string; nombre?: [string, string]; rayos?: boolean; objeto?: { src: string; ancho: number } }> = ({ tema, dur, img, nombre, rayos, objeto }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur], [1.04, 1.16], clamp);
  const k = ap(f, 6, 14);
  const desp = 6 + 3 * Math.sin(f / 4);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {[["#ff3355", -desp], ["#33e0ff", desp]].map(([c, d], i) => (
        <AbsoluteFill key={i} style={{ transform: `scale(${z}) translateX(${d}px)`, mixBlendMode: "screen", opacity: 0.35 }}>
          <Medio src={img} style={{ filter: `grayscale(1) sepia(1) hue-rotate(${i ? 150 : -40}deg) saturate(4)` }} />
        </AbsoluteFill>
      ))}
      <AbsoluteFill style={{ transform: `scale(${z})`, opacity: 0.85 }}><Medio src={img} style={{ filter: "grayscale(1) contrast(1.15)" }} /></AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, transparent 35%, rgba(0,0,0,.55) 100%)" }} />
      {rayos && <Rayos tema={tema} x={780} />}
      {objeto && <div style={{ position: "absolute", left: 640, top: 1240, ...usarCapa(dur, 1) }}><Recorte src={objeto.src} ancho={objeto.ancho} tema={tema} marca style={{ position: "relative", transform: `rotate(${Math.sin(f / 20) * 6}deg)` }} /></div>}
      <div style={{ position: "absolute", left: 600, top: 560, opacity: k, transform: `translateX(${(1 - k) * 40}px)` }}>
        {(nombre ?? []).map((n, i) => <div key={i} style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 600, fontSize: 86, lineHeight: 1, color: "#fff", textTransform: "uppercase", textShadow: "0 4px 24px rgba(0,0,0,.7)", whiteSpace: "nowrap" }}>{n}</div>)}
      </div>
      <Grano fuerza={0.14} />
    </AbsoluteFill>
  );
};

/** Mitad de arriba: hojas de presupuesto que caen (una del color de la marca); abajo, la foto. */
export const Presupuestos: React.FC<{ tema: Tema; dur: number; foto?: string }> = ({ tema, dur, foto = "anuncios/k/presupuestos_gris.jpg" }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur], [1.02, 1.12], clamp);
  return (
    <Negro>
      <div style={{ position: "absolute", left: 0, top: 900, width: 1080, height: 1020, overflow: "hidden" }}>
        <Medio src={foto} style={{ objectPosition: "50% 30%", transform: `scale(${z})`, filter: "grayscale(1) contrast(1.1)" }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, #050506 0%, transparent 25%)" }} />
      </div>
      <Lluvia srcs={[`${N}obj/hoja.png`]} n={12} ancho={230} tema={tema} marcaCada={4} />
      <Sonido src="papel" en={0} vol={0.8} />
    </Negro>
  );
};

/** Cifra grande arriba, la casa abajo y anuncios que caen detrás. */
export const Cifra: React.FC<{ tema: Tema; dur: number; chico: string; grande: string; abajo: string; objeto?: { src: string; ancho: number; marca?: boolean }; lluvia?: boolean }> = ({ tema, dur, chico, grande, abajo, objeto, lluvia = true }) => {
  const f = useCurrentFrame();
  const k = ap(f, 6, 16);
  const tam = tamanoQueEntra(grande, 940, fuente(tema.fuenteTitulo), 900, 150);
  return (
    <Negro>
      {lluvia && <Lluvia srcs={[1, 2, 3, 4, 5].map((i) => `${C}ad${i}.jpg`)} n={12} ancho={150} />}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 30% at 50% 28%, rgba(5,5,6,.85), transparent 75%)" }} />
      {objeto ? <div style={{ position: "absolute", left: 540 - objeto.ancho / 2, top: 900, ...usarCapa(dur, 0.5) }}><Recorte src={objeto.src} ancho={objeto.ancho} tema={tema} marca={objeto.marca} style={{ position: "relative", transform: `translateY(${Math.sin(f / 22) * 12}px)` }} /></div>
        : <div style={{ position: "absolute", left: 140, top: 1000, ...usarCapa(dur, 0.4) }}><Recorte src={`${N}obj/casa.png`} ancho={800} style={{ position: "relative" }} /></div>}
      <div style={{ position: "absolute", top: 300, width: "100%", textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 20}px)` }}>
        <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 600, fontSize: 44, color: "#fff", textTransform: "uppercase", letterSpacing: 3 }}>{chico}</div>
        <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: tam, lineHeight: 1, color: "#fff", whiteSpace: "nowrap", textShadow: `0 0 40px ${tema.principal}88` }}>{grande}</div>
        <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 400, fontStyle: "italic", fontSize: 46, color: aclarar(tema.principal, 0.45) }}>{abajo}</div>
      </div>
      <Sonido src="golpe" en={6} vol={0.8} />
    </Negro>
  );
};

/** Cierre digital: lluvia de datos del color de la marca, objeto 3D del rubro brillando y el logo. */
export const Digital: React.FC<{ tema: Tema; logo?: string; nombre: string; tachado?: Icono }> = ({ tema, logo, nombre, tachado }) => {
  const f = useCurrentFrame();
  const k = ap(f, 6, 16), kl = ap(f, 18, 14);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 50% at 50% 45%, ${oscurecer(tema.principal, 0.55)} 0%, #020304 80%)`, overflow: "hidden" }}>
      <Cuadricula color="transparent" linea={`${tema.principal}22`} paso={60} />
      {Array.from({ length: 40 }, (_, i) => <div key={i} style={{ position: "absolute", left: (i * 97) % 1080, top: ((f * (8 + (i % 5) * 3) + i * 211) % 2400) - 400, width: 3, height: 280, background: `linear-gradient(180deg, transparent, ${tema.principal})`, opacity: 0.55 }} />)}
      <div style={{ position: "absolute", left: 310, top: 300, opacity: k, transform: `scale(${0.8 + 0.2 * k}) translateY(${Math.sin(f / 20) * 10}px)` }}>
        <Recorte src="anuncios/comun/objetos/diana.png" ancho={460} tema={tema} marca style={{ position: "relative", filter: `drop-shadow(0 0 40px ${tema.principal})` }} />
      </div>
      {tachado && <div style={{ position: "absolute", left: 800, top: 300, opacity: k, transform: `rotate(-8deg)` }}>
        <div style={{ position: "relative", width: 160, height: 160, borderRadius: 30, background: "rgba(255,255,255,.1)", display: "grid", placeItems: "center", border: "2px solid rgba(255,255,255,.3)" }}>
          <SvgIcono i={tachado} color="#fff" tam={100} />
          <div style={{ position: "absolute", left: -10, right: -10, top: "48%", height: 10, background: "#E5383B", borderRadius: 6, transform: `rotate(-35deg) scaleX(${ap(f, 20, 10)})` }} />
        </div>
      </div>}
      <div style={{ position: "absolute", top: 900, width: "100%", display: "flex", justifyContent: "center", opacity: kl }}>
        {logo ? <Img src={staticFile(logo)} style={{ width: 380 }} /> : <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 100, color: "#fff" }}>{nombre}</div>}
      </div>
      <Sonido src="digital" en={0} vol={0.8} /><Sonido src="golpe" en={18} />
    </AbsoluteFill>
  );
};

export const muestraN = (tema: Tema, logo?: string, nombre = "Tu marca"): AnuncioBase => ({
  carpeta: CARPETA, palabras: P_MUESTRA, tema, caraY: 960, cierreSeg: 2.2, sinCamara: true, fondo: "#050506", maxPalabras: 2, Sub: SubN,
  entradaPlaca: "atraves", sfx: { swoosh: true },
  capas: [
    { donde: "pantalla", desde: 0, hasta: W("Le traen"), tapa: false, C: ({ dur, rel }) => <Aerea tema={tema} dur={dur} enPin={rel(W("clientes"))} /> },
    { donde: "pantalla", desde: W("Le traen"), hasta: W("y ninguno"), tapa: false, C: ({ dur, rel }) => <Diorama tema={tema} dur={dur} publicos={[{ src: "anuncios/k/pareja_gris.jpg", en: rel(W("familias")) }, { src: "anuncios/k/arquitecto_gris.jpg", en: rel(W("arquitectos,")) }]} /> },
    { donde: "pantalla", desde: W("y ninguno"), hasta: W("Cada uno"), tapa: false, C: ({ dur }) => <ObjetoMarca tema={tema} dur={dur} src={`${N}obj/ventana.png`} ancho={430} /> },
    { donde: "pantalla", desde: W("Cada uno"), hasta: W("Uno, a"), tapa: false, C: ({ dur }) => <ManoCelular tema={tema} dur={dur} anuncios={[`${C}ad1.jpg`, `${C}ad2.jpg`, `${C}ad4.jpg`]} /> },
    { donde: "pantalla", desde: W("Uno, a"), hasta: W("Otro, a la"), tapa: false, C: ({ dur }) => <Retrato tema={tema} dur={dur} img="anuncios/k/mujer_gris.jpg" nombre={["Anuncio", "Nº 1"]} rayos /> },
    { donde: "pantalla", desde: W("Otro, a la"), hasta: W("Otro, al"), tapa: false, C: ({ dur }) => <Presupuestos tema={tema} dur={dur} /> },
    { donde: "pantalla", desde: W("Otro, al"), hasta: W("A eso"), tapa: false, C: ({ dur }) => <Retrato tema={tema} dur={dur} img="anuncios/k/arquitecto_gris.jpg" nombre={["Anuncio", "Nº 3"]} objeto={{ src: `${N}obj/reloj.png`, ancho: 300 }} /> },
    { donde: "pantalla", desde: W("A eso"), hasta: W("No probamos"), tapa: false, C: ({ dur }) => <Cifra tema={tema} dur={dur} chico="Para 1 cliente" grande="5 anuncios" abajo="un problema por anuncio" /> },
    { donde: "pantalla", desde: W("No probamos"), hasta: -1, tapa: false, C: () => <Digital tema={tema} logo={logo} nombre={nombre} /> },
  ],
});
export const durN = duracionBase(muestraN({} as Tema));
export const MuestraN: React.FC<{ tema: Tema }> = ({ tema }) => <ReelBase a={tema.principal === "#549EFF" ? muestraN(tema, `${N}logo.png`, "Alen Antoniazzi") : muestraN(tema, undefined, "Ave")} />;
