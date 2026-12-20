// Estilo J «Pasos neón» v2 (base: Pruebas IA/estilo 8 y 8-2; mejoras pedidas por Alen el 08/12):
// - APERTURA: objetos 3D bien terminados (PNG recortados) DETRÁS de la persona, entrando desde los costados, flotando,
//   con sombra y halo del color de la marca; arco de luz en la esquina. Es regla del estilo.
// - Iconografía: baldosas de ícono con borde neón e insignia numerada, flechas curvas y chispitas dibujadas a mano.
// - Encabezado del paso: progreso «1 — 2 — 3», número/título en dos tamaños, pastilla resaltada (como el original).
// - Vuelta a la persona: al salir de las placas, la persona recortada sube desde abajo sobre la placa y después
//   aparece su fondo real (nunca con objetos).
// - Placas de al menos 2,5 s; si van seguidas, la siguiente entra encima de la anterior.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ReelBase, ap, duracionBase, type AnuncioBase } from "./base";
import { C, CARA, CARA_Y, CARPETA, Celular, Chispas, P_MUESTRA, W, oscurecer, tamanoQueEntra } from "./comun";
import { ArcoLuz, Baldosa, Chispitas, FlechaMano, Objeto3D, SvgIcono, type Icono, type Objeto } from "./iconos";
import { fuente, pesoTitulo, type Tema } from "../g/tema";

const peso = (t: Tema) => Math.max(pesoTitulo(t.fuenteTitulo), 800);
export const osc = (t: Tema) => oscurecer(t.principal, 0.82);

/** Progreso «1 — 2 — 3»: hechos y actual llenos del color principal; el actual late. */
export const Progreso: React.FC<{ tema: Tema; paso: number; total?: number; y?: number }> = ({ tema, paso, total = 3, y = 162 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: y, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 12 }}>
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1, on = n <= paso, act = n === paso, k = ap(f, i * 4, 12);
        return (
          <React.Fragment key={i}>
            {i > 0 && <div style={{ width: 64, height: 4, borderRadius: 4, background: on ? tema.principal : "rgba(255,255,255,.35)", opacity: k }} />}
            <div style={{ width: 58, height: 58, borderRadius: 40, display: "grid", placeItems: "center", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 32, opacity: k,
              background: on ? tema.principal : "rgba(0,0,0,.35)", color: on ? osc(tema) : "#fff", border: on ? "none" : "3px solid rgba(255,255,255,.55)",
              boxShadow: act ? `0 0 ${26 + 12 * Math.sin(f / 6)}px ${tema.principal}` : "none", transform: `scale(${act ? 1.15 : 1})` }}>{n}</div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Título del encabezado: número grande + línea chica + línea grande del color principal (con entrada por partes). */
export const Titulo: React.FC<{ tema: Tema; num?: string; chico: string; grande: string; y?: number }> = ({ tema, num, chico, grande, y = 130 }) => {
  const f = useCurrentFrame();
  const k1 = ap(f, 2, 14), k2 = ap(f, 6, 14), k3 = ap(f, 10, 14);
  return (
    <div style={{ position: "absolute", top: y, left: 60, right: 60, display: "flex", justifyContent: "center", alignItems: "center", gap: 22 }}>
      {num && <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 160, lineHeight: 0.8, color: tema.principal, opacity: k1, transform: `scale(${0.7 + 0.3 * k1})`, textShadow: `0 0 40px ${tema.principal}77` }}>{num}</div>}
      <div>
        <div style={{ fontFamily: fuente(tema.fuenteTexto), fontWeight: 600, fontSize: 48, color: "#fff", opacity: k2, transform: `translateX(${(1 - k2) * 20}px)`, textShadow: "0 2px 12px rgba(0,0,0,.6)" }}>{chico}</div>
        <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: peso(tema), fontSize: tamanoQueEntra(grande, num ? 640 : 900, fuente(tema.fuenteTitulo), peso(tema), 88), lineHeight: 1, whiteSpace: "nowrap", color: tema.principal, opacity: k3, transform: `translateX(${(1 - k3) * 30}px)`, textShadow: `0 0 24px ${tema.principal}55` }}>{grande}</div>
      </div>
    </div>
  );
};

