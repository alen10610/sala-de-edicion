import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, random, useVideoConfig } from "remotion";
import { loadFont as cargarMono } from "@remotion/google-fonts/IBMPlexMono";
import { clamp, frena, suave, useT } from "../piezas";

// RECURSO "osciloscopio" (referencia: Estilos2.mp4, /oscilloscope "IN SYNC").
// Pantalla de osciloscopio en modo "rollo": la señal entra por la derecha y se desplaza a la izquierda, con trazo de
// fósforo que brilla en la punta y se apaga atrás. Hasta 2 canales, cada uno con su señal:
//  - "onda": senoidal pareja (algo estable, duradero)
//  - "picos": línea casi plana con picos que suben rápido, se caen y dejan un bajón (algo intenso y corto)
// Etiquetas que viajan pegadas a un pico, cursores de medición con texto y lecturas chicas abajo.
// Todo se maneja con datos; los tiempos son relativos al inicio del bloque.

export type Pico = { t: number; alto?: number; etiqueta?: string };
export type Canal = {
  nombre: string;              // "DOPAMINA"
  color: string;               // color del fósforo
  y: number;                   // línea base en px
  encender: number;            // t en que aparece el canal
  apagar?: number;             // t en que la señal se aplana
  senal: { tipo: "onda"; amplitud: number; periodo: number } | { tipo: "picos"; picos: Pico[]; alto: number };
};
export type Cursor = { t: number; textos: { t: number; texto: string }[]; desde: number; hasta: number; canal: number };
export type OsciloscopioProps = {
  canales: Canal[];
  cursores?: Cursor[];
  lecturas?: string;           // texto chico de abajo
  encender?: number;           // t del encendido de la pantalla
  velocidad?: number;          // px por segundo del desplazamiento
  fondo?: string;
};

const W = 1080, H = 1920, DIV = 108;
const CABEZA = W - 90; // donde escribe el haz

const valor = (c: Canal, tau: number) => {
  if (tau < c.encender) return 0;
  const apagado = c.apagar !== undefined ? interpolate(tau, [c.apagar, c.apagar + 0.5], [1, 0], { ...clamp, easing: suave }) : 1;
  const ruido = (random(`r${Math.floor(tau * 40)}${c.nombre}`) - 0.5) * 3;
  const ent = interpolate(tau, [c.encender, c.encender + 0.6], [0, 1], { ...clamp, easing: suave });
  if (c.senal.tipo === "onda") {
    return (c.senal.amplitud * Math.sin((2 * Math.PI * (tau - c.encender)) / c.senal.periodo) * ent + ruido) * apagado;
  }
  let v = 0;
  for (const p of c.senal.picos) {
    const d = tau - p.t, A = (p.alto ?? 1) * c.senal.alto;
    if (d < -0.08 || d > 1.6) continue;
    if (d < 0) v += A * Math.pow(1 + d / 0.08, 3);               // sube rapidísimo
    else v += A * Math.exp(-d / 0.16) - A * 0.28 * Math.sin(Math.min(1, d / 1.2) * Math.PI) * Math.min(1, d / 0.25); // cae y deja un bajón
  }
  return (v + ruido) * apagado;
};

