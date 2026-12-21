import React from "react";
import { interpolate } from "remotion";
import { Marca, mezclar } from "../marca";
import { clamp, degradeTexto, frena, fuenteDe, miles, pop, suave, useT } from "../piezas";

// RECURSO "anillo-contador" (referencia: 0:55-0:58, "30 MIN").
// Un anillo que se llena mientras cuenta un número; al completarse brilla; después se achica a un distintivo
// que puede quedar en pantalla durante las escenas siguientes (continuidad).

export type AnilloContadorProps = {
  marca: Marca;
  prefijo?: string;            // "US$ "
  unidad: string;              // texto chico debajo del número ("POR MES", "MIN")
  meta: number;                // valor con el que el anillo queda lleno
  pasos: [number, number][];   // [t, valor]: el número pasa por estos valores (cuenta con frenada entre cada uno)
  entrar: number;              // t en que aparece
  completo?: number;           // t del destello al completarse
  achicar?: { t: number; x: number; y: number; escala: number }; // a dónde va como distintivo (px del centro)
  x?: number; y?: number;      // centro inicial (px)
  tam?: number;                // diámetro (px)
};

export const AnilloContador: React.FC<AnilloContadorProps> = (p) => {
  const t = useT();
  const m = p.marca;
  const tam = p.tam ?? 440;
  const ancho = tam * 0.045;
  const r = tam / 2 - ancho;
  const C = 2 * Math.PI * r;

  // valor: tramos entre pasos, cada tramo con frenada
  let valor = p.pasos[0]?.[1] ?? 0;
  for (let i = 1; i < p.pasos.length; i++) {
    const [t0, v0] = p.pasos[i - 1];
    const [t1, v1] = p.pasos[i];
    if (t >= t0) valor = interpolate(t, [t0, t1], [v0, v1], { ...clamp, easing: frena });
  }
  const frac = Math.min(1, valor / p.meta);
  const ent = interpolate(t, [p.entrar, p.entrar + 0.45], [0, 1], { ...clamp, easing: frena });
  const destello = p.completo !== undefined ? interpolate(t, [p.completo, p.completo + 0.12, p.completo + 0.9], [0, 1, 0.35], clamp) : 0;
  const lleno = p.completo !== undefined ? interpolate(t, [p.completo, p.completo + 0.2], [0, 1], clamp) : 0;

  const a = p.achicar;
  const k = a ? interpolate(t, [a.t, a.t + 0.55], [0, 1], { ...clamp, easing: suave }) : 0;
  const x = interpolate(k, [0, 1], [p.x ?? 540, a?.x ?? 540]);
  const y = interpolate(k, [0, 1], [p.y ?? 820, a?.y ?? 820]);
  const esc = interpolate(k, [0, 1], [1, a?.escala ?? 1]) * interpolate(ent, [0, 1], [0.88, 1]);
  const latido = p.completo !== undefined && t > p.completo ? 1 + 0.05 * Math.exp(-(t - p.completo) * 7) * Math.sin((t - p.completo) * 30) : 1;

  // punto de luz en la punta del trazo
  const ang = -Math.PI / 2 + frac * 2 * Math.PI;
  const px = tam / 2 + r * Math.cos(ang);
  const py = tam / 2 + r * Math.sin(ang);
  const id = "anillo-grad";

  return (
    <div style={{ position: "absolute", left: x - tam / 2, top: y - tam / 2, width: tam, height: tam, opacity: ent,
      filter: `blur(${(1 - ent) * 10}px)`, transform: `scale(${esc * latido})` }}>
      {/* halo */}
      <div style={{ position: "absolute", inset: -tam * 0.35, borderRadius: "50%",
        background: `radial-gradient(circle, ${m.principal}${Math.round(0x22 + 0x44 * (destello + 0.4 * lleno)).toString(16)} 0%, transparent 62%)` }} />
      <svg width={tam} height={tam} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={m.principal} />
            <stop offset="100%" stopColor={m.secundario} />
          </linearGradient>
          <filter id="anillo-brillo" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={6 + 10 * destello} result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {/* pista */}
        <circle cx={tam / 2} cy={tam / 2} r={r} fill={mezclar(m.fondo, "#000000", 0.2)} stroke={mezclar(m.superficie, "#ffffff", 0.06)} strokeWidth={ancho} />
        {/* trazo que se llena */}
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={ancho} strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} filter="url(#anillo-brillo)"
          opacity={frac > 0.002 ? 1 : 0} />
        {frac > 0.01 && frac < 0.999 ? <circle cx={px} cy={py} r={ancho * 0.75} fill="#ffffff" filter="url(#anillo-brillo)" /> : null}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: fuenteDe(m) }}>
        <div style={{ fontSize: tam * 0.2, fontWeight: 800, letterSpacing: -tam * 0.008, color: m.texto, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
          {p.prefijo ? <span style={{ fontSize: tam * 0.1, fontWeight: 700, marginRight: tam * 0.012, verticalAlign: "top", position: "relative", top: tam * 0.02, ...degradeTexto(m) }}>{p.prefijo.trim()}</span> : null}
          {miles(valor)}
        </div>
        <div style={{ marginTop: tam * 0.03, fontSize: tam * 0.055, fontWeight: 600, letterSpacing: tam * 0.006, color: m.texto, opacity: 0.55 }}>{p.unidad}</div>
      </div>
      {/* pop del completo */}
      {p.completo !== undefined ? (
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `3px solid ${m.secundario}`,
          opacity: interpolate(t, [p.completo, p.completo + 0.6], [0.8, 0], clamp),
          transform: `scale(${interpolate(t, [p.completo, p.completo + 0.6], [1, 1.35], { ...clamp, easing: pop })})` }} />
      ) : null}
    </div>
  );
};
