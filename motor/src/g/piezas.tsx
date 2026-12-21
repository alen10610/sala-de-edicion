// Piezas del estilo G «Placas premium». Todas reciben `tema` (colores y letras de la marca).
// Entradas y salidas con fundido suave y desenfoque; nada entra de golpe.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Video } from "@remotion/media";
import { fuente, pesoTitulo, type Tema } from "./tema";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SUAVE = Easing.bezier(0.45, 0, 0.25, 1);
const FRENA = Easing.bezier(0.16, 1, 0.3, 1);

/** Opacidad de entrada/salida de una placa de `dur` frames. */
const usarFundido = (dur: number, entra = 10, sale = 8) => {
  const f = useCurrentFrame();
  entra = Math.min(entra, Math.floor(dur / 2)); sale = Math.min(sale, Math.floor(dur / 2) - 1);
  return interpolate(f, [0, entra, dur - sale, dur], [0, 1, 1, 0], { ...clamp, easing: SUAVE });
};

/** Fondo de la placa principal: centro iluminado, bordes oscuros y partículas que flotan. */
export const FondoPrincipal: React.FC<{ tema: Tema; particulas?: number }> = ({ tema, particulas = 70 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 85% 60% at 50% 42%, ${tema.brillo} 0%, ${tema.fondo} 78%)`, overflow: "hidden" }}>
      {Array.from({ length: particulas }, (_, i) => {
        const x = random(`x${i}`) * 1080;
        const vel = 0.4 + random(`v${i}`) * 1.2;
        const y = (((random(`y${i}`) * 2100 - f * vel) % 2100) + 2100) % 2100 - 90;
        const r = 2 + random(`r${i}`) * 9;
        const borroso = random(`b${i}`) > 0.6;
        const titila = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(f / (12 + random(`t${i}`) * 20) + i));
        return <div key={i} style={{ position: "absolute", left: x + 30 * Math.sin(f / 60 + i), top: y, width: r, height: r, borderRadius: "50%", background: tema.claro, opacity: titila * (borroso ? 0.35 : 0.6), filter: `blur(${borroso ? 4 : 1}px)` }} />;
      })}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 120% 90% at 50% 50%, transparent 55%, ${tema.fondo}cc 100%)` }} />
    </AbsoluteFill>
  );
};