export const Osciloscopio: React.FC<OsciloscopioProps> = (p) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const mono = useMemo(() => cargarMono("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily, []);
  const vel = p.velocidad ?? 260;
  const enc = p.encender ?? 0;
  const pantalla = interpolate(t, [enc, enc + 0.5], [0, 1], { ...clamp, easing: frena });
  const grilla = interpolate(t, [enc + 0.1, enc + 0.8], [0, 1], { ...clamp, easing: suave });
  const fondo = p.fondo ?? "#030805";

  // trazo de cada canal: x de 0 a la cabeza; tau = tiempo que representa ese x
  const trazos = p.canales.map((c, ci) => {
    const pts: string[] = [];
    for (let x = 0; x <= CABEZA; x += 4) {
      const tau = t - (CABEZA - x) / vel;
      if (tau < enc) continue;
      pts.push(`${x.toFixed(1)},${(c.y - valor(c, tau)).toFixed(1)}`);
    }
    const yCabeza = c.y - valor(c, t);
    const visible = interpolate(t, [c.encender - 0.3, c.encender], [0.25, 1], clamp);
    return { c, ci, d: pts.length ? `M ${pts.join(" L ")}` : "", yCabeza, visible };
  });

  return (
    <AbsoluteFill style={{ background: fondo, opacity: pantalla }}>
      {/* resplandor verde de la pantalla */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 55% at 50% 50%, rgba(57,255,156,0.07) 0%, rgba(0,0,0,0) 70%)" }} />
      {/* grilla: se abre desde el centro al encender */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: grilla }}>
        {Array.from({ length: Math.floor(W / DIV) + 1 }, (_, i) => i * DIV).map((x) => (
          <line key={`v${x}`} x1={x} x2={x} y1={H / 2 - (H / 2) * grilla} y2={H / 2 + (H / 2) * grilla} stroke="#1f4a33" strokeWidth={1.2} opacity={0.55} />
        ))}
        {Array.from({ length: Math.floor(H / DIV) + 1 }, (_, i) => i * DIV).map((y) => (
          <line key={`h${y}`} y1={y} y2={y} x1={W / 2 - (W / 2) * grilla} x2={W / 2 + (W / 2) * grilla} stroke="#1f4a33" strokeWidth={1.2} opacity={0.55} />
        ))}
        {/* ejes con marcas, como en un osciloscopio real */}
        {p.canales.map((c) => (
          <g key={`eje${c.nombre}`} opacity={0.8}>
            <line x1={0} x2={W} y1={c.y} y2={c.y} stroke="#2f6b4a" strokeWidth={1.4} />
            {Array.from({ length: Math.floor(W / (DIV / 5)) }, (_, i) => i * (DIV / 5)).map((x) => (
              <line key={x} x1={x} x2={x} y1={c.y - 6} y2={c.y + 6} stroke="#2f6b4a" strokeWidth={1.2} />
            ))}
          </g>
        ))}
      </svg>

      {/* trazos con fósforo: brillan en la punta y se apagan hacia atrás */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          {trazos.map(({ c, ci }) => (
            <linearGradient key={ci} id={`persist${ci}`} gradientUnits="userSpaceOnUse" x1={0} x2={CABEZA} y1={0} y2={0}>
              <stop offset="0" stopColor={c.color} stopOpacity={0.05} />
              <stop offset="0.55" stopColor={c.color} stopOpacity={0.55} />
              <stop offset="1" stopColor={c.color} stopOpacity={1} />
            </linearGradient>
          ))}
          <filter id="fosforo" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="fosforo2" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
        </defs>
        {trazos.map(({ c, ci, d, yCabeza, visible }) => d && (
          <g key={ci} opacity={visible}>
            <path d={d} fill="none" stroke={`url(#persist${ci})`} strokeWidth={14} filter="url(#fosforo2)" opacity={0.7} />
            <path d={d} fill="none" stroke={`url(#persist${ci})`} strokeWidth={7} filter="url(#fosforo)" />
            <path d={d} fill="none" stroke={`url(#persist${ci})`} strokeWidth={2.6} strokeLinejoin="round" />
            {/* punta del haz */}
            <circle cx={CABEZA} cy={yCabeza} r={16} fill={c.color} opacity={0.35} filter="url(#fosforo)" />
            <circle cx={CABEZA} cy={yCabeza} r={4.5} fill="#F4FFF8" />
          </g>
        ))}
      </svg>

      {/* nombre de cada canal (se tipea al encender) */}
      {p.canales.map((c) => {
        const txt = `CH${p.canales.indexOf(c) + 1} · ${c.nombre}`;
        const n = Math.floor(interpolate(t, [c.encender, c.encender + 0.5], [0, txt.length], clamp));
        return (
          <div key={`n${c.nombre}`} style={{ position: "absolute", left: 60, top: c.y - 250, fontFamily: mono, fontSize: 34, fontWeight: 600,
            letterSpacing: 2, color: c.color, textShadow: `0 0 14px ${c.color}AA`, opacity: t >= c.encender ? 1 : 0 }}>
            {txt.slice(0, n)}{n < txt.length && Math.floor(t * fps / 6) % 2 === 0 ? "▮" : ""}
          </div>
        );
      })}

      {/* etiquetas pegadas a un pico: viajan con la señal */}
      {p.canales.map((c, ci) => c.senal.tipo === "picos" ? c.senal.picos.filter((k) => k.etiqueta && t >= k.t).map((k) => {
        const x = CABEZA - (t - k.t) * vel;
        if (x < -200) return null;
        const yPico = c.y - (k.alto ?? 1) * (c.senal as { alto: number }).alto;
        const ap = interpolate(t, [k.t, k.t + 0.25], [0, 1], { ...clamp, easing: frena });
        return (
          // cerca del borde derecho la etiqueta se cuelga hacia la izquierda para no cortarse
          <div key={`${ci}${k.t}`} style={{ position: "absolute", left: x, top: yPico - 86, opacity: ap,
            transform: `translateX(${x > W * 0.55 ? "calc(-100% + 9px)" : "-9px"}) translateY(${(1 - ap) * 12}px)`,
            display: "flex", flexDirection: "column", alignItems: x > W * 0.55 ? "flex-end" : "flex-start" }}>
            <div style={{ fontFamily: mono, fontSize: 30, fontWeight: 500, color: "#0A0F0B", background: c.color, padding: "4px 12px", borderRadius: 4,
              whiteSpace: "nowrap", boxShadow: `0 0 18px ${c.color}88` }}>{k.etiqueta}</div>
            <div style={{ width: 2, height: 44, background: c.color, margin: "0 8px", opacity: 0.8 }} />
          </div>
        );
      }) : null)}

      {/* cursores de medición */}
      {(p.cursores ?? []).map((cu, i) => {
        if (t < cu.t) return null;
        const c = p.canales[cu.canal];
        const k = interpolate(t, [cu.t, cu.t + 0.45], [0, 1], { ...clamp, easing: frena });
        const a = cu.desde + (1 - k) * (cu.hasta - cu.desde) / 2, b = cu.hasta - (1 - k) * (cu.hasta - cu.desde) / 2;
        const texto = [...cu.textos].reverse().find((x) => t >= x.t);
        const tk = texto ? interpolate(t, [texto.t, texto.t + 0.3], [0, 1], { ...clamp, easing: frena }) : 0;
        return (
          <div key={i}>
            <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
              {[a, b].map((x) => <line key={x} x1={x} x2={x} y1={c.y - 190} y2={c.y + 190} stroke={c.color} strokeWidth={2} strokeDasharray="10 9" opacity={0.75} />)}
              <line x1={a} x2={b} y1={c.y + 170} y2={c.y + 170} stroke={c.color} strokeWidth={2} opacity={0.75} />
              <path d={`M ${a + 14} ${c.y + 160} L ${a} ${c.y + 170} L ${a + 14} ${c.y + 180} M ${b - 14} ${c.y + 160} L ${b} ${c.y + 170} L ${b - 14} ${c.y + 180}`} fill="none" stroke={c.color} strokeWidth={2} />
            </svg>
            {texto ? (
              <div style={{ position: "absolute", left: a, width: b - a, top: c.y + 196, textAlign: "center", fontFamily: mono, fontSize: 34, fontWeight: 600,
                letterSpacing: 2, color: c.color, textShadow: `0 0 14px ${c.color}AA`, opacity: tk, filter: `blur(${(1 - tk) * 6}px)` }}>
                Δt · {texto.texto}
              </div>
            ) : null}
          </div>
        );
      })}

      {/* lecturas de abajo */}
      {p.lecturas ? (
        <div style={{ position: "absolute", left: 60, right: 60, bottom: 120, fontFamily: mono, fontSize: 24, color: "#5fae84", letterSpacing: 1.5,
          display: "flex", justifyContent: "space-between", opacity: grilla * 0.85 }}>
          {p.lecturas.split("|").map((s) => <span key={s}>{s.trim()}</span>)}
        </div>
      ) : null}

      {/* líneas de barrido y viñeta del tubo */}
      <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 1px, transparent 2px, transparent 4px)", opacity: 0.5 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 75% at 50% 50%, transparent 55%, rgba(0,0,0,0.75) 100%)" }} />
    </AbsoluteFill>
  );
};
