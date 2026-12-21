import React from "react";
import { interpolate } from "remotion";
import { Marca, mezclar } from "../marca";
import { Vidrio, clamp, frena, fuenteDe, pop, useT } from "../piezas";

// RECURSO "notificacion" — tarjetas con datos REALES del cliente (ventas, mensajes, leads) que caen apiladas.
// Los datos salen de capturas reales (ej. MEDIOS PROPIOS DE STOCK/"product 2.jpg"), sin mails ni nombres de compradores.

export type Aviso = { titulo: string; detalle: string; monto: string; fecha: string; t: number };

export type NotificacionesProps = {
  marca: Marca;
  avisos: Aviso[];
  y: number;          // borde superior de la pila (px)
  alto?: number;      // alto de cada tarjeta
  separacion?: number;
};

const Bolsa: React.FC<{ color: string }> = ({ color }) => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);

export const Notificaciones: React.FC<NotificacionesProps> = ({ marca: m, avisos, y, alto = 150, separacion = 24 }) => {
  const t = useT();
  return (
    <>
      {avisos.map((a, i) => {
        const k = interpolate(t, [a.t, a.t + 0.45], [0, 1], { ...clamp, easing: frena });
        const s = interpolate(t, [a.t, a.t + 0.35], [0.9, 1], { ...clamp, easing: pop });
        const brillo = interpolate(t, [a.t, a.t + 0.15, a.t + 0.8], [0, 1, 0.25], clamp);
        return (
          <div key={i} style={{ position: "absolute", left: 54, right: 54, top: y + i * (alto + separacion), height: alto,
            opacity: k, filter: `blur(${(1 - k) * 12}px)`, transform: `translateY(${(1 - k) * -50}px) scale(${s})`, fontFamily: fuenteDe(m) }}>
            <Vidrio m={m} radio={26} brillo={brillo} style={{ width: "100%", height: "100%" }}>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", padding: "0 30px", gap: 22 }}>
                <div style={{ width: 68, height: 68, borderRadius: 34, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                  background: `${m.principal}1F`, border: `1.5px solid ${m.principal}66` }}>
                  <Bolsa color={m.secundario} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 26, fontWeight: 500, color: m.texto, opacity: 0.55 }}>{a.titulo}</div>
                  <div style={{ marginTop: 4, fontSize: 27, fontWeight: 600, color: m.texto, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", letterSpacing: -0.4 }}>{a.detalle}</div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: -1, color: mezclar(m.secundario, "#ffffff", 0.3), fontVariantNumeric: "tabular-nums" }}>{a.monto}</div>
                  <div style={{ marginTop: 2, fontSize: 24, fontWeight: 500, color: m.texto, opacity: 0.5 }}>{a.fecha}</div>
                </div>
              </div>
            </Vidrio>
          </div>
        );
      })}
    </>
  );
};
