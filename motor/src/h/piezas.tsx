// Piezas del estilo «Pizarra dibujada a mano» (08/12/2026).
// Igual que el G, no trae colores ni letras propios: todo sale del `tema` de la marca (src/g/tema.ts).
// Lo único fijo es la letra «a mano» de la pizarra (Gochi Hand), porque imita un dibujo con marcador.
import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { loadFont as gochi } from "@remotion/google-fonts/GochiHand";
import { fuente, pesoTitulo, type Tema } from "../g/tema";
import { aclarar, oscurecer } from "../g/piezas";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SUAVE = Easing.bezier(0.45, 0, 0.25, 1);
const FRENA = Easing.bezier(0.16, 1, 0.3, 1);
const MANO = gochi("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;

const usarFundido = (dur: number, entra = 9, sale = 8) => {
  const f = useCurrentFrame();
  entra = Math.min(entra, Math.floor(dur / 2)); sale = Math.min(sale, Math.floor(dur / 2) - 1);
  return interpolate(f, [0, entra, dur - sale, dur], [0, 1, 1, 0], { ...clamp, easing: SUAVE });
};
/** Aparición suave a partir del frame `en` (0 → 1). */
const aparece = (f: number, en: number, largo = 12) => interpolate(f, [en, en + largo], [0, 1], { ...clamp, easing: FRENA });

/** Fondo de plancha de corte: color de la marca oscurecido con cuadrícula blanca fina. */
export const FondoGrilla: React.FC<{ tema: Tema }> = ({ tema }) => {
  const base = oscurecer(tema.principal, 0.5);
  return (
    <AbsoluteFill style={{ background: base, backgroundImage: `linear-gradient(rgba(255,255,255,.22) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.22) 2px, transparent 2px)`, backgroundSize: "60px 60px", backgroundPosition: "-1px -1px" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 90% 70% at 50% 45%, transparent 50%, ${oscurecer(base, 0.45)} 100%)` }} />
    </AbsoluteFill>
  );
};

/** Subtítulo de 1 a 3 palabras en mayúsculas, a la altura del pecho, con un pequeño rebote al entrar. */
export const SubtituloH: React.FC<{ tema: Tema; texto: string; y: number; desde: number; pastilla?: boolean }> = ({ tema, texto, y, desde, pastilla }) => {
  const f = useCurrentFrame();
  const k = aparece(f, desde, 7);
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: y, display: "flex", justifyContent: "center", transform: `scale(${1.08 - 0.08 * k})`, opacity: 0.35 + 0.65 * k }}>
      <span style={{ fontFamily: fuente(tema.fuenteSubtitulo), fontWeight: 800, fontSize: pastilla ? 56 : 66, color: "#fff", letterSpacing: 0.5,
        textTransform: pastilla ? "none" : "uppercase", textShadow: pastilla ? "none" : "0 4px 14px rgba(0,0,0,.7), 0 1px 3px rgba(0,0,0,.9)",
        ...(pastilla ? { background: `${oscurecer(tema.fondo, 0.2)}b3`, padding: "6px 22px 10px", borderRadius: 18 } : {}) }}>{texto}</span>
    </div>
  );
};

/** Palabra gigante sobre la cámara, arriba de la cabeza. La línea `acento` va con degradé claro → principal. */
export const Gigante: React.FC<{ tema: Tema; lineas: { t: string; tam?: number }[]; dur: number; y?: number; acento?: number }> = ({ tema, lineas, dur, y = 40, acento }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur, 8, 8);
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <div style={{ position: "absolute", top: y, left: 40, right: 40, textAlign: "center" }}>
        {lineas.map((l, i) => {
          const k = aparece(f, i * 5, 12);
          const grad = acento === i;
          return (
            <div key={i} style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: Math.max(pesoTitulo(tema.fuenteTitulo), 800), fontSize: l.tam ?? 96, lineHeight: 1.02, textTransform: "uppercase", letterSpacing: -1,
              color: grad ? "transparent" : "#fff", ...(grad ? { backgroundImage: `linear-gradient(180deg, ${aclarar(tema.claro, 0.3)} 0%, ${tema.principal} 90%)`, WebkitBackgroundClip: "text", backgroundClip: "text" } : {}),
              filter: `drop-shadow(0 6px 18px rgba(0,0,0,.55)) blur(${(1 - k) * 6}px)`, opacity: k, transform: `scale(${0.82 + 0.18 * k}) translateY(${(1 - k) * 20}px)` }}>{l.t}</div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- trazos a mano ----------
/** Línea temblorosa entre dos puntos (path SVG). */
const linea = (x1: number, y1: number, x2: number, y2: number, semilla: string, tiembla = 3) => {
  const n = 6;
  let d = `M${x1},${y1}`;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const j = i < n ? (random(`${semilla}${i}`) - 0.5) * tiembla * 2 : 0;
    d += ` L${x1 + (x2 - x1) * t + j},${y1 + (y2 - y1) * t + j}`;
  }
  return d;
};
/** Path que se dibuja de 0 a 1 (`k`). */
const Trazo: React.FC<{ d: string; k: number; color: string; ancho?: number }> = ({ d, k, color, ancho = 6 }) => (
  <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} fill="none" stroke={color} strokeWidth={ancho} strokeLinecap="round" strokeLinejoin="round" />
);
const Flecha: React.FC<{ x1: number; y: number; x2: number; k: number; color: string; s: string }> = ({ x1, y, x2, k, color, s }) => (
  <>
    <Trazo d={linea(x1, y, x2, y, s, 2)} k={k} color={color} />
    <Trazo d={`M${x2 - 18},${y - 14} L${x2},${y} L${x2 - 18},${y + 14}`} k={interpolate(k, [0.7, 1], [0, 1], clamp)} color={color} />
  </>
);

export type FilaPizarra = { a: string; b: string; en: number }; // en = frame (relativo a la escena) en que se dibuja
/** Pizarra: tablet blanca sobre la plancha de corte; cada fila «A → B» se dibuja a mano cuando se nombra. `tachar` cruza todo al final. */
export const Pizarra: React.FC<{ tema: Tema; filas: FilaPizarra[]; dur: number; titulo?: string; tachar?: number }> = ({ tema, filas, dur, titulo, tachar }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur, 8, 8);
  const tinta = "#1b1b1f";
  const W = 940, H = 110 + filas.length * 190;
  const entra = aparece(f, 0, 16);
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <FondoGrilla tema={tema} />
      <AbsoluteFill style={{ display: "grid", placeItems: "center" }}>
        <div style={{ transform: `translateY(${(1 - entra) * 60}px) rotate(-1.2deg) scale(${0.96 + 0.04 * entra})`, padding: 26, borderRadius: 46, background: "#26272c", boxShadow: "0 40px 80px rgba(0,0,0,.45), inset 0 0 0 3px #3a3b42" }}>
          <div style={{ width: W, height: H, borderRadius: 22, background: "linear-gradient(180deg,#fdfdfd,#eef3f2)", position: "relative", overflow: "hidden" }}>
            {titulo && <div style={{ position: "absolute", top: 26, width: "100%", textAlign: "center", fontFamily: MANO, fontSize: 64, color: tema.principal, opacity: aparece(f, 4, 14) }}>{titulo}</div>}
            <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
              {filas.map((r, i) => {
                const y = (titulo ? 150 : 70) + i * 190 + 48;
                const k = aparece(f, r.en, 18);
                return <Flecha key={i} x1={300} x2={410} y={y} k={k} color={tinta} s={`f${i}`} />;
              })}
              {tachar !== undefined && (<>
                <Trazo d={linea(60, 60, W - 60, H - 60, "t1", 6)} k={aparece(f, tachar, 12)} color={tema.principal} ancho={10} />
                <Trazo d={linea(W - 60, 60, 60, H - 60, "t2", 6)} k={aparece(f, tachar + 8, 12)} color={tema.principal} ancho={10} />
              </>)}
            </svg>
            {filas.map((r, i) => {
              const top = (titulo ? 150 : 70) + i * 190;
              const ka = aparece(f, r.en - 4, 10), kb = aparece(f, r.en + 12, 10);
              return (
                <React.Fragment key={i}>
                  <div style={{ position: "absolute", top, left: 30, width: 250, height: 96, display: "grid", placeItems: "center", fontFamily: MANO, fontSize: 66, color: tinta, border: `4px solid ${tinta}`, borderRadius: 14, clipPath: `inset(0 ${(1 - ka) * 100}% 0 0)` }}>{r.a}</div>
                  <div style={{ position: "absolute", top: top + 6, left: 430, right: 20, fontFamily: MANO, fontSize: 64, lineHeight: 0.95, color: tinta, clipPath: `inset(0 ${(1 - kb) * 100}% 0 0)` }}>{r.b}</div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- íconos ----------
export type Icono = "meta" | "personas" | "edificio" | "dinero" | "correo" | "anuncio" | "casa" | "chat";
const ICONOS: Record<Icono, (c: string) => React.ReactNode> = {
  meta: (c) => <path d="M50 50C38 30 28 24 20 24 10 24 6 38 6 50s4 26 14 26c8 0 18-6 30-26s22-26 30-26c10 0 14 14 14 26s-4 26-14 26c-8 0-18-6-30-26z" fill="none" stroke={c} strokeWidth={10} strokeLinejoin="round" />,
  personas: (c) => <g fill={c}><circle cx="50" cy="32" r="15" /><path d="M24 84c0-16 12-28 26-28s26 12 26 28z" /><circle cx="22" cy="40" r="10" /><circle cx="78" cy="40" r="10" /><path d="M4 80c0-12 8-20 18-20 4 0 7 1 10 3-6 5-9 11-10 17zM96 80c0-12-8-20-18-20-4 0-7 1-10 3 6 5 9 11 10 17z" /></g>,
  edificio: (c) => <g fill={c}><rect x="22" y="12" width="56" height="76" rx="4" /><g fill="#fff">{[0, 1, 2].map((r) => [0, 1].map((k) => <rect key={`${r}${k}`} x={32 + k * 22} y={22 + r * 18} width="14" height="10" rx="2" />))}<rect x="42" y="72" width="16" height="16" /></g></g>,
  dinero: (c) => <g><circle cx="50" cy="50" r="40" fill={c} /><text x="50" y="68" textAnchor="middle" fontSize="54" fontWeight="800" fill="#fff" fontFamily="Arial">$</text></g>,
  correo: (c) => <g fill="none" stroke={c} strokeWidth="8" strokeLinejoin="round"><rect x="12" y="24" width="76" height="54" rx="6" /><path d="M14 28l36 28 36-28" /></g>,
  anuncio: (c) => <g fill={c}><rect x="18" y="8" width="64" height="84" rx="10" /><rect x="26" y="18" width="48" height="40" rx="4" fill="#fff" /><path d="M44 30l14 8-14 8z" fill={c} /><rect x="26" y="66" width="48" height="7" rx="3" fill="#fff" /><rect x="26" y="78" width="30" height="7" rx="3" fill="#fff" /></g>,
  casa: (c) => <g fill={c}><path d="M50 10L8 46h12v42h60V46h12z" /><rect x="42" y="62" width="16" height="26" fill="#fff" /></g>,
  chat: (c) => <g fill={c}><path d="M12 16h76v52H40L22 84V68H12z" /><g fill="#fff"><circle cx="34" cy="42" r="6" /><circle cx="50" cy="42" r="6" /><circle cx="66" cy="42" r="6" /></g></g>,
};
const Tile: React.FC<{ tema: Tema; icono: Icono; tam: number; k: number }> = ({ tema, icono, tam, k }) => (
  <div style={{ width: tam, height: tam, borderRadius: tam * 0.22, background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 14px 34px rgba(0,0,0,.35)", transform: `scale(${0.6 + 0.4 * k})`, opacity: k }}>
    <svg viewBox="0 0 100 100" width={tam * 0.62} height={tam * 0.62}>{ICONOS[icono](tema.principal)}</svg>
  </div>
);
const Rotulo: React.FC<{ tema: Tema; t: string; k: number; tam?: number }> = ({ tema, t, k, tam = 46 }) => (
  <div style={{ fontFamily: fuente(tema.fuenteSubtitulo), fontWeight: 800, fontSize: tam, color: "#fff", textTransform: "uppercase", background: "rgba(0,0,0,.35)", padding: "4px 18px 6px", borderRadius: 12, opacity: k, transform: `translateY(${(1 - k) * 12}px)`, whiteSpace: "nowrap" }}>{t}</div>
);

export type HijoArbol = { icono: Icono; rotulo: string; en: number };
/** Árbol de íconos sobre la plancha de corte: un ícono arriba (la plataforma, el anuncio) y sus ramas, que aparecen cuando se nombran. */
export const Arbol: React.FC<{ tema: Tema; raiz: { icono: Icono; rotulo?: string }; hijos: HijoArbol[]; dur: number }> = ({ tema, raiz, hijos, dur }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur, 8, 8);
  const kr = aparece(f, 0, 14);
  const n = hijos.length;
  const xs = hijos.map((_, i) => (n === 1 ? 540 : 200 + (680 * i) / (n - 1)));
  const yR = 620, yH = 1120;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <FondoGrilla tema={tema} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {hijos.map((h, i) => {
          const k = aparece(f, h.en - 6, 14);
          return <Trazo key={i} d={`M540,${yR + 170} L540,${yR + 240} L${xs[i]},${yR + 240} L${xs[i]},${yH - 120}`} k={k} color="#fff" ancho={8} />;
        })}
      </svg>
      <div style={{ position: "absolute", top: yR - 150, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <Tile tema={tema} icono={raiz.icono} tam={300} k={kr} />
        {raiz.rotulo && <Rotulo tema={tema} t={raiz.rotulo} k={aparece(f, 6, 12)} />}
      </div>
      {hijos.map((h, i) => {
        const k = aparece(f, h.en, 14);
        return (
          <div key={i} style={{ position: "absolute", top: yH - 110, left: xs[i] - 170, width: 340, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Tile tema={tema} icono={h.icono} tam={200} k={k} />
            <Rotulo tema={tema} t={h.rotulo} k={k} tam={40} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Placa degradé (manchas de color de la marca que se mueven, muy difuminadas) con una lista que se escribe ítem por ítem y estrellitas a mano. */
export const PlacaDegrade: React.FC<{ tema: Tema; items: { t: string; en: number }[]; dur: number; tam?: number; lista?: boolean }> = ({ tema, items, dur, tam = 96, lista }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur, 9, 8);
  const mover = (i: number) => `${50 + 18 * Math.sin(f / 45 + i * 2)}% ${50 + 16 * Math.cos(f / 52 + i)}%`;
  const ultimo = Math.max(...items.map((x) => x.en));
  const kE = aparece(f, ultimo + 10, 14);
  const Estrella: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
    <svg width={120} height={120} style={{ position: "absolute", left: x, top: y, transform: `rotate(${r + f * 0.6}deg)` }}>
      <Trazo d="M60,10 L72,48 L110,50 L78,72 L90,110 L60,86 L30,110 L42,72 L10,50 L48,48 Z" k={kE} color="#fff" ancho={5} />
    </svg>
  );
  return (
    <AbsoluteFill style={{ opacity: op, background: tema.fondo, overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: "blur(90px)" }}>
        <div style={{ position: "absolute", inset: -200, background: `radial-gradient(circle at ${mover(0)}, ${tema.principal} 0%, transparent 45%), radial-gradient(circle at ${mover(1)}, ${tema.brillo} 0%, transparent 55%), radial-gradient(circle at ${mover(2)}, ${aclarar(tema.principal, 0.35)} 0%, transparent 35%)` }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 110px", gap: 26 }}>
        {items.map((it, i) => {
          const k = aparece(f, it.en, 12);
          return <div key={i} style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: Math.max(pesoTitulo(tema.fuenteTitulo), 800), fontSize: tam, lineHeight: 1, color: "#fff", textTransform: "uppercase", letterSpacing: -1,
            opacity: k, filter: `blur(${(1 - k) * 8}px)`, transform: `translateX(${(1 - k) * -30}px)`, textShadow: "0 6px 24px rgba(0,0,0,.35)" }}>{lista ? "– " : ""}{it.t}</div>;
        })}
      </AbsoluteFill>
      <Estrella x={90} y={560} r={-12} />
      <Estrella x={850} y={1260} r={20} />
    </AbsoluteFill>
  );
};

/** Garabatos de energía: rayos blancos dibujados a mano alrededor de la persona (no tapan la cara). Tiemblan como animación cuadro a cuadro. */
export const Garabatos: React.FC<{ dur: number; cx?: number; cy: number }> = ({ dur, cx = 540, cy }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur, 6, 8);
  const cuadro = Math.floor(f / 3); // «boil»: el dibujo cambia apenas cada 3 frames
  const rayos = 12;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <svg width={1080} height={1920}>
        {Array.from({ length: rayos }, (_, i) => {
          const ang = (i / rayos) * Math.PI * 2 + 0.2;
          const r0 = 380, r1 = 620 + random(`l${i}`) * 260;
          let d = `M${cx + Math.cos(ang) * r0},${cy + Math.sin(ang) * r0 * 1.25}`;
          for (let s = 1; s <= 6; s++) {
            const r = r0 + ((r1 - r0) * s) / 6;
            const zig = (s % 2 ? 1 : -1) * (14 + random(`z${i}${s}${cuadro}`) * 18);
            d += ` L${cx + Math.cos(ang) * r - Math.sin(ang) * zig},${cy + (Math.sin(ang) * r + Math.cos(ang) * zig) * 1.25}`;
          }
          return <Trazo key={i} d={d} k={aparece(f, i % 4, 10)} color="#fff" ancho={5} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Tres flechas a mano hacia abajo, una tras otra, para el llamado a la acción («dale clic acá abajo»). */
export const FlechasCTA: React.FC<{ dur: number; y: number }> = ({ dur, y }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur, 6, 8);
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <svg width={1080} height={1920}>
        {[-1, 0, 1].map((i) => {
          const x = 540 + i * 150;
          const k = aparece(f, (i + 1) * 5, 10);
          const b = 10 * Math.sin((f - (i + 1) * 5) / 5);
          return (
            <g key={i} transform={`translate(0 ${b})`}>
              <Trazo d={`M${x - 30},${y} L${x + 30},${y} L${x + 30},${y + 50} L${x + 60},${y + 50} L${x},${y + 110} L${x - 60},${y + 50} L${x - 30},${y + 50} Z`} k={k} color="#fff" ancho={7} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Destello de luz con los colores de la marca, solo para tapar la entrada y la salida de una placa (dura ~0,4 s). */
export const Destello: React.FC<{ tema: Tema; dur: number }> = ({ tema, dur }) => {
  const f = useCurrentFrame();
  const op = interpolate(f, [0, dur / 2, dur], [0, 0.9, 0], { ...clamp, easing: SUAVE });
  return <AbsoluteFill style={{ opacity: op, background: `radial-gradient(ellipse 80% 60% at 50% 40%, ${aclarar(tema.claro, 0.4)} 0%, ${tema.principal} 55%, ${tema.brillo} 100%)` }} />;
};
