// ESTILO «Cámara con motions intercalados» (09/12/2026, pedido de Alen): junta TODOS los motions aprobados de la referencia
// (Sala → Motion) en un solo estilo, sin cambiarlos. Regla del estilo: los motions se INTERCALAN con
//   · el avatar de IA (HeyGen, sincronizado con la voz),
//   · la grabación real de la persona (hablando sincronizada, o tomas de ella sin hablar),
//   · stock (de la empresa, generado con IA o de bancos),
//   · o una combinación (tarjeta de vidrio con la toma sobre la placa, o pantalla dividida avatar + stock).
// Nunca van dos tramos seguidos de la misma fuente (revisarIntercalado() lo controla) y los motions y el stock duran
// al menos 2,5 s. Colores y letra salen de la marca (pedido.tema → marcaDeTema); con Inter y la paleta de Alen los
// motions se ven exactamente como en sus pruebas.
// Motions incluidos: titular cinético, anillo contador, ventana de instalación, notificaciones reales, muro de
// tarjetas en perspectiva, barras 3D (calidad alta), partículas que forman una figura y el marco que pasa a la cámara.
import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio, Video } from "@remotion/media";
import { Marca, mezclar } from "../recursos/marca";
import { FondoPlaca, Titular, Vidrio, clamp, degradeTexto, frena, fuenteDe, suave } from "../recursos/piezas";
import { Terminacion } from "../recursos/terminacion/Terminacion";
import { AnilloContador } from "../recursos/anillo/AnilloContador";
import { Instalando } from "../recursos/instalando/Instalando";
import { Notificaciones } from "../recursos/notificacion/Notificacion";
import { Muro } from "../recursos/muro/Muro";
import { Barras3D, type AccionBarras } from "../recursos/barras3d/Barras3D";
import { ParticulasForma } from "../recursos/particulas/ParticulasForma";
import { completarTema, type Tema } from "../g/tema";

const FPS = 30;
export const MIN_PLACA_P = 2.5;
export type Palabra = { w: string; s: number; e: number };

// ---------- datos de una pieza (todo serializable: lo llena el editor por pedido) ----------
/** Línea del titular cinético: cada palabra entra en el momento de la palabra i del guion; *así* = palabra clave. */
export type LineaP = { texto: string; i: number }[];
type ConTitular = { titular?: LineaP[] };
/** Acción de las barras con la palabra (i) en lugar del segundo (t). */
export type AccionBarrasP = AccionBarras extends infer A ? (A extends { t: number } ? Omit<A, "t"> & { i: number } : never) : never;
export type MotionP =
  | (ConTitular & { tipo: "titular" })
  | (ConTitular & { tipo: "anillo"; prefijo?: string; unidad: string; meta: number; pasos: [number, number][]; completo?: number })
  | (ConTitular & { tipo: "instalando"; titulo: string; estado: string; estadoFinal: string; entrar: number; progreso: [number, number]; listo: number; error?: boolean })
  | (ConTitular & { tipo: "notificaciones"; avisos: { titulo: string; detalle: string; monto: string; fecha: string; i: number }[] })
  | (ConTitular & { tipo: "muro"; imagenes: string[]; destacadas: { img: string; etiqueta: string; i: number; col: number; contener?: boolean }[]; revelar: number; alejarHasta: number; pesar?: number })
  | (ConTitular & { tipo: "barras"; valores: number[]; acciones: AccionBarrasP[]; contador?: { etiqueta: string; prefijo?: string; sufijo?: string; de: number; a: number; i0: number; i1: number } })
  | (ConTitular & { tipo: "particulas"; formar: number; chorrear?: [number, number]; error?: number; deshacer?: number;
      instalando?: { titulo: string; estado: string; estadoFinal: string; entrar: number; progreso: [number, number]; listo: number; error?: boolean } });

