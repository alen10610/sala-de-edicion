// Estilo M «Motion editorial» (base: Pruebas IA/Estilo 11). SIN persona: solo la voz y motion graphics que cambian
// cada 2,5-5 s, alternando escenas oscuras (objetos con luz de costado) y claras (interfaces limpias de app):
// pila de tarjetas en 3D, nota que se escribe sola, lista que se arma, muro de palabras repetidas con la clave
// resaltada, frase final con destellos del color de la marca. Cada escena dura al menos 2,5 s.
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { ReelBase, ap, duracionBase, type AnuncioBase } from "./base";
import { C, CARPETA, Grano, P_MUESTRA, W, aclarar, oscurecer } from "./comun";
import { fuente, type Tema } from "../g/tema";

/** Escena oscura: tarjetas apiladas que giran en 3D con luz de costado y un título grande. */
const Pila: React.FC<{ tema: Tema; srcs: string[]; titulo: string; dur: number }> = ({ tema, srcs, titulo, dur }) => {
  const f = useCurrentFrame();
  const giro = -25 + (f / dur) * 20;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 70% 30%, ${oscurecer(tema.principal, 0.6)} 0%, #07080a 70%)`, perspective: 1600 }}>
      <AbsoluteFill style={{ display: "grid", placeItems: "center", transformStyle: "preserve-3d" }}>
        {srcs.map((s, i) => {
          const k = ap(f, i * 4, 16);
          return <Img key={i} src={staticFile(s)} style={{ position: "absolute", width: 520, height: 700, objectFit: "cover", borderRadius: 18, boxShadow: "0 40px 80px rgba(0,0,0,.7)",
            transform: `translateY(${(i - 2) * 40 - 120}px) translateX(${(i - 2) * 30}px) rotateY(${giro}deg) rotateX(18deg) rotateZ(${(i - 2) * 6}deg) translateZ(${i * 30}px)`, opacity: k }} />;
        })}
      </AbsoluteFill>
      <div style={{ position: "absolute", bottom: 690, width: "100%", textAlign: "center", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 150, color: "#fff", letterSpacing: -4, opacity: ap(f, 14, 16), textShadow: "0 10px 40px rgba(0,0,0,.8)" }}>{titulo}</div>
      <Grano fuerza={0.15} />
    </AbsoluteFill>
  );
};

/** Escena clara: app de notas que se escribe sola (con cursor), a tamaño grande. */
const Nota: React.FC<{ tema: Tema; titulo: string; texto: string; desde: number; hasta: number }> = ({ tema, titulo, texto, desde, hasta }) => {
  const f = useCurrentFrame();
  const n = Math.round(texto.length * Math.max(0, Math.min(1, (f - desde) / Math.max(1, hasta - desde))));
  const z = 1 + ap(f, 0, 50) * 0.12; // la cámara se acerca a la nota
  return (
    <AbsoluteFill style={{ background: "#fff", transform: `scale(${z})`, transformOrigin: "40% 45%" }}>
      <div style={{ position: "absolute", top: 120, left: 70, right: 70, display: "flex", justifyContent: "space-between", fontFamily: fuente(tema.fuenteTexto), fontWeight: 600, fontSize: 34, color: "#111" }}><span>02:00</span><span>●●●</span></div>
      <div style={{ position: "absolute", top: 560, left: 80, right: 80 }}>
        <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 120, color: "#111" }}>{titulo}</div>
        <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 400, fontSize: 68, lineHeight: 1.3, color: "#333", marginTop: 20 }}>
          {texto.slice(0, n)}<span style={{ display: "inline-block", width: 5, height: 72, background: tema.principal, marginLeft: 3, verticalAlign: "middle", opacity: Math.floor(f / 15) % 2 ? 0 : 1 }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Escena clara: tarjeta con una lista que se arma, cada fila con su ícono del color de la marca. */
const Lista: React.FC<{ tema: Tema; filas: { t: string; en: number }[]; titulo?: string }> = ({ tema, filas, titulo }) => {
  const f = useCurrentFrame();
  const act = filas.reduce((a, r, i) => (f >= r.en ? i : a), 0);
  return (
    <AbsoluteFill style={{ background: "#eeeeee", display: "grid", placeItems: "center" }}>
      <div style={{ width: 900, background: "#fff", borderRadius: 40, padding: "40px 44px", boxShadow: "0 30px 70px rgba(0,0,0,.08)", transform: `scale(${1 + 0.04 * ap(f, 0, 60)})` }}>
        {titulo && <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 44, color: "#111", marginBottom: 24 }}>{titulo}</div>}
        {filas.map((r, i) => {
          const k = ap(f, r.en, 12);
          return <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, padding: "18px 0", opacity: 0.15 + 0.85 * k }}>
            <div style={{ width: 64, height: 64, borderRadius: 40, background: i <= act && f >= r.en ? tema.principal : "#ddd", display: "grid", placeItems: "center", color: "#fff", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 32 }}>{i + 1}</div>
            <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 500, fontSize: 46, color: "#222", transform: `translateX(${(1 - k) * 30}px)` }}>{r.t}</div>
          </div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Muro de palabras repetidas en gris con la frase clave resaltada en el color de la marca; la cámara se acerca. */