/** Pastilla resaltada (fondo del color principal, texto oscuro) con ícono a la derecha, como el «همیشه نقش بده!» del original. */
export const Pastilla: React.FC<{ tema: Tema; t: string; icono?: Icono; tachar?: number; k?: number }> = ({ tema, t, icono, tachar, k = 1 }) => {
  const f = useCurrentFrame();
  const kt = tachar !== undefined ? ap(f, tachar, 10) : 0;
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 14, opacity: k, transform: `scale(${0.8 + 0.2 * k})` }}>
      <div style={{ position: "relative", fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 56, padding: "12px 30px", borderRadius: 18, background: tema.principal, color: osc(tema), boxShadow: `0 0 30px ${tema.principal}66` }}>
        {t}{tachar !== undefined && <div style={{ position: "absolute", left: 18, right: 18, top: "50%", height: 7, borderRadius: 4, background: "#E5383B", transform: `scaleX(${kt})`, transformOrigin: "left" }} />}
      </div>
      {icono && <div style={{ width: 74, height: 74, borderRadius: 18, background: tema.principal, display: "grid", placeItems: "center" }}><SvgIcono i={icono} color={osc(tema)} tam={48} /></div>}
    </div>
  );
};

/** Fondo de las placas: casi negro, brillo del color de la marca desde un costado y partículas. */
export const FondoBrillo: React.FC<{ tema: Tema; opacidad?: number }> = ({ tema, opacidad = 1 }) => (
  <AbsoluteFill style={{ opacity: opacidad, background: `radial-gradient(ellipse 80% 50% at 12% 78%, ${oscurecer(tema.principal, 0.5)} 0%, ${tema.fondo} 68%)` }}><Chispas color={tema.principal} n={16} /></AbsoluteFill>
);

// ---------- escenas ----------
/** Apertura: objetos 3D detrás de la persona (capa «detras»). */
const AperturaDetras: React.FC<{ tema: Tema }> = ({ tema }) => (
  <AbsoluteFill>
    <ArcoLuz color={tema.principal} x={40} y={120} r={260} />
    <Objeto3D o="megafono" x={-10} y={520} ancho={330} giro={-14} color={tema.principal} desde="izq" en={6} />
    <Objeto3D o="celular" x={790} y={440} ancho={250} giro={14} color={tema.principal} desde="der" en={12} />
  </AbsoluteFill>
);
/** Apertura: el número y el título arriba de la cabeza (capa «encima»). */
const AperturaTitulo: React.FC<{ tema: Tema }> = ({ tema }) => <Titulo tema={tema} num="5" chico="anuncios para" grande="un mismo cliente" y={290} />;

/** Paso 1: progreso, título, baldosas a los costados de la cabeza (detrás) con flechas y chispitas. */
const Paso1: React.FC<{ tema: Tema; enFam: number; enArq: number }> = ({ tema, enFam, enArq }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Progreso tema={tema} paso={1} />
      <Titulo tema={tema} chico="Le traen" grande="2 públicos" y={230} />
      <div style={{ position: "absolute", left: 40, top: 560 }}><Baldosa icono="personas" color={tema.principal} oscuro={osc(tema)} numero={1} rotulo="Familias" fuenteRotulo={fuente(tema.fuenteTitulo)} k={ap(f, enFam, 14)} giro={-6} /></div>
      <div style={{ position: "absolute", left: 845, top: 560 }}><Baldosa icono="edificio" color={tema.principal} oscuro={osc(tema)} numero={2} rotulo="Arquitectos" fuenteRotulo={fuente(tema.fuenteTitulo)} k={ap(f, enArq, 14)} giro={6} /></div>
      <FlechaMano desde={[390, 330]} hacia={[170, 545]} curva={-70} en={enFam - 4} />
      <FlechaMano desde={[690, 330]} hacia={[920, 545]} curva={70} en={enArq - 4} />
      <Chispitas x={220} y={520} color={tema.principal} en={enFam + 6} giro={10} />
      <Chispitas x={1010} y={520} color={tema.principal} en={enArq + 6} giro={20} />
    </AbsoluteFill>
  );
};