export type FuenteP = "avatar" | "persona" | "stock" | "motion" | "combo";
export type TramoP = {
  desde: number; // índice de palabra donde empieza (termina donde empieza el siguiente)
  fuente: FuenteP;
  src?: string; // persona / stock / combo: video o foto en public/
  foto?: boolean; // src es una imagen
  sincro?: boolean; // persona que habla: su video corre con la voz (mismo tiempo que el avatar)
  desdeSeg?: number; // persona/stock sin sincro: desde qué segundo del clip
  motion?: MotionP;
  combo?: { forma: "tarjeta" | "dividido"; titular?: LineaP[] }; // tarjeta: la toma en vidrio sobre la placa; dividido: avatar arriba + toma abajo
  entrada?: "marco"; // la cámara entra con el marco que crece desde la ventana del motion anterior (recurso «marco-a-cámara»)
};
export type AnuncioP = {
  palabras: Palabra[];
  avatar?: string; // video del avatar (HeyGen), 1080x1920, sincronizado con la voz. Sin avatar: hace falta `voz` y no se usan tramos «avatar» ni el combo «dividido»
  avatarDesde?: number; // segundo del video del avatar donde arranca la pieza (las palabras ya vienen relativas a la pieza)
  voz?: string; // si no hay, el audio sale del video del avatar
  personaSincro?: string; // grabación real hablando, sincronizada con la voz (opcional)
  tema?: Partial<Tema>;
  tramos: TramoP[];
  clave?: number[]; // palabras resaltadas en el subtítulo (degradé de la marca)
  musica?: string | false;
  cierreSeg?: number;
};

/** Marca de los motions a partir del tema de la Sala (Marcas → «Colores y letras para los estilos»). */
export const marcaDeTema = (t: Tema): Marca => ({
  id: "pedido", nombre: "Marca del pedido",
  fondo: t.fondo, superficie: mezclar(t.fondo, t.brillo, 0.55), principal: t.principal, secundario: t.claro, acento: t.claro,
  error: "#FF5A5A", texto: "#FFFFFF", tipografia: t.fuenteTitulo,
});

/** Regla del estilo: avisos si dos tramos seguidos usan la misma fuente o si un motion/stock dura menos de 2,5 s. */
export const revisarIntercalado = (a: AnuncioP): string[] => {
  const av: string[] = [];
  const P = a.palabras;
  a.tramos.forEach((tr, k) => {
    const sig = a.tramos[k + 1];
    const d = P[tr.desde].s, h = sig ? P[sig.desde].s : P[P.length - 1].e;
    if (sig && sig.fuente === tr.fuente) av.push(`tramos ${k + 1} y ${k + 2}: dos «${tr.fuente}» seguidos`);
    if ((tr.fuente === "motion" || tr.fuente === "stock" || tr.fuente === "combo") && h - d < MIN_PLACA_P) av.push(`tramo ${k + 1} (${tr.fuente}) dura ${(h - d).toFixed(1)} s (mínimo ${MIN_PLACA_P})`);
  });
  if (!a.avatar && a.tramos.some((t) => t.fuente === "avatar" || t.combo?.forma === "dividido")) av.push("hay tramos de avatar o pantalla dividida pero la pieza no tiene avatar");
  if (!a.avatar && !a.voz) av.push("sin avatar hace falta la pista de voz (voz)");
  const usadas = new Set(a.tramos.map((t) => t.fuente));
  if (!usadas.has("motion")) av.push("no hay ningún motion");
  if ([...usadas].filter((f) => f !== "motion").length < 2) av.push("los motions tienen que intercalarse con al menos dos fuentes (avatar, persona, stock o combinación)");
  return av;
};

export const duracionP = (a: AnuncioP) => Math.round((a.palabras[a.palabras.length - 1].e + 0.35 + (a.cierreSeg ?? 0.6)) * FPS);

// ---------- piezas ----------
/** Zoom de cámara continuo (regla absoluta de zooms): una sola curva suave para todo el video, nunca vuelve de golpe. */
const zoomGlobal = (t: number) => 1.05 + 0.035 * Math.sin((2 * Math.PI * t) / 15 - Math.PI / 2);

const Medio: React.FC<{ src: string; foto?: boolean; desde?: number; posicion?: string }> = ({ src, foto, desde = 0, posicion = "50% 50%" }) =>
  foto ? <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: posicion }} />
    : <Video src={staticFile(src)} muted trimBefore={Math.round(desde * FPS)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: posicion }} />;

/** Cámara (avatar, persona o stock) con el zoom global; sin corrección de color. */
const Camara: React.FC<{ t0: number; children: React.ReactNode; origen?: string }> = ({ t0, children, origen = "50% 38%" }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}><AbsoluteFill style={{ transform: `scale(${zoomGlobal(t0 + f / FPS)})`, transformOrigin: origen }}>{children}</AbsoluteFill></AbsoluteFill>;
};

