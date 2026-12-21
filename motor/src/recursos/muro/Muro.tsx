import React from "react";
import { Easing, Img, interpolate, staticFile } from "remotion";
import { Marca } from "../marca";
import { clamp, frena, fuenteDe, pop, suave, useT } from "../piezas";

// RECURSO "tarjeta-a-muro" (referencia: 1:06-1:10, "Content engine" → muro del curso).
// Unas tarjetas destacadas entran de a una (cada una con su etiqueta); después la cámara se aleja y resultan ser
// casilleros de un muro grande de material REAL del cliente (portadas de reels, anuncios, paneles).
// Variante "pesar": al final el muro se inclina y cae hacia la cámara (lo que hacés te pesa).

export type Destacada = { img: string; etiqueta: string; t: number; col: number; contener?: boolean };
export type MuroProps = {
  marca: Marca;
  imagenes: string[];          // rutas en public/ para el resto del muro
  destacadas: Destacada[];     // col: -1, 0, 1 (posición en la fila central)
  revelar: number;             // t en que el muro aparece y la cámara empieza a alejarse
  alejarHasta: number;         // t en que termina de alejarse
  pesar?: number;              // t del golpe (el muro cae)
  cy?: number;                 // centro vertical en pantalla
};

const TW = 300, TH = 533, GX = 26, GY = 26;
const COLS = 7, FILAS = 7;
const PX = TW + GX, PY = TH + GY;

const Tile: React.FC<{ m: Marca; img: string; etiqueta?: string; contener?: boolean; brillo?: number }> = ({ m, img, etiqueta, contener, brillo = 0 }) => (
  <div style={{ width: TW, height: TH, borderRadius: 18, overflow: "hidden", position: "relative", background: m.superficie,
    border: `1.5px solid ${etiqueta ? m.principal : "#ffffff18"}`,
    boxShadow: etiqueta ? `0 0 ${30 + 40 * brillo}px ${m.principal}${brillo > 0.5 ? "AA" : "66"}` : "0 10px 30px #00000080" }}>
    <Img src={staticFile(img)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: contener ? "contain" : "cover",
      background: contener ? "#f4f5f7" : undefined }} />
    {etiqueta ? (
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, display: "flex", alignItems: "flex-end", padding: "0 20px 22px",
        background: `linear-gradient(180deg, transparent, ${m.fondo}EE 55%)`, fontFamily: fuenteDe(m), fontSize: 31, fontWeight: 700,
        color: m.texto, letterSpacing: -0.6, lineHeight: 1.05 }}>{etiqueta}</div>
    ) : null}
  </div>
);

export const Muro: React.FC<MuroProps> = (p) => {
  const t = useT();
  const m = p.marca;
  const cy = p.cy ?? 900;
  const GRANDE = 1.85;

  // --- fase 1: tarjetas destacadas en pantalla (antes del muro) ---
  const orden = [...p.destacadas].sort((a, b) => a.t - b.t);
  const muroOp = interpolate(t, [p.revelar, p.revelar + 0.25], [0, 1], clamp);

  // --- fase 2: el muro (las destacadas quedan en la fila central) ---
  const k = interpolate(t, [p.revelar + 0.1, p.alejarHasta], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) });
  const caida = p.pesar !== undefined ? interpolate(t, [p.pesar - 0.05, p.pesar + 0.32], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) }) : 0;
  const rebote = p.pesar !== undefined && t > p.pesar + 0.27 ? Math.exp(-(t - p.pesar - 0.27) * 9) * Math.sin((t - p.pesar - 0.27) * 34) : 0;
  const deriva = interpolate(t, [p.revelar, p.revelar + 6], [0, 1]);
  const escala = interpolate(k, [0, 1], [1, 0.56]) + 0.34 * caida;
  const rotX = interpolate(k, [0, 1], [0, 30]) - 46 * caida + 2.5 * rebote; // se vuelca hacia la cámara
  const rotZ = interpolate(k, [0, 1], [0, -9]) - 2 * caida;
  const dy = 150 * caida + 30 * rebote - 40 * deriva * (1 - caida);

  const resto = p.imagenes;
  let n = 0;
  const celdas: React.ReactNode[] = [];
  for (let f = 0; f < FILAS; f++) {
    for (let c = 0; c < COLS; c++) {
      const dc = c - Math.floor(COLS / 2), df = f - Math.floor(FILAS / 2);
      const dest = df === 0 ? p.destacadas.find((d) => d.col === dc) : undefined;
      const dist = Math.hypot(dc, df);
      const op = dest ? 1 : interpolate(t, [p.revelar + 0.05 * dist, p.revelar + 0.05 * dist + 0.4], [0, 1], clamp);
      const img = dest ? dest.img : resto[n++ % resto.length];
      celdas.push(
        <div key={`${f}-${c}`} style={{ position: "absolute", left: dc * PX - TW / 2, top: df * PY - TH / 2, opacity: op * (dest ? 1 : 0.8) }}>
          <Tile m={m} img={img} etiqueta={dest?.etiqueta} contener={dest?.contener} brillo={dest ? caida : 0} />
        </div>,
      );
    }
  }

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/* muro en 3D */}
      <div style={{ position: "absolute", left: 540, top: cy, perspective: 1500, perspectiveOrigin: "0px 0px", opacity: muroOp }}>
        <div style={{ position: "absolute", transformStyle: "preserve-3d",
          transform: `translateY(${dy}px) rotateX(${rotX}deg) rotateZ(${rotZ}deg) scale(${escala})` }}>
          {celdas}
        </div>
      </div>
      {/* oscurece al caer: el muro "pesa" */}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${m.fondo} 0%, ${m.fondo}00 38%, ${m.fondo}00 70%, ${m.fondo}CC 100%)`, opacity: muroOp }} />
      <div style={{ position: "absolute", inset: 0, background: m.fondo, opacity: 0.35 * caida }} />

      {/* tarjetas destacadas antes de que aparezca el muro */}
      {t < p.revelar + 0.3 ? orden.map((d, i) => {
        const sig = orden[i + 1];
        const e = interpolate(t, [d.t, d.t + 0.45], [0, 1], { ...clamp, easing: frena });
        const s = interpolate(t, [d.t, d.t + 0.4], [0.86, 1], { ...clamp, easing: pop });
        // cuando entra la siguiente (o se revela el muro), va a su casillero de la fila central
        const ir = interpolate(t, [sig ? sig.t - 0.05 : p.revelar - 0.35, (sig ? sig.t - 0.05 : p.revelar - 0.35) + 0.5], [0, 1], { ...clamp, easing: suave });
        const x = 540 + interpolate(ir, [0, 1], [0, d.col * PX]);
        const esc = interpolate(ir, [0, 1], [GRANDE, 1]) * s;
        const sale = interpolate(t, [p.revelar + 0.15, p.revelar + 0.3], [1, 0], clamp);
        return (
          <div key={i} style={{ position: "absolute", left: x - TW / 2, top: cy - TH / 2, transform: `scale(${esc})`, opacity: e * sale,
            filter: `blur(${(1 - e) * 12}px)`, zIndex: 10 + i }}>
            <Tile m={m} img={d.img} etiqueta={d.etiqueta} contener={d.contener} brillo={1 - ir} />
          </div>
        );
      }) : null}
    </div>
  );
};