/** Lo que dicen todos, tachado (encima, abajo de la cara). */
const NadieDice: React.FC<{ tema: Tema; enMedida: number }> = ({ tema, enMedida }) => {
  const f = useCurrentFrame();
  return <div style={{ position: "absolute", top: 1150, width: "100%", display: "flex", justifyContent: "center" }}><Pastilla tema={tema} t="«aberturas a medida»" tachar={enMedida} k={ap(f, 2, 12)} /></div>;
};

/** Placa de número: fondo con brillo, objeto 3D abajo a la izquierda, «NO. 2» y la pastilla. */
const PlacaNumero: React.FC<{ tema: Tema; n: string; sub: string; o: Objeto }> = ({ tema, n, sub, o }) => {
  const f = useCurrentFrame();
  const kF = 1;
  const obj: React.CSSProperties = {};
  const kN = ap(f, 8, 16);
  return (
    <AbsoluteFill>
      <FondoBrillo tema={tema} opacidad={kF} />
      <div style={{ position: "absolute", left: 330, top: 300, display: "flex", alignItems: "flex-end", opacity: kN, transform: `translateX(${(1 - kN) * 60}px)` }}>
        <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 96, color: tema.principal, marginBottom: 46, marginRight: 8 }}>NO.</div>
        <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 600, lineHeight: 0.8, color: tema.principal, textShadow: `0 0 50px ${tema.principal}88` }}>{n}</div>
      </div>
      <div style={{ position: "absolute", left: 40, top: 650, width: 640, ...obj }}><Objeto3D o={o} x={0} y={0} ancho={640} giro={-8} color={tema.principal} en={4} /></div>
      <div style={{ position: "absolute", top: 1150, width: "100%", textAlign: "center", opacity: ap(f, 24, 12) }}><Pastilla tema={tema} t={sub} /></div>
    </AbsoluteFill>
  );
};

/** Placa del celular: entra encima de la placa anterior; arriba «NO.x» y la pastilla del paso, que cambian con cada uno. */
const PlacaCelular: React.FC<{ tema: Tema; pasos: { t: string; src: string; en: number; icono: Icono }[] }> = ({ tema, pasos }) => {
  const f = useCurrentFrame();
  const kF = 1;
  const obj: React.CSSProperties = { opacity: ap(f, 0, 14), transform: `translateY(${(1 - ap(f, 0, 18)) * 120}px)` };
  const iAct = pasos.reduce((a, p, i) => (f >= p.en ? i : a), 0);
  const act = pasos[iAct];
  const kIn = ap(f, Math.max(act.en, 14), 12);
  return (
    <AbsoluteFill>
      <FondoBrillo tema={tema} opacidad={kF} />
      <div style={{ position: "absolute", top: 285, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: kIn }}>
        <div style={{ fontFamily: fuente(tema.fuenteTitulo), fontWeight: 900, fontSize: 70, color: tema.principal }}>NO.{iAct + 1}</div>
        <Pastilla key={iAct} tema={tema} t={act.t} icono={act.icono} k={kIn} />
      </div>
      <div style={{ position: "absolute", top: 490, width: "100%", display: "flex", justifyContent: "center", ...obj }}>
        <div style={{ transform: `translateY(${Math.sin(f / 40) * 10}px)` }}><Celular key={act.src} src={act.src} ancho={560} giro={-12 + 3 * Math.sin(f / 50)} inclina={6} /></div>
      </div>
      <FlechaMano key={`a${iAct}`} desde={[90, 640]} hacia={[255, 840]} curva={-60} en={Math.max(act.en, 14) + 4} />
      <div key={`b${iAct}`} style={{ position: "absolute", left: 60, top: 1060 }}><Baldosa icono={act.icono} color={tema.principal} oscuro={osc(tema)} tam={150} numero={iAct + 1} fuenteRotulo={fuente(tema.fuenteTitulo)} k={ap(f, Math.max(act.en, 14) + 6, 12)} giro={8} /></div>
      <Chispitas key={`c${iAct}`} x={200} y={1000} color={tema.principal} en={Math.max(act.en, 14) + 12} />
    </AbsoluteFill>
  );
};

