// Iconografía compartida de los estilos J a O: íconos de línea (SVG, toman el color que se les pase), garabatos a mano
// (flecha curva, chispitas) que se dibujan, objetos 3D recortados (PNG en public/anuncios/comun/objetos) que flotan
// con sombra, y la «baldosa» de ícono (cuadrado oscuro con borde del color de la marca, insignia numerada y chispitas).
import React from "react";
import { Img, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { ap, clamp } from "./base";

export type Icono = "personaMas" | "documento" | "cubo" | "enviar" | "mensajes" | "personas" | "edificio" | "casa" | "play" | "diana" | "ojo" | "check" | "reloj" | "rayo" | "correo";
const T = { fill: "none", strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICONOS: Record<Icono, (c: string) => React.ReactNode> = {
  personaMas: (c) => <g fill={c}><circle cx="40" cy="34" r="17" /><path d="M10 86c0-19 13-32 30-32s30 13 30 32z" /><path d="M78 26v28M64 40h28" stroke={c} strokeWidth="8" strokeLinecap="round" /></g>,
  documento: (c) => <g {...T} stroke={c}><path d="M26 10h34l16 16v62H26z" /><path d="M60 10v16h16M36 46h30M36 60h30M36 74h20" /></g>,
  cubo: (c) => <g {...T} stroke={c}><path d="M50 10l36 18v44L50 90 14 72V28z" /><path d="M14 28l36 18 36-18M50 46v44" /></g>,
  enviar: (c) => <g {...T} stroke={c}><path d="M88 12L10 46l32 12 12 32z" /><path d="M42 58l46-46" /></g>,
  mensajes: (c) => <g {...T} stroke={c}><path d="M14 20h56v40H40L24 74V60H14z" /><path d="M78 36h10v36H78v12L64 72H48" /></g>,
  personas: (c) => <g fill={c}><circle cx="50" cy="30" r="15" /><path d="M24 84c0-16 12-28 26-28s26 12 26 28z" /><circle cx="20" cy="40" r="10" /><circle cx="80" cy="40" r="10" /><path d="M2 80c0-12 8-20 18-20 4 0 7 1 10 3-6 5-9 11-10 17zM98 80c0-12-8-20-18-20-4 0-7 1-10 3 6 5 9 11 10 17z" /></g>,
  edificio: (c) => <g {...T} stroke={c}><rect x="22" y="12" width="56" height="76" rx="4" /><path d="M36 28h8M56 28h8M36 44h8M56 44h8M36 60h8M56 60h8M44 88V74h12v14" /></g>,
  casa: (c) => <g {...T} stroke={c}><path d="M10 48L50 14l40 34M20 40v48h60V40" /><path d="M42 88V64h16v24" /></g>,
  play: (c) => <g><circle cx="50" cy="50" r="40" fill="none" stroke={c} strokeWidth="6" /><path d="M42 32l26 18-26 18z" fill={c} /></g>,
  diana: (c) => <g {...T} stroke={c}><circle cx="50" cy="50" r="38" /><circle cx="50" cy="50" r="24" /><circle cx="50" cy="50" r="9" fill={c} /></g>,
  ojo: (c) => <g {...T} stroke={c}><path d="M6 50s16-28 44-28 44 28 44 28-16 28-44 28S6 50 6 50z" /><circle cx="50" cy="50" r="13" fill={c} /></g>,
  check: (c) => <g {...T} stroke={c}><circle cx="50" cy="50" r="40" /><path d="M30 52l14 14 28-30" /></g>,
  reloj: (c) => <g {...T} stroke={c}><circle cx="50" cy="52" r="38" /><path d="M50 30v24l16 10" /></g>,
  rayo: (c) => <path d="M56 6L20 56h26l-6 38 40-54H52z" fill={c} />,
  correo: (c) => <g {...T} stroke={c}><rect x="10" y="22" width="80" height="58" rx="6" /><path d="M12 26l38 30 38-30" /></g>,
};
export const SvgIcono: React.FC<{ i: Icono; color: string; tam: number }> = ({ i, color, tam }) => <svg viewBox="0 0 100 100" width={tam} height={tam}>{ICONOS[i](color)}</svg>;

/** Trazo que se dibuja (0 → 1). */
const Trazo: React.FC<{ d: string; k: number; color: string; ancho?: number }> = ({ d, k, color, ancho = 5 }) => (
  <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} fill="none" stroke={color} strokeWidth={ancho} strokeLinecap="round" strokeLinejoin="round" />
);

/** Flecha curva dibujada a mano que SIEMPRE apunta a algo (regla de Alen, 08/12, todas las ediciones): se define por
 *  dónde nace (`desde`) y a qué señala (`hacia`, el borde del objetivo); la punta queda orientada hacia el objetivo.
 *  `curva` = cuánto se arquea (px, positivo o negativo). Nunca usar flechas sueltas que no señalen nada. */
export const FlechaMano: React.FC<{ desde: [number, number]; hacia: [number, number]; curva?: number; color?: string; en?: number; ancho?: number }> = ({ desde, hacia, curva = 60, color = "#fff", en = 0, ancho = 6 }) => {
  const f = useCurrentFrame();
  const k = ap(f, en, 14);
  const kp = ap(f, en + 10, 8);
  const [x1, y1] = desde, [x2, y2] = hacia;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const cx = (x1 + x2) / 2 - (dy / L) * curva, cy = (y1 + y2) / 2 + (dx / L) * curva;
  const a = Math.atan2(y2 - cy, x2 - cx), p = 26, ab = 0.5;
  const punta = `M${x2 - p * Math.cos(a - ab)},${y2 - p * Math.sin(a - ab)} L${x2},${y2} L${x2 - p * Math.cos(a + ab)},${y2 - p * Math.sin(a + ab)}`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <Trazo d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} k={k} color={color} ancho={ancho} />
      <Trazo d={punta} k={kp} color={color} ancho={ancho} />
    </svg>
  );
};

