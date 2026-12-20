// Estilo K «Documental neón» v2 (base: Pruebas IA/Estilo 9; mejoras pedidas por Alen el 08/12):
// 1. Imágenes de apoyo DEL TEMA (generadas con IA por guion, sin texto) con tratamiento «impreso»: blanco y negro con
//    contraste, trama de puntos (semitono), textura de papel y una luz del color de la marca que entra de un costado.
//    Movimiento de cámara: acercamiento + leve giro + desplazamiento (nunca un zoom plano).
// 2. Sobre las imágenes: bloque de neón en dos pesos (palabras chicas finas, clave grandes con brillo), palabra por palabra;
//    o rótulo de nombre anclado al sujeto (comilla, nombre en neón, descriptor en cursiva) que NO repite lo que se dice.
// 3. Subtítulo sobre la cámara en dos registros: clave en MAYÚSCULA condensada y negrita, resto normal; dato de neón al
//    costado del cuerpo cuando hay un número.
// 4. Transiciones: entre imágenes, destello del color de la marca SOBRE la imagen que sale; al volver a cámara, la
//    transición favorita de Alen (la persona recortada sube y después aparece su fondo). Nunca color sobre la cámara.
// 5. Cierre: logo de la marca que aparece con glitch (separación de color) sobre el degradé con líneas.
// 6. Sonido: subida al entrar cada imagen, zumbido de tubo de neón en los rótulos, golpe suave en el cierre.
// 7. Ritmo del original: una imagen cada 3-8 s, de 2,5 a 4 s cada una (mínimo 2,5 s).
import React from "react";
import { AbsoluteFill, Img, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { ReelBase, ap, clamp, duracionBase, type AnuncioBase, type Grupo, usarEfecto } from "./base";
import { CARA, CARA_Y, CARPETA, Grano, MENTON, P_MUESTRA, W, aclarar, oscurecer } from "./comun";
import { fuente, type Tema } from "../g/tema";

const K = "anuncios/k/";
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const neon = (c: string, f = 1) => `0 0 ${8 * f}px ${c}, 0 0 ${22 * f}px ${c}, 0 0 ${48 * f}px ${c}aa`;
/** Encendido de tubo de neón: titila los primeros frames. */
const titila = (f: number, en: number) => (f - en < 0 ? 0 : f - en < 9 ? ([1, 0.3, 1, 0.5, 1, 0.2, 1, 0.8, 1][f - en] ?? 1) : 1);
const Sonido: React.FC<{ src: string; en?: number; vol?: number }> = ({ src, en = 0, vol = 1 }) => {
  // el efecto baja si cae mientras se habla (la base sabe cuándo): la voz queda siempre ≥ 14 dB arriba
  const ef = usarEfecto(), { fps } = useVideoConfig();
  return <Sequence from={Math.max(0, en)} durationInFrames={90} layout="none"><Audio src={staticFile(`${K}sfx/${src}.wav`)} volume={vol * ef(Math.max(0, en) / fps)} /></Sequence>;
};

/** Subtítulo sobre la cámara: palabras clave en MAYÚSCULA condensada y negrita, el resto normal. */
const subK = (clave: string[]): React.FC<{ g: Grupo; t: number; a: AnuncioBase }> => ({ g, t, a }) => {
  const k = Math.min(1, (t - g.s) / 0.12);
  const set = new Set(clave.map(norm));
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: MENTON + 120, textAlign: "center", opacity: 0.4 + 0.6 * k, transform: `translateY(${(1 - k) * 8}px)` }}>
      {g.t.split(" ").map((w, i) => {
        const on = set.has(norm(w));
        return <span key={i} style={{ display: "inline-block", marginRight: 16, fontFamily: fuente(on ? a.tema.fuenteTitulo : a.tema.fuenteTexto), fontWeight: on ? 900 : 600, fontSize: on ? 80 : 52,
          textTransform: on ? "uppercase" : "none", letterSpacing: on ? -1 : 0, transform: on ? "scaleX(.9)" : undefined, color: "#fff",
          textShadow: "0 3px 12px rgba(0,0,0,.75), 0 1px 2px rgba(0,0,0,.9)" }}>{w.replace(/[,]$/, "")}</span>;
      })}
    </div>
  );
};