/** Entrada suave de cada tramo sobre el anterior (fundido + desenfoque + escala, ~0,4 s). */
const Entrada: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 12], [0, 1], { ...clamp, easing: suave });
  return <AbsoluteFill style={{ opacity: k, filter: k < 1 ? `blur(${(1 - k) * 16}px)` : undefined, transform: `scale(${1.04 - 0.04 * k})` }}>{children}</AbsoluteFill>;
};

/** Recurso «marco-a-cámara» (la referencia 1:09-1:10): la ventana crece hasta pantalla completa y ya es la cámara. Misma
 *  geometría que en FCabeza (860x400 en y=1210 → pantalla completa en 0,75 s). */
const EntradaMarco: React.FC<{ m: Marca; children: React.ReactNode }> = ({ m, children }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const k = interpolate(t, [0, 0.75], [0, 1], { ...clamp, easing: suave });
  const W = interpolate(k, [0, 1], [860, 1080]), H = interpolate(k, [0, 1], [400, 1920]);
  const cy = interpolate(k, [0, 1], [1210, 960]);
  return (
    <div style={{ position: "absolute", left: 540 - W / 2, top: cy - H / 2, width: W, height: H, borderRadius: interpolate(k, [0, 1], [30, 0]), overflow: "hidden",
      opacity: interpolate(t, [0, 0.2], [0, 1], clamp), boxShadow: `0 0 ${60 * (1 - k)}px ${m.principal}88`, border: k < 0.98 ? `2px solid ${m.principal}` : undefined }}>
      <div style={{ position: "absolute", left: -(540 - W / 2), top: -(cy - H / 2), width: 1080, height: 1920 }}>{children}</div>
    </div>
  );
};

/** Subtítulo: 1-3 palabras con la letra de la marca, las clave en el degradé de la marca. Debajo del mentón. */
const Subtitulo: React.FC<{ m: Marca; P: Palabra[]; t: number; clave: Set<number>; y: number }> = ({ m, P, t, clave, y }) => {
  const grupos = React.useMemo(() => {
    const g: number[][] = []; let act: number[] = [];
    P.forEach((p, i) => {
      if (act.length && (act.length >= 3 || p.s - P[act[act.length - 1]].e > 0.3)) { g.push(act); act = []; }
      act.push(i);
      if (/[,.?!:]$/.test(p.w)) { g.push(act); act = []; }
    });
    if (act.length) g.push(act);
    return g;
  }, [P]);
  const g = grupos.find((x, k) => t >= P[x[0]].s - 0.05 && t < (grupos[k + 1] ? Math.min(P[grupos[k + 1][0]].s - 0.05, P[x[x.length - 1]].e + 0.5) : P[x[x.length - 1]].e + 0.5));
  if (!g) return null;
  const k = interpolate(t, [P[g[0]].s - 0.05, P[g[0]].s + 0.1], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: y, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 20px", opacity: k,
      filter: `blur(${(1 - k) * 8}px)`, transform: `translateY(${(1 - k) * 12}px)` }}>
      {g.map((i) => (
        <span key={i} style={{ fontFamily: fuenteDe(m), fontWeight: 800, fontSize: 74, letterSpacing: -2, lineHeight: 1.1, whiteSpace: "nowrap",
          ...(clave.has(i) ? { ...degradeTexto(m), filter: `drop-shadow(0 3px 10px rgba(0,0,0,.8))` } : { color: "#fff", textShadow: "0 3px 14px rgba(0,0,0,.85), 0 1px 3px rgba(0,0,0,.9)" }),
          opacity: t >= P[i].s - 0.03 ? 1 : 0.55 }}>{P[i].w.replace(/[,]$/, "")}</span>
      ))}
    </div>
  );
};