const Muro: React.FC<{ tema: Tema; frase: string; dur: number }> = ({ tema, frase, dur }) => {
  const f = useCurrentFrame();
  const z = 1 + (f / dur) * 0.6;
  const fila = (frase + " · ").repeat(6);
  return (
    <AbsoluteFill style={{ background: "#e9e9e9", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${z}) rotate(-6deg)`, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {Array.from({ length: 16 }, (_, i) => (
          <div key={i} style={{ whiteSpace: "nowrap", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 84, lineHeight: 1.02, marginLeft: -((i * 170 + f * (i % 2 ? 2 : -2)) % 600),
            color: i === 8 ? tema.principal : "#c8c8c8" }}>{fila}</div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Frase final en blanco con destellos (estrellas de 4 puntas) del color de la marca. */
const Final: React.FC<{ tema: Tema; lineas: string[] }> = ({ tema, lineas }) => {
  const f = useCurrentFrame();
  const estrella = (x: number, y: number, r: number, d: number) => {
    const k = ap(f, d, 14);
    return <svg key={`${x}${y}`} width={r * 2} height={r * 2} style={{ position: "absolute", left: x - r, top: y - r, transform: `scale(${k}) rotate(${f * 0.8}deg)` }}>
      <path d={`M${r},0 Q${r * 1.1},${r * 0.9} ${r * 2},${r} Q${r * 1.1},${r * 1.1} ${r},${r * 2} Q${r * 0.9},${r * 1.1} 0,${r} Q${r * 0.9},${r * 0.9} ${r},0Z`} fill={tema.principal} />
    </svg>;
  };
  return (
    <AbsoluteFill style={{ background: "#fff", display: "grid", placeItems: "center" }}>
      {estrella(260, 620, 120, 6)}{estrella(820, 1290, 90, 12)}{estrella(880, 700, 26, 16)}{estrella(200, 1250, 30, 18)}
      <div style={{ textAlign: "center" }}>
        {lineas.map((l, i) => <div key={i} style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 96, color: i === lineas.length - 1 ? tema.principal : "#111", letterSpacing: -2, opacity: ap(f, i * 8, 12) }}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};

export const muestraM = (tema: Tema): AnuncioBase => ({
  carpeta: CARPETA, palabras: P_MUESTRA, tema, caraY: 960, cierreSeg: 1.5, sinCamara: true, fondo: "#0a0a0c",
  capas: [
    { donde: "pantalla", desde: 0, hasta: W("Le traen"), C: ({ dur }) => <Pila tema={tema} dur={dur} titulo="5 anuncios" srcs={[1, 2, 3, 4, 5].map((i) => `${C}ad${i}.jpg`)} /> },
    { donde: "pantalla", desde: W("Le traen"), hasta: W("Cada uno"), C: ({ rel }) => <Nota tema={tema} titulo="A quién" texto="Familias que construyen. Arquitectos. Ninguno dice «aberturas a medida»." desde={rel(W("Le traen"))} hasta={rel(W("medida."))} /> },
    { donde: "pantalla", desde: W("Cada uno"), hasta: W("A eso"), C: ({ rel }) => <Lista tema={tema} titulo="Un problema por anuncio" filas={[
      { t: "Pide tarde y frena la obra", en: rel(W("Uno, a")) }, { t: "No puede comparar", en: rel(W("Otro, a la")) }, { t: "Atrasa la entrega", en: rel(W("Otro, al")) }]} /> },
    { donde: "pantalla", desde: W("A eso"), hasta: W("No probamos"), C: ({ dur }) => <Muro tema={tema} dur={dur} frase="segmentación creativa" /> },
    { donde: "pantalla", desde: W("No probamos"), hasta: -1, C: () => <Final tema={tema} lineas={["No probamos", "a ciegas."]} /> },
  ],
});
export const durM = duracionBase(muestraM({} as Tema));
export const MuestraM: React.FC<{ tema: Tema }> = ({ tema }) => <ReelBase a={muestraM(tema)} />;
export { aclarar };