/** Dato de neón al costado del cuerpo (año, cifra), encendido como tubo. */
const DatoNeon: React.FC<{ tema: Tema; t: string; chico?: string; x: number; y: number; tam?: number }> = ({ tema, t, chico, x, y, tam = 190 }) => {
  const f = useCurrentFrame();
  const c = aclarar(tema.principal, 0.3);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: x, top: y, opacity: titila(f, 2), transform: `scale(${0.9 + 0.1 * ap(f, 2, 12)})`, transformOrigin: "left center" }}>
        <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: tam, lineHeight: 0.9, color: c, textShadow: neon(tema.principal, 1.2) }}>{t}</div>
        {chico && <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 600, fontSize: 46, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,.8)" }}>{chico}</div>}
      </div>
      <Sonido src="neon" en={2} />
    </AbsoluteFill>
  );
};

/** Imagen de apoyo con tratamiento impreso y movimiento de cámara. `salida`: destello (a otra imagen) o nada (vuelve a la persona). */
const Apoyo: React.FC<{ tema: Tema; img: string; dur: number; mov?: number; salida?: "destello"; children?: React.ReactNode }> = ({ tema, img, dur, mov = 1, salida, children }) => {
  const f = useCurrentFrame();
  const p = f / dur;
  const z = 1.04 + 0.12 * p, r = mov * (-1.6 * p), tx = mov * 30 * p;
  const kd = salida ? interpolate(f, [dur - 16, dur - 4], [0, 1], clamp) : 0;
  return (
    <AbsoluteFill style={{ background: "#0b0b0b", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateX(${tx}px) scale(${z}) rotate(${r}deg)` }}>
        <Img src={staticFile(`${K}${img}_gris.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      {/* trama de puntos (semitono) y papel */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(0,0,0,.55) 1.6px, transparent 2.2px)", backgroundSize: "7px 7px", mixBlendMode: "multiply", opacity: 0.35 }} />
      <Grano fuerza={0.2} />
      {/* luz del color de la marca desde un costado */}
      <AbsoluteFill style={{ background: `linear-gradient(${mov > 0 ? 120 : 240}deg, ${tema.principal} 0%, transparent 55%)`, mixBlendMode: "color", opacity: 0.6 }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 40% at ${mov > 0 ? "0% 10%" : "100% 10%"}, ${tema.principal}66, transparent 70%)`, mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 45%, transparent 45%, rgba(0,0,0,.7) 100%)" }} />
      <AbsoluteFill style={{ opacity: salida ? 1 : interpolate(f, [dur - 34, dur - 20], [1, 0], clamp) }}>{children}</AbsoluteFill>
      {salida && <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 55%, ${aclarar(tema.principal, 0.6)} 0%, ${tema.principal} 35%, transparent 75%)`, mixBlendMode: "screen", opacity: kd, transform: `scale(${0.6 + kd})` }} />}
      <Sonido src="subida" en={0} vol={0.9} />
      {salida && <Sonido src="whoosh" en={dur - 14} />}
    </AbsoluteFill>
  );
};