/** Un motion del catálogo con sus tiempos pasados de palabras a segundos relativos al tramo. */
const Motion: React.FC<{ mo: MotionP; m: Marca; r: (i: number, d?: number) => number; dur: number }> = ({ mo, m, r, dur }) => {
  const tit = mo.titular ? <Titular m={m} style={{ position: "absolute", top: 210, left: 0, right: 0 }} lineas={mo.titular.map((l) => l.map((p) => ({ texto: p.texto, t: r(p.i, -0.08) })))} /> : null;
  let cuerpo: React.ReactNode = null;
  if (mo.tipo === "anillo") cuerpo = <AnilloContador marca={m} prefijo={mo.prefijo} unidad={mo.unidad} meta={mo.meta} tam={500} x={540} y={930}
    entrar={0.05} pasos={mo.pasos.map(([i, v]) => [r(i), v] as [number, number])} completo={mo.completo !== undefined ? r(mo.completo, 0.2) : undefined} />;
  if (mo.tipo === "instalando") cuerpo = <Instalando marca={m} titulo={mo.titulo} estado={mo.estado} estadoFinal={mo.estadoFinal} error={mo.error} y={900}
    entrar={r(mo.entrar, -0.1)} progreso={[r(mo.progreso[0]), r(mo.progreso[1])]} listo={r(mo.listo, -0.1)} />;
  // achicadas para que las tarjetas no entren en la columna de botones de Instagram (x > 960)
  if (mo.tipo === "notificaciones") cuerpo = <AbsoluteFill style={{ transform: "scale(0.82)", transformOrigin: "50% 45%" }}><Notificaciones marca={m} y={620} avisos={mo.avisos.map((a) => ({ ...a, t: r(a.i, -0.12) }))} /></AbsoluteFill>;
  if (mo.tipo === "muro") cuerpo = <Muro marca={m} imagenes={mo.imagenes} cy={1000} revelar={r(mo.revelar, -0.2)} alejarHasta={r(mo.alejarHasta)}
    pesar={mo.pesar !== undefined ? r(mo.pesar, -0.05) : undefined} destacadas={mo.destacadas.map((d) => ({ ...d, t: r(d.i, -0.3) }))} />;
  if (mo.tipo === "particulas") cuerpo = <>
    <div style={{ position: "absolute", left: 0, right: 0, top: 140 }}>
      <ParticulasForma marca={m} forma="cerebro" formar={r(mo.formar, -0.1)} chorrear={mo.chorrear && [r(mo.chorrear[0]), r(mo.chorrear[1])]}
        error={mo.error !== undefined ? r(mo.error) : undefined} deshacer={mo.deshacer !== undefined ? r(mo.deshacer, -0.1) : undefined} alto={1000} bajada={330} />
    </div>
    {mo.instalando && <Instalando marca={m} titulo={mo.instalando.titulo} estado={mo.instalando.estado} estadoFinal={mo.instalando.estadoFinal} error={mo.instalando.error} y={1210}
      entrar={r(mo.instalando.entrar, -0.15)} progreso={[r(mo.instalando.progreso[0]), r(mo.instalando.progreso[1])]} listo={r(mo.instalando.listo, 0.05)} />}
  </>;
  if (mo.tipo === "barras") {
    const props = { marca: m, valores: mo.valores, duracion: dur, calidad: "alta" as const,
      acciones: mo.acciones.map(({ i, ...a }) => ({ ...a, t: r(i, -0.1) }) as AccionBarras),
      contador: mo.contador && { etiqueta: mo.contador.etiqueta, prefijo: mo.contador.prefijo, sufijo: mo.contador.sufijo, de: mo.contador.de, a: mo.contador.a, t0: r(mo.contador.i0), t1: r(mo.contador.i1), y: 1380 } }; // dentro de la zona segura
    return <Terminacion fondo={m.fondo} nitido={<>{tit}<Barras3D {...props} capa="textos" /></>}><Barras3D {...props} capa="escena" /></Terminacion>;
  }
  return (
    <Terminacion fondo={m.fondo} movimiento={false} bordes={false} aberracion={false} grano={0.05} vineta={0.8} nitido={tit}>
      <FondoPlaca m={m} y={mo.tipo === "particulas" ? 36 : 48} />
      {cuerpo}
    </Terminacion>
  );
};

/** Combinación: la toma dentro de una tarjeta de vidrio sobre la placa (como la toma del mar de la referencia 0:58), o
 *  pantalla dividida con el avatar arriba y la toma abajo, unidas por una línea con el degradé de la marca. */