/** Placa principal: número o promesa en la letra de títulos, con degradé claro → principal. */
export const PlacaPrincipal: React.FC<{ tema: Tema; lineas: string[]; dur: number; tam?: number }> = ({ tema, lineas, dur, tam = 128 }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur);
  const k = interpolate(f, [0, 16], [0, 1], { ...clamp, easing: FRENA });
  const escala = interpolate(f, [0, dur], [1, 1.04]);
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <FondoPrincipal tema={tema} />
      <AbsoluteFill style={{ display: "grid", placeContent: "center", textAlign: "center", padding: "0 80px", transform: `scale(${escala})` }}>
        {lineas.map((l, i) => (
          <div key={i} style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: pesoTitulo(tema.fuenteTitulo), fontSize: tam, lineHeight: 1.12, letterSpacing: pesoTitulo(tema.fuenteTitulo) > 400 ? -2 : 1,
            backgroundImage: `linear-gradient(180deg, ${tema.claro} 10%, ${tema.principal} 75%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
            filter: `blur(${(1 - k) * 10}px) drop-shadow(0 4px 24px ${tema.fondo})`, opacity: interpolate(f, [i * 4, i * 4 + 14], [0, 1], clamp), transform: `translateY(${(1 - k) * 18}px)` }}>{l}</div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Placa neutra (pausa): frase u objeción en la letra de texto, fina, sobre el color neutro con viñeta. */
export const PlacaNeutra: React.FC<{ tema: Tema; lineas: string[]; dur: number; tam?: number }> = ({ tema, lineas, dur, tam = 104 }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur, 8, 8);
  return (
    <AbsoluteFill style={{ opacity: op, background: `radial-gradient(ellipse 80% 70% at 50% 45%, ${aclarar(tema.neutro, 0.18)} 0%, ${tema.neutro} 55%, ${oscurecer(tema.neutro, 0.45)} 100%)`, display: "grid", placeContent: "center", textAlign: "center", padding: "0 70px" }}>
      {lineas.map((l, i) => {
        const k = interpolate(f, [3 + i * 5, 20 + i * 5], [0, 1], { ...clamp, easing: FRENA });
        return <div key={i} style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 400, fontSize: tam, lineHeight: 1.12, color: tema.texto, opacity: k, filter: `blur(${(1 - k) * 12}px)` }}>{l}</div>;
      })}
    </AbsoluteFill>
  );
};

/** Una o dos tarjetas (captura, foto o video) flotando sobre el fondo principal, con su rótulo opcional arriba. */
export type Tarjeta = { src?: string; video?: boolean; rotulo?: string; C?: React.FC<{ tema: Tema }> };
export const Tarjetas: React.FC<{ tema: Tema; tarjetas: Tarjeta[]; dur: number; ancho?: number }> = ({ tema, tarjetas, dur, ancho }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur);
  const w = ancho ?? (tarjetas.length > 1 ? 400 : 560);
  const h = w * 16 / 9;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <FondoPrincipal tema={tema} />
      <AbsoluteFill style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 60 }}>
        {tarjetas.map((t, i) => {
          const k = interpolate(f, [i * 6, i * 6 + 18], [0, 1], { ...clamp, easing: FRENA });
          const flota = Math.sin((f + i * 20) / 28) * 8;
          return (
            <div key={i} style={{ opacity: k, transform: `translateY(${(1 - k) * 40 + flota}px) scale(${0.94 + 0.06 * k})`, textAlign: "center" }}>
              {t.rotulo && <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: pesoTitulo(tema.fuenteTitulo), fontSize: 54, lineHeight: 1.1, marginBottom: 26, color: tema.principal, maxWidth: w + 40 }}>{t.rotulo}</div>}
              <div style={{ width: w, height: h, borderRadius: 26, overflow: "hidden", border: `2px solid ${tema.principal}55`, boxShadow: `0 30px 80px ${tema.fondo}, 0 0 50px ${tema.principal}33`, background: "#111" }}>
                {t.C ? <t.C tema={tema} /> : t.video ? <Video src={staticFile(t.src as string)} muted objectFit="cover" style={{ width: "100%", height: "100%" }} /> : <Img src={staticFile(t.src as string)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Grilla de anuncios (3 arriba, 2 abajo) flotando sobre el fondo principal; puede destacar algunos («ganadores»). */
export const Grilla: React.FC<{ tema: Tema; videos: string[]; dur: number; rotulo?: string; destacados?: number[]; desdeDestacar?: number }> = ({ tema, videos, dur, rotulo, destacados, desdeDestacar = 0 }) => {
  const f = useCurrentFrame();
  const op = usarFundido(dur);
  const w = 290, h = w * 16 / 9, g = 26;
  const pos = [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1]];
  const dk = destacados ? interpolate(f, [desdeDestacar, desdeDestacar + 12], [0, 1], { ...clamp, easing: FRENA }) : 0;
  const ancho = 3 * w + 2 * g, alto = 2 * h + g;
  return (
    <AbsoluteFill style={{ opacity: op }}>
      <FondoPrincipal tema={tema} />
      {rotulo && <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", fontFamily: fuente(tema.fuenteTitulo), fontWeight: pesoTitulo(tema.fuenteTitulo), fontSize: 64, color: tema.principal }}>{rotulo}</div>}
      <div style={{ position: "absolute", left: (1080 - ancho) / 2, top: (1920 - alto) / 2 + 60, width: ancho, height: alto }}>
        {videos.slice(0, 5).map((v, i) => {
          const k = interpolate(f, [i * 4, i * 4 + 16], [0, 1], { ...clamp, easing: FRENA });
          const on = !destacados || destacados.includes(i);
          return (
            <div key={i} style={{ position: "absolute", left: pos[i][0] * (w + g), top: pos[i][1] * (h + g), width: w, height: h, borderRadius: 20, overflow: "hidden", opacity: k * (on ? 1 : 1 - 0.7 * dk),
              transform: `translateY(${(1 - k) * 30}px) scale(${on ? 1 + 0.05 * dk : 1})`, border: `2px solid ${on && dk > 0 ? tema.principal : tema.principal + "55"}`, boxShadow: `0 20px 50px ${tema.fondo}, 0 0 ${on ? 60 * dk : 0}px ${tema.principal}88`, filter: on ? undefined : `grayscale(${dk})` }}>
              <Video src={staticFile(v)} muted objectFit="cover" style={{ width: "100%", height: "100%" }} />
              {on && dk > 0 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "14px 0", textAlign: "center", background: tema.principal, color: tema.fondo, fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 30, opacity: dk }}>GANADOR</div>}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Contenidos armados para las tarjetas (con los colores del tema). */
export const FormularioMock: React.FC<{ tema: Tema }> = ({ tema }) => {
  const f = useCurrentFrame();
  const campos = [["Aberturas que necesitás", "6 ventanas · 2 puertas"], ["Planos", "plano_casa.pdf"], ["Fotos de la obra", "3 fotos"], ["Ubicación", "Barrio privado"]];
  return (
    <div style={{ width: "100%", height: "100%", background: "#fff", padding: "40px 30px", fontFamily: fuente(tema.fuenteTexto), color: "#111" }}>
      <div style={{ fontWeight: 800, fontSize: 40, lineHeight: 1.1 }}>Contanos tu obra</div>
      <div style={{ fontSize: 22, color: "#666", marginTop: 8 }}>Te respondemos con el presupuesto</div>
      {campos.map(([k, v], i) => (
        <div key={k} style={{ marginTop: 22, border: "2px solid #DDD", borderRadius: 12, padding: "14px 16px", opacity: interpolate(f, [8 + i * 7, 16 + i * 7], [0, 1], clamp) }}>
          <div style={{ fontSize: 16, letterSpacing: 1.5, color: "#888", fontWeight: 600 }}>{k.toUpperCase()}</div>
          <div style={{ fontSize: 27, fontWeight: 700, marginTop: 4 }}>{v}</div>
        </div>
      ))}
      <div style={{ marginTop: 28, background: tema.principal, color: "#fff", fontWeight: 800, fontSize: 28, padding: 18, textAlign: "center", borderRadius: 12 }}>Enviar</div>
    </div>
  );
};
export const ChatMock: React.FC<{ tema: Tema }> = () => {
  const f = useCurrentFrame();
  const msjs: [string, boolean][] = [["¿Cuánto sale?", false], ["precio?", false], ["info", false], ["Hola! Te paso el presupuesto…", true]];
  return (
    <div style={{ width: "100%", height: "100%", background: "#0B141A", padding: "36px 24px", fontFamily: "sans-serif" }}>
      <div style={{ color: "#fff", fontWeight: 700, fontSize: 28, borderBottom: "1px solid #ffffff22", paddingBottom: 18 }}>WhatsApp · Consultas</div>
      {msjs.map(([t, mio], i) => (
        <div key={i} style={{ display: "flex", justifyContent: mio ? "flex-end" : "flex-start", marginTop: 24, opacity: interpolate(f, [6 + i * 8, 14 + i * 8], [0, 1], clamp) }}>
          <div style={{ background: mio ? "#005C4B" : "#202C33", color: "#fff", fontSize: 32, padding: "16px 22px", borderRadius: 18, maxWidth: 400 }}>{t}</div>
        </div>
      ))}
      <div style={{ marginTop: 34, textAlign: "center", fontSize: 24, color: "#8696A0", opacity: interpolate(f, [44, 54], [0, 1], clamp) }}>Visto · sin respuesta</div>
    </div>
  );
};
export const AnuncioGenericoMock: React.FC<{ tema: Tema }> = () => {
  const f = useCurrentFrame();
  const tacha = interpolate(f, [16, 30], [0, 1], { ...clamp, easing: FRENA });
  return (
    <div style={{ width: "100%", height: "100%", position: "relative", background: "#fff", fontFamily: "sans-serif" }}>
      <Img src={staticFile("anuncios/comun/casa_generica.jpg")} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "70%", objectFit: "cover" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: "70%", bottom: 0, background: "#1D4F91", color: "#fff", display: "grid", placeContent: "center", textAlign: "center" }}>
        <div style={{ fontWeight: 900, fontSize: 46 }}>Aberturas a medida</div><div style={{ fontWeight: 600, fontSize: 28, marginTop: 6 }}>¡Consultá por WhatsApp!</div>
      </div>
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
        <line x1="8" y1="8" x2={8 + 84 * tacha} y2={8 + 84 * tacha} stroke="#FF4D4D" strokeWidth="3" strokeLinecap="round" />
        <line x1="92" y1="8" x2={92 - 84 * tacha} y2={8 + 84 * tacha} stroke="#FF4D4D" strokeWidth="3" strokeLinecap="round" opacity={tacha > 0.02 ? 1 : 0} />
      </svg>
    </div>
  );
};

/** Subtítulo de 1 a 3 palabras sobre la cámara, debajo del mentón (y = borde superior). */
export const Subtitulo: React.FC<{ tema: Tema; texto: string; y?: number }> = ({ tema, texto, y = 980 }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: y, textAlign: "center", fontFamily: fuente(tema.fuenteSubtitulo), fontWeight: 700, fontSize: 58, color: "#fff",
    textShadow: "0 3px 10px rgba(0,0,0,0.75), 0 1px 2px rgba(0,0,0,0.9)" }}>{texto}</div>
);

// ---------- utilidades de color ----------
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export const aclarar = (h: string, k: number) => hex(rgb(h).map((v) => v + (255 - v) * k));
export const oscurecer = (h: string, k: number) => hex(rgb(h).map((v) => v * (1 - k)));

/** Muestra de las piezas una tras otra (para ver el estilo con el tema de una marca). */
export const MuestraG: React.FC<{ tema: Tema }> = ({ tema }) => {
  const { fps } = useVideoConfig();
  const T = Math.round(2.5 * fps);
  const S = (n: number, c: React.ReactNode) => <Sequence from={n * T} durationInFrames={T}>{c}</Sequence>;
  return (
    <AbsoluteFill style={{ background: tema.fondo }}>
      {S(0, <PlacaPrincipal tema={tema} lineas={["De 20 a 40", "turnos extra"]} dur={T} />)}
      {S(1, <PlacaNeutra tema={tema} lineas={["\"Hay demasiados", "centros de", "estética\""]} dur={T} />)}
      {S(2, <Tarjetas tema={tema} dur={T} tarjetas={[{ src: "anuncios/comun/ad1.jpg", rotulo: "Familias" }, { src: "anuncios/comun/ad4.jpg", rotulo: "Arquitectos" }]} />)}
      {S(3, <PlacaPrincipal tema={tema} lineas={["Todo listo", "en 14 a 21 días"]} dur={T} />)}
      {S(4, <><Img src={staticFile("p/cam_alen.jpg")} style={{ position: "absolute", width: 1080, height: 1920 }} /><Subtitulo tema={tema} texto="turnos extra" /></>)}
    </AbsoluteFill>
  );
};