/** Bloque de neón en dos pesos, palabra por palabra. Cada renglón: palabras con su frame (`en`) y si van grandes. */
type PalabraNeon = { t: string; en: number; grande?: boolean };
const BloqueNeon: React.FC<{ tema: Tema; renglones: PalabraNeon[][]; y?: number }> = ({ tema, renglones, y = 720 }) => {
  const f = useCurrentFrame();
  const c = aclarar(tema.principal, 0.35);
  return (
    <div style={{ position: "absolute", top: y, left: 60, right: 60, textAlign: "center" }}>
      {renglones.map((r, i) => (
        <div key={i} style={{ lineHeight: 0.98 }}>
          {r.map((w, j) => {
            const o = titila(f, w.en);
            return <span key={j} style={{ display: "inline-block", marginRight: 16, opacity: o, fontFamily: fuente(w.grande ? tema.fuenteTitulo : tema.fuenteTexto), fontWeight: w.grande ? 800 : 400,
              fontSize: w.grande ? 128 : 60, letterSpacing: w.grande ? -2 : 0, color: w.grande ? c : "#fff",
              textShadow: w.grande ? neon(tema.principal, 1.1) : `0 0 10px ${tema.principal}88, 0 2px 8px rgba(0,0,0,.8)` }}>{w.t}</span>;
          })}
        </div>
      ))}
      {renglones.flat().filter((w) => w.grande).map((w, i) => <Sonido key={i} src="neon" en={w.en} vol={0.8} />)}
    </div>
  );
};

/** Rótulo de nombre anclado al sujeto: comilla y nombre en neón, descriptor en cursiva debajo. */
const RotuloNombre: React.FC<{ tema: Tema; nombre: string; desc: string; x: number; y: number; en?: number }> = ({ tema, nombre, desc, x, y, en = 8 }) => {
  const f = useCurrentFrame();
  const o = titila(f, en);
  const c = aclarar(tema.principal, 0.35);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: o }}>
      <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 88, lineHeight: 0.95, color: c, textShadow: neon(tema.principal) }}><span style={{ fontSize: 60, verticalAlign: "top" }}>“</span>{nombre}</div>
      <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 400, fontStyle: "italic", fontSize: 40, color: "#fff", marginLeft: 34, opacity: ap(f, en + 8, 12), textShadow: "0 2px 10px rgba(0,0,0,.9)" }}>{desc}</div>
      <Sonido src="neon" en={en} vol={0.8} />
    </div>
  );
};