/** Chispitas: 3 rayitas que salen de una esquina (acento de los íconos del original). */
export const Chispitas: React.FC<{ x: number; y: number; color: string; tam?: number; en?: number; giro?: number }> = ({ x, y, color, tam = 60, en = 0, giro = 0 }) => {
  const f = useCurrentFrame();
  const k = ap(f, en, 10);
  return (
    <svg width={tam} height={tam} viewBox="0 0 60 60" style={{ position: "absolute", left: x, top: y, transform: `rotate(${giro}deg)`, overflow: "visible" }}>
      <Trazo d="M10 50 L22 34" k={k} color={color} ancho={5} /><Trazo d="M28 52 L30 30" k={k} color={color} ancho={5} /><Trazo d="M44 54 L40 34" k={k} color={color} ancho={5} />
    </svg>
  );
};

/** Baldosa de ícono: cuadrado oscuro con borde y brillo del color de la marca, ícono adentro, insignia numerada y rótulo. */
export const Baldosa: React.FC<{ icono: Icono; color: string; oscuro: string; tam?: number; numero?: number; rotulo?: string; fuenteRotulo?: string; k?: number; giro?: number }> = ({ icono, color, oscuro, tam = 190, numero, rotulo, fuenteRotulo, k = 1, giro = 0 }) => (
  <div style={{ position: "relative", width: tam, opacity: k, transform: `translateY(${(1 - k) * 40}px) scale(${0.7 + 0.3 * k}) rotate(${giro}deg)` }}>
    <div style={{ width: tam, height: tam, borderRadius: tam * 0.22, background: `linear-gradient(150deg, #22252b 0%, ${oscuro} 100%)`, border: `3px solid ${color}`, display: "grid", placeItems: "center",
      boxShadow: `0 0 28px ${color}55, inset 0 0 24px ${color}22, 0 24px 40px rgba(0,0,0,.55)` }}>
      <SvgIcono i={icono} color="#fff" tam={tam * 0.52} />
    </div>
    {numero !== undefined && <div style={{ position: "absolute", left: -tam * 0.14, top: -tam * 0.14, width: tam * 0.36, height: tam * 0.36, borderRadius: 99, background: color, display: "grid", placeItems: "center",
      color: oscuro, fontFamily: fuenteRotulo, fontWeight: 900, fontSize: tam * 0.22, boxShadow: "0 6px 14px rgba(0,0,0,.4)" }}>{numero}</div>}
    {rotulo && <div style={{ marginTop: 12, textAlign: "center", fontFamily: fuenteRotulo, fontWeight: 800, fontSize: tam * 0.17, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,.6)", whiteSpace: "nowrap" }}>{rotulo}</div>}
  </div>
);

/** Objeto 3D recortado (PNG de public/anuncios/comun/objetos) que entra desde un costado, flota y tiene sombra y halo. */
export type Objeto = "megafono" | "celular" | "diana" | "avion" | "cohete" | "chat";
export const Objeto3D: React.FC<{ o: Objeto; x: number; y: number; ancho: number; giro?: number; color?: string; en?: number; desde?: "izq" | "der" | "abajo"; flota?: number }> = ({ o, x, y, ancho, giro = 0, color, en = 0, desde = "abajo", flota = 14 }) => {
  const f = useCurrentFrame();
  const k = ap(f, en, 18);
  const dx = desde === "izq" ? -260 : desde === "der" ? 260 : 0, dy = desde === "abajo" ? 220 : 0;
  const fase = random(o) * 6;
  const fy = Math.sin(f / 26 + fase) * flota, fr = Math.sin(f / 37 + fase) * 4;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: ancho, opacity: k, filter: k < 1 ? `blur(${(1 - k) * 12}px)` : undefined,
      transform: `translate(${(1 - k) * dx}px, ${(1 - k) * dy + fy}px) rotate(${giro + fr}deg) scale(${0.85 + 0.15 * k})` }}>
      {color && <div style={{ position: "absolute", inset: "10%", borderRadius: "50%", background: color, opacity: 0.35, filter: "blur(50px)" }} />}
      <Img src={staticFile(`anuncios/comun/objetos/${o}.png`)} style={{ position: "relative", width: "100%", filter: "drop-shadow(0 30px 30px rgba(0,0,0,.55))" }} />
    </div>
  );
};

/** Arco de luz del color de la marca que gira lento en una esquina (como el arco verde del original). */
export const ArcoLuz: React.FC<{ color: string; x: number; y: number; r?: number }> = ({ color, x, y, r = 300 }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 20], [0, 1], clamp);
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `16px solid ${color}`, borderColor: `${color} transparent transparent transparent`,
    transform: `rotate(${-30 + f * 0.25}deg)`, opacity: 0.85 * k, filter: `drop-shadow(0 0 24px ${color})` }} />;
};