/** Paso 3 (detrás de la persona): título arriba y objetos 3D a los costados. */
const Paso3: React.FC<{ tema: Tema }> = ({ tema }) => (
  <AbsoluteFill>
    <Progreso tema={tema} paso={3} />
    <Titulo tema={tema} num="3" chico="A eso le decimos" grande="Segmentación creativa" y={230} />
    <Objeto3D o="diana" x={-30} y={560} ancho={330} giro={-10} color={tema.principal} desde="izq" en={8} />
    <Objeto3D o="cohete" x={800} y={500} ancho={280} giro={18} color={tema.principal} desde="der" en={14} />
  </AbsoluteFill>
);

/** Cierre: avión de papel cruzando detrás, pastilla «Ver el video» abajo con flechas a mano. */
const CierreDetras: React.FC<{ tema: Tema }> = ({ tema }) => {
  const f = useCurrentFrame();
  return <Objeto3D o="avion" x={-200 + f * 9} y={260 - f * 2} ancho={330} giro={-12} color={tema.principal} desde="izq" en={0} flota={6} />;
};
const CierreEncima: React.FC<{ tema: Tema }> = ({ tema }) => {
  const f = useCurrentFrame();
  const k = ap(f, 4, 14);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 1145, width: "100%", display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: fuente(tema.fuenteTitulo), fontWeight: 800, fontSize: 48, padding: "18px 40px 18px 20px", borderRadius: 70, background: "rgba(10,10,12,.85)", color: "#fff", border: `3px solid ${tema.principal}`, boxShadow: `0 0 34px ${tema.principal}77` }}>
          <div style={{ width: 66, height: 66, borderRadius: 50, background: tema.principal, display: "grid", placeItems: "center" }}><SvgIcono i="play" color={osc(tema)} tam={52} /></div>Ver el video
        </div>
      </div>
      <FlechaMano desde={[130, 980]} hacia={[290, 1170]} curva={-60} en={14} />
      <FlechaMano desde={[950, 980]} hacia={[790, 1170]} curva={60} en={18} />
    </AbsoluteFill>
  );
};

export const muestraJ = (tema: Tema): AnuncioBase => ({
  carpeta: CARPETA, palabras: P_MUESTRA, tema, caraY: CARA_Y, cierreSeg: 1.8, vueltaPersona: true, cara: CARA, bajar: 120, // zona segura de anuncios
  zoom: (t) => 1.0 + 0.02 * Math.sin((2 * Math.PI * t) / 18), // casi quieto: el encabezado vive arriba
  capas: [
    { donde: "detras", desde: 0, hasta: W("Le traen"), C: () => <AperturaDetras tema={tema} /> },
    { donde: "encima", desde: W("5"), hasta: W("Le traen"), tapa: true, C: () => <AperturaTitulo tema={tema} /> },
    { donde: "detras", desde: W("Le traen"), hasta: W("Cada uno"), C: ({ rel }) => <Paso1 tema={tema} enFam={rel(W("familias"))} enArq={rel(W("arquitectos,"))} /> },
    { donde: "encima", desde: W("y ninguno"), hasta: W("Cada uno"), tapa: true, C: ({ rel }) => <NadieDice tema={tema} enMedida={rel(W("medida."))} /> },
    { donde: "pantalla", desde: W("Cada uno"), hasta: W("Uno, a"), C: () => <PlacaNumero tema={tema} n="2" sub="Un problema por anuncio" o="diana" /> },
    { donde: "pantalla", desde: W("Uno, a"), hasta: W("A eso"), C: ({ rel }) => <PlacaCelular tema={tema} pasos={[
      { t: "Frena la obra", src: C + "ad1.mp4", en: rel(W("Uno, a")), icono: "reloj" },
      { t: "No puede comparar", src: C + "ad2.mp4", en: rel(W("Otro, a la")), icono: "documento" },
      { t: "Atrasa la entrega", src: C + "ad4.mp4", en: rel(W("Otro, al")), icono: "edificio" },
    ]} /> },
    { donde: "detras", desde: W("A eso"), hasta: W("No probamos"), C: () => <Paso3 tema={tema} /> },
    { donde: "detras", desde: W("No probamos"), hasta: -1, C: () => <CierreDetras tema={tema} /> },
    { donde: "encima", desde: W("No probamos"), hasta: -1, C: () => <CierreEncima tema={tema} /> },
  ],
});
export const durJ = duracionBase(muestraJ({} as Tema));
export const MuestraJ: React.FC<{ tema: Tema }> = ({ tema }) => <ReelBase a={muestraJ(tema)} />;
