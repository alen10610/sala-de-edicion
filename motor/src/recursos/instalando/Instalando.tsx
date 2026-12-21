import React from "react";
import { Easing, interpolate } from "remotion";
import { Marca } from "../marca";
import { Vidrio, clamp, degradeTexto, frena, fuenteDe, pop, suave, useT } from "../piezas";

// RECURSO "instalando" (referencia: 1:03-1:06, "Installing 0% → 100% ✓ Installed").
// Ventana de app de vidrio con título, porcentaje grande, estado y barra. Sirve para "instalar" cualquier cosa del
// guion (un método, un modo, una etapa) o, con color de error, para mostrar algo que se instala mal.

export type InstalandoProps = {
  marca: Marca;
  titulo: string;           // "Modo supervivencia"
  estado: string;           // "Superando…"
  estadoFinal: string;      // "Superado"
  entrar: number;
  progreso: [number, number]; // t0, t1 (0 → 100 %)
  listo: number;            // t en que cambia a estado final con tilde
  subir?: { t: number; y: number; escala: number };
  y?: number;               // centro vertical inicial (px)
  error?: boolean;          // barra y número en color de error
};

export const Instalando: React.FC<InstalandoProps> = (p) => {
  const t = useT();
  const m = p.marca;
  const ent = interpolate(t, [p.entrar, p.entrar + 0.5], [0, 1], { ...clamp, easing: frena });
  const pct = interpolate(t, [p.progreso[0], p.progreso[1]], [0, 100], { ...clamp, easing: Easing.bezier(0.55, 0, 0.35, 1) });
  const ok = interpolate(t, [p.listo, p.listo + 0.3], [0, 1], { ...clamp, easing: pop });
  const k = p.subir ? interpolate(t, [p.subir.t, p.subir.t + 0.5], [0, 1], { ...clamp, easing: suave }) : 0;
  const y = interpolate(k, [0, 1], [p.y ?? 820, p.subir?.y ?? 820]) + (1 - ent) * 60;
  const esc = interpolate(k, [0, 1], [1, p.subir?.escala ?? 1]) * interpolate(ent, [0, 1], [0.94, 1]);
  const W = 860, H = 400;
  const colorBarra = p.error ? `linear-gradient(90deg, ${m.error}, ${m.error})` : `linear-gradient(90deg, ${m.principal}, ${m.secundario})`;
  const brillo = 0.45 + 0.6 * interpolate(t, [p.listo, p.listo + 0.15, p.listo + 0.9], [0, 1, 0.3], clamp);

  return (
    <div style={{ position: "absolute", left: 540 - W / 2, top: y - H / 2, width: W, height: H, opacity: ent,
      filter: `blur(${(1 - ent) * 12}px)`, transform: `scale(${esc})`, fontFamily: fuenteDe(m) }}>
      <Vidrio m={m} radio={30} brillo={brillo} style={{ width: "100%", height: "100%" }}>
        {/* barra de ventana */}
        <div style={{ position: "absolute", left: 28, top: 22, display: "flex", gap: 10 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ width: 13, height: 13, borderRadius: 7, background: "#ffffff22" }} />)}
        </div>
        {/* columna lateral */}
        <div style={{ position: "absolute", left: 28, top: 64, bottom: 28, width: 150, borderRadius: 16, background: "#ffffff07", padding: "22px 18px" }}>
          {[0.8, 0.6, 0.7, 0.5, 0.65].map((w, i) => <div key={i} style={{ height: 10, width: `${w * 100}%`, borderRadius: 5, background: "#ffffff14", marginBottom: 20 }} />)}
        </div>
        {/* panel principal */}
        <div style={{ position: "absolute", left: 202, right: 28, top: 64, bottom: 28, borderRadius: 18, background: "#ffffff06", border: "1px solid #ffffff10", padding: "26px 34px" }}>
          <div style={{ fontSize: 34, fontWeight: 600, color: m.texto, opacity: 0.85, letterSpacing: -0.6 }}>{p.titulo}</div>
          <div style={{ marginTop: 4, fontSize: 118, fontWeight: 800, letterSpacing: -4, lineHeight: 1.08, fontVariantNumeric: "tabular-nums",
            ...(p.error ? { color: m.error } : degradeTexto(m)) }}>{Math.round(pct)}%</div>
          <div style={{ position: "relative", height: 38, marginTop: 2 }}>
            <div style={{ position: "absolute", left: 0, top: 0, fontSize: 28, fontWeight: 500, color: m.texto, opacity: 0.55 * (1 - ok) }}>{p.estado}</div>
            <div style={{ position: "absolute", left: 0, top: 0, display: "flex", alignItems: "center", gap: 12, opacity: ok,
              transform: `translateY(${(1 - ok) * 10}px)`, fontSize: 28, fontWeight: 600, color: m.texto }}>
              <div style={{ width: 32, height: 32, borderRadius: 16, background: p.error ? m.error : `linear-gradient(135deg, ${m.principal}, ${m.secundario})`,
                display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${ok})` }}>
                <svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              {p.estadoFinal}
            </div>
          </div>
          <div style={{ position: "absolute", left: 34, right: 34, bottom: 28, height: 8, borderRadius: 4, background: "#ffffff12", overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", borderRadius: 4, background: colorBarra, boxShadow: `0 0 18px ${p.error ? m.error : m.principal}` }} />
          </div>
        </div>
      </Vidrio>
    </div>
  );
};