/** Cierre: degradé de la marca con líneas diagonales y el logo que aparece con glitch (separación de color). */
const Cierre: React.FC<{ tema: Tema; logo?: string; nombre: string; t: string }> = ({ tema, logo, nombre, t }) => {
  const f = useCurrentFrame();
  const glitch = f > 4 && f < 22;
  const j = (s: string) => (glitch ? (random(`${s}${Math.floor(f / 2)}`) - 0.5) * 40 : 0);
  const k = ap(f, 4, 10);
  // sin logo cargado en la marca, el nombre de la marca en la letra de títulos hace de logo
  const capa = (color: string, dx: number, dy: number, blend: React.CSSProperties["mixBlendMode"]) => {
    const estilo: React.CSSProperties = { position: "absolute", left: 230 + dx, top: 700 + dy, width: 620, opacity: k, mixBlendMode: blend,
      clipPath: glitch ? `inset(${random(`c${Math.floor(f / 2)}`) * 40}% 0 ${random(`d${Math.floor(f / 2)}`) * 30}% 0)` : undefined };
    return logo ? <Img src={staticFile(logo)} style={{ ...estilo, filter: color ? `drop-shadow(0 0 0 ${color}) brightness(1.2)` : undefined }} />
      : <div style={{ ...estilo, textAlign: "center", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 110, lineHeight: 1, color: color || "#fff" }}>{nombre}</div>;
  };
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${aclarar(tema.principal, 0.12)} 0%, ${oscurecer(tema.principal, 0.4)} 100%)`, overflow: "hidden" }}>
      {Array.from({ length: 16 }, (_, i) => <div key={i} style={{ position: "absolute", left: -400, right: -400, top: 100 + i * 120 + ((f * 1.6) % 120), height: 3, background: "rgba(255,255,255,.16)", transform: "rotate(-14deg)" }} />)}
      {glitch && capa("#ff2d55", j("r"), 0, "screen")}
      {glitch && capa("#00e5ff", -j("c"), 0, "screen")}
      {capa("", glitch ? j("x") / 3 : 0, 0, "normal")}
      <div style={{ position: "absolute", top: 1120, width: "100%", textAlign: "center", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 60, color: "#fff", opacity: ap(f, 22, 14), letterSpacing: 1 }}>{t}</div>
      <Sonido src="golpe" en={4} />
      <Sonido src="neon" en={5} vol={0.7} />
    </AbsoluteFill>
  );
};

// logo y nombre de la marca (Sala → Marcas): en la muestra, el logo de Alen solo con su tema
export const muestraK = (tema: Tema, logo?: string, nombre = "Tu marca"): AnuncioBase => ({
  carpeta: CARPETA, palabras: P_MUESTRA, tema, caraY: CARA_Y, cierreSeg: 2.6, maxPalabras: 3, vueltaPersona: true, sfx: { swoosh: false }, cara: CARA,
  Sub: subK(["medida.", "problema", "distinto", "obra.", "comparar.", "entrega.", "segmentación", "creativa.", "ciegas."]),
  capas: [
    { donde: "encima", desde: W("5"), hasta: W("que lanzamos"), tapa: true, min: 2.2, C: () => <DatoNeon tema={tema} t="5" chico="anuncios" x={90} y={560} /> },
    { donde: "pantalla", desde: W("Le traen"), hasta: W("y ninguno"), C: ({ dur, rel }) => (
      <Apoyo tema={tema} img="pareja" dur={dur} mov={1}>
        <BloqueNeon tema={tema} y={830} renglones={[
          [{ t: "Le traen", en: rel(W("Le traen")) }],
          [{ t: "familias", en: rel(W("familias")), grande: true }],
          [{ t: "que construyen y", en: rel(W("que construyen")) }],
          [{ t: "arquitectos", en: rel(W("arquitectos,")), grande: true }],
        ]} />
      </Apoyo>) },
    { donde: "pantalla", desde: W("Cada uno"), hasta: W("Uno, a"), C: ({ dur, rel }) => (
      <Apoyo tema={tema} img="mujer" dur={dur} mov={-1} salida="destello">
        <BloqueNeon tema={tema} y={940} renglones={[
          [{ t: "cada uno le habla a un", en: rel(W("Cada uno")) }],
          [{ t: "problema", en: rel(W("problema")), grande: true }],
          [{ t: "distinto", en: rel(W("distinto")), grande: true }],
        ]} />
      </Apoyo>) },
    { donde: "pantalla", desde: W("Uno, a"), hasta: W("Otro, a la"), tapa: false, C: ({ dur }) => (
      <Apoyo tema={tema} img="obra" dur={dur} mov={1} salida="destello"><RotuloNombre tema={tema} nombre="Anuncio 1" desc="público: familias" x={80} y={300} /></Apoyo>) },
    { donde: "pantalla", desde: W("Otro, a la"), hasta: W("Otro, al"), tapa: false, C: ({ dur }) => (
      <Apoyo tema={tema} img="presupuestos" dur={dur} mov={-1} salida="destello"><RotuloNombre tema={tema} nombre="Anuncio 2" desc="público: familias" x={90} y={295} /></Apoyo>) },
    { donde: "pantalla", desde: W("Otro, al"), hasta: W("A eso"), tapa: false, C: ({ dur }) => (
      <Apoyo tema={tema} img="arquitecto" dur={dur} mov={1}><RotuloNombre tema={tema} nombre="Anuncio 3" desc="público: arquitectos" x={60} y={330} /></Apoyo>) },
    { donde: "pantalla", desde: W("No probamos"), hasta: -1, C: () => <Cierre tema={tema} logo={logo} nombre={nombre} t="▶ Ver el video" /> },
  ],
});
export const durK = duracionBase(muestraK({} as Tema));
export const MuestraK: React.FC<{ tema: Tema }> = ({ tema }) => <ReelBase a={tema.principal === "#549EFF" ? muestraK(tema, `${K}logo.png`, "Alen Antoniazzi") : muestraK(tema, undefined, "Ave")} />;