const Combo: React.FC<{ tr: TramoP; a: AnuncioP; m: Marca; t0: number; r: (i: number, d?: number) => number }> = ({ tr, a, m, t0, r }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const toma = <Medio src={tr.src!} foto={tr.foto} desde={tr.desdeSeg} />;
  if (tr.combo?.forma === "dividido") {
    return (
      <AbsoluteFill style={{ background: m.fondo }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1000, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -330, width: 1080, height: 1920, transform: `scale(${zoomGlobal(t0 + t)})`, transformOrigin: "50% 40%" }}>
            <Video src={staticFile(a.avatar!)} muted trimBefore={Math.round(((a.avatarDesde ?? 0) + t0) * FPS)} style={{ width: 1080, height: 1920, objectFit: "cover" }} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, top: 1000, width: 1080, height: 920, overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, transform: `scale(${interpolate(t, [0, 6], [1.04, 1.12])})` }}>{toma}</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 996, height: 8, background: `linear-gradient(90deg, ${m.principal}, ${m.secundario}, ${m.acento})`,
          boxShadow: `0 0 30px ${m.principal}`, transform: `scaleX(${interpolate(t, [0, 0.5], [0, 1], { ...clamp, easing: frena })})` }} />
      </AbsoluteFill>
    );
  }
  const W = 720, H = 1000;
  const ent = interpolate(t, [0, 0.55], [0, 1], { ...clamp, easing: frena });
  return (
    <AbsoluteFill>
      <Terminacion fondo={m.fondo} movimiento={false} bordes={false} aberracion={false} grano={0.05} vineta={0.75}
        nitido={tr.combo?.titular ? <Titular m={m} style={{ position: "absolute", top: 200, left: 0, right: 0 }} lineas={tr.combo.titular.map((l) => l.map((p) => ({ texto: p.texto, t: r(p.i, -0.08) })))} /> : null}>
        <FondoPlaca m={m} y={55} />
        <AbsoluteFill style={{ opacity: 0.28, filter: "blur(26px)", transform: "scale(1.2)" }}>{toma}</AbsoluteFill>
        <div style={{ position: "absolute", left: 540 - W / 2, top: 1010 - H / 2, width: W, height: H, opacity: ent, filter: `blur(${(1 - ent) * 14}px)`, transform: `scale(${0.9 + 0.1 * ent})` }}>
          <Vidrio m={m} radio={34} brillo={0.6} style={{ width: "100%", height: "100%" }}>
            <div style={{ position: "absolute", inset: 0, transform: `scale(${interpolate(t, [0, 5], [1.02, 1.12])})` }}>{toma}</div>
          </Vidrio>
        </div>
      </Terminacion>
    </AbsoluteFill>
  );
};

// ---------- el reel ----------
export const ReelP: React.FC<{ a: AnuncioP }> = ({ a }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const P = a.palabras;
  const m = marcaDeTema(completarTema(a.tema));
  const total = duracionP(a);
  const clave = new Set(a.clave ?? []);
  const tramos = a.tramos.map((tr, k) => {
    const sig = a.tramos[k + 1];
    const d = k === 0 ? 0 : P[tr.desde].s - 0.08;
    const h = sig ? P[sig.desde].s - 0.08 : total / FPS;
    return { ...tr, d, h };
  });
  const actual = tramos.find((x) => t >= x.d && t < x.h) ?? tramos[tramos.length - 1];
  // el subtítulo va sobre cámara, stock y la pantalla dividida; en motions y tarjetas con titular lo reemplaza el titular
  const conSub = actual.fuente === "avatar" || actual.fuente === "persona" || actual.fuente === "stock" || (actual.fuente === "combo" && !actual.combo?.titular);
  const subY = actual.fuente === "combo" ? 830 : 1230; // en la pantalla dividida, dentro de la mitad del avatar y debajo del mentón

  return (
    <AbsoluteFill style={{ background: m.fondo }}>
      {tramos.map((tr, k) => {
        const desde = Math.round(tr.d * FPS);
        const dur = Math.max(6, Math.round(tr.h * FPS) - desde + (k < tramos.length - 1 ? 12 : 0));
        const r = (i: number, dd = 0) => P[i].s - tr.d + dd;
        let C: React.ReactNode = null;
        if (tr.fuente === "avatar") C = <Camara t0={tr.d}><Video src={staticFile(a.avatar!)} muted trimBefore={Math.round(((a.avatarDesde ?? 0) + tr.d) * FPS)} style={{ width: 1080, height: 1920, objectFit: "cover" }} /></Camara>;
        if (tr.fuente === "persona") C = <Camara t0={tr.d}>{tr.sincro && a.personaSincro
          ? <Video src={staticFile(a.personaSincro)} muted trimBefore={Math.round(tr.d * FPS)} style={{ width: 1080, height: 1920, objectFit: "cover" }} />
          : <Medio src={tr.src!} foto={tr.foto} desde={tr.desdeSeg} />}</Camara>;
        if (tr.fuente === "stock") C = <Camara t0={tr.d} origen="50% 50%"><Medio src={tr.src!} foto={tr.foto} desde={tr.desdeSeg} /></Camara>;
        if (tr.fuente === "motion" && tr.motion) C = <Motion mo={tr.motion} m={m} r={r} dur={dur / FPS} />;
        if (tr.fuente === "combo") C = <Combo tr={tr} a={a} m={m} t0={tr.d} r={r} />;
        return (
          <Sequence key={k} name={`${k + 1} ${tr.fuente}${tr.motion ? " · " + tr.motion.tipo : ""}`} from={desde} durationInFrames={dur}>
            {k === 0 ? <AbsoluteFill>{C}</AbsoluteFill> : tr.entrada === "marco" ? <EntradaMarco m={m}>{C}</EntradaMarco> : <Entrada>{C}</Entrada>}
          </Sequence>
        );
      })}
      {conSub && <Subtitulo m={m} P={P} t={t} clave={clave} y={subY} />}

      {/* sonido: voz (del avatar o la pista de voz), música baja y efectos en cada cambio y en cada golpe de los motions */}
      {a.voz ? <Audio src={staticFile(a.voz)} /> : a.avatar && <Audio src={staticFile(a.avatar)} trimBefore={Math.round((a.avatarDesde ?? 0) * FPS)} />}
      {a.musica !== false && <Audio src={staticFile(a.musica ?? "e/sfx/musica.wav")} volume={(f) => 0.22 * interpolate(f, [0, 15, total - 30, total], [0, 1, 1, 0], clamp)} />}
      {tramos.slice(1).map((tr, k) => (
        <Sequence key={`w${k}`} from={Math.max(0, Math.round(tr.d * FPS) - 6)} durationInFrames={30} layout="none">
          <Audio src={staticFile(`e/sfx/${tr.fuente === "motion" ? "whoosh1" : "whoosh2"}.wav`)} volume={0.35} />
        </Sequence>
      ))}
      {tramos.flatMap((tr, k) => efectosDe(tr, P).map(([s, archivo, vol], j) => (
        <Sequence key={`e${k}-${j}`} from={Math.max(0, Math.round(s * FPS))} durationInFrames={45} layout="none">
          <Audio src={staticFile(`e/sfx/${archivo}.wav`)} volume={vol} />
        </Sequence>
      )))}
    </AbsoluteFill>
  );
};

/** Efectos de los motions (mismos archivos que las pruebas de la referencia), a volumen moderado. */
const efectosDe = (tr: TramoP & { d: number }, P: Palabra[]): [number, string, number][] => {
  const mo = tr.motion;
  if (tr.fuente !== "motion" || !mo) return [];
  const s = (i: number, d = 0) => P[i].s + d;
  const e: [number, string, number][] = [];
  if (mo.tipo === "anillo") { e.push([tr.d + 0.05, "subida", 0.4]); if (mo.completo !== undefined) e.push([s(mo.completo, 0.15), "logro", 0.5]); }
  if (mo.tipo === "instalando") { e.push([s(mo.entrar, -0.1), "pop", 0.5]); e.push([s(mo.listo, -0.15), "logro", 0.5]); }
  if (mo.tipo === "notificaciones") mo.avisos.forEach((x) => e.push([s(x.i, -0.12), "pop", 0.55]));
  if (mo.tipo === "muro") { mo.destacadas.forEach((x) => e.push([s(x.i, -0.3), "pop", 0.5])); if (mo.pesar !== undefined) e.push([s(mo.pesar, -0.08), "golpe", 0.55]); }
  if (mo.tipo === "particulas") { e.push([s(mo.formar, -0.2), "subida", 0.4]); if (mo.instalando) e.push([s(mo.instalando.listo), "click", 0.55]); }
  if (mo.tipo === "barras") e.push([tr.d + 0.1, "subida", 0.4]);
  return e;
};
