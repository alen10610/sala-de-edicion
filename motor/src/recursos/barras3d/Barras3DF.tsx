import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, EdgesGeometry, NoToneMapping,
  PMREMGenerator, Vector2,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { loadFont as cargarInter } from "@remotion/google-fonts/Inter";
import { degradeCSS, degradeEn, mezclar } from "../marca";
import type { AccionBarras, Barras3DProps } from "./Barras3D";

// RECURSO "barras3d", versión B (rediseño del 03/12). Mismos datos que Barras3D (valores, acciones, contador, marca).
// Qué cambia: toda la fila entra en cuadro, barras de "vidrio neón" (oscuras abajo, color pleno arriba, aristas de luz),
// piso espejado con grilla, foco de cámara real (lo lejano y lo cercano se desenfocan), cámara con empuje inicial y
// sacudón suave en el golpe, chispas y onda en el choque con el techo, estela de luz en el barrido.

const FPS = 30;
const H = 4.2;
const PASO = 1.15;
const ANCHO = 0.72;
const Z = 0;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.bezier(0.45, 0, 0.25, 1);
const frena = Easing.bezier(0.16, 1, 0.3, 1);       // arranca rápido y frena largo
const rebote = Easing.bezier(0.34, 1.45, 0.64, 1);

/** Color que emite luz: por encima de 1 para que lo tome el brillo. */
const luzDe = (hex: string, k: number) => new Color(hex).multiplyScalar(k);

const de = <T extends AccionBarras["tipo"]>(a: AccionBarras[], tipo: T) =>
  a.filter((x) => x.tipo === tipo) as Extract<AccionBarras, { tipo: T }>[];

type Barra = { h: number; x: number; color: string; luz: number; golpe: number; error: number; fuera: number; aplastada: boolean };

const estado = (p: Barras3DProps, t: number): Barra[] => {
  const n = p.valores.length;
  const crecer = de(p.acciones, "crecer")[0] ?? { t: 0, dur: 0.8 };
  const techo = de(p.acciones, "techo")[0];
  const quitadas = de(p.acciones, "quitar");
  const resaltes = de(p.acciones, "resaltar");
  const barridos = de(p.acciones, "barrer");
  const nivelTecho = techo ? interpolate(t, [techo.t - 0.32, techo.t], [2.3, techo.nivel], { ...clamp, easing: Easing.in(Easing.cubic) }) : 99;
  // foco: cuando hay barras resaltadas, las demás se apagan un poco
  let foco = 0;
  for (const r of resaltes) foco = Math.max(foco, interpolate(t, [r.t, r.t + 0.4], [0, 1], { ...clamp, easing: suave }));
  return p.valores.map((v, i) => {
    const d = crecer.dur ?? 0.8;
    const t0 = crecer.t + (i / n) * d;
    let h = v * interpolate(t, [t0, t0 + 0.5], [0, 1], { ...clamp, easing: rebote });
    let golpe = 0;
    const aplastada = !!techo && v > techo.nivel;
    if (techo) {
      h = Math.min(h, nivelTecho);
      if (aplastada) {
        // al chocar se hunde un poco y vuelve (resorte amortiguado)
        const dt = t - techo.t;
        if (dt > 0) h -= 0.035 * Math.exp(-dt * 7) * Math.cos(dt * 26);
        golpe = interpolate(t, [techo.t - 0.02, techo.t + 0.06, techo.t + 0.8], [0, 1, 0], { ...clamp, easing: Easing.out(Easing.quad) });
      }
    }
    let fuera = 0;
    for (const q of quitadas) if (q.indices.includes(i)) fuera = Math.max(fuera, interpolate(t, [q.t, q.t + 0.35], [0, 1], { ...clamp, easing: suave }));
    h *= 1 - fuera;
    let x = 0;
    for (let j = 0; j < i; j++) {
      let fj = 0;
      for (const q of quitadas) if (q.indices.includes(j)) fj = Math.max(fj, interpolate(t, [q.t + 0.15, q.t + 0.6], [0, 1], { ...clamp, easing: suave }));
      x += PASO * (1 - fj);
    }
    let error = 0;
    for (const r of resaltes) if (r.indices.includes(i)) error = Math.max(error, interpolate(t, [r.t, r.t + 0.35], [0, 1], { ...clamp, easing: suave }));
    const base = degradeEn(p.marca, i / Math.max(1, n - 1));
    const apagada = mezclar(base, p.marca.fondo, 0.55 * foco * (1 - error));
    const color = mezclar(apagada, p.marca.error, error);
    // barrido: la luz deja estela (cae lento por detrás, rápido por delante)
    let luz = 0;
    for (const b of barridos) {
      const pos = interpolate(t, [b.t, b.t + (b.dur ?? 0.9)], [-1.5, n + 3.5], { ...clamp, easing: Easing.inOut(Easing.quad) });
      const dif = pos - i;
      luz = Math.max(luz, dif >= 0 ? Math.exp(-dif / 2.2) : Math.max(0, 1 + dif / 0.7));
    }
    return { h: Math.max(0.0001, h * H), x, color, luz, golpe, error, fuera, aplastada };
  });
};

const Camara: React.FC<{ t: number; p: Barras3DProps; largo: number; foco: (d: number) => void }> = ({ t, p, largo, foco }) => {
  const camera = useThree((s) => s.camera);
  const techo = de(p.acciones, "techo")[0];
  const alejar = de(p.acciones, "alejar")[0];
  const lejos = alejar ? interpolate(t, [alejar.t, alejar.t + (alejar.dur ?? 1.2)], [0, 1], { ...clamp, easing: suave }) : 0;
  useLayoutEffect(() => {
    const dur = p.duracion;
    // empuje inicial que frena largo + deriva lenta hasta el final (nunca queda quieta)
    const empuje = interpolate(t, [0, 1.6], [0, 1], { ...clamp, easing: frena });
    const deriva = interpolate(t, [0, dur], [0, 1]);
    const base = 13 + largo * 1.42;
    let dist = base * (1.22 - 0.22 * empuje) * (1 + 0.3 * lejos) - 1.4 * deriva;
    const az = -1.06 + 0.1 * empuje + 0.07 * deriva;
    let el = 0.5 - 0.03 * empuje + 0.08 * lejos;
    let dy = 0;
    if (techo) {
      // sacudón suave en el golpe: baja apenas y vuelve
      const dt = t - techo.t;
      if (dt > 0) { const s = Math.exp(-dt * 6) * Math.sin(dt * 22); dy = -0.16 * s; dist -= 0.35 * Math.exp(-dt * 5); el += 0.006 * s; }
    }
    const cx = largo / 2 + 0.4 - 0.5 * deriva;
    const cy = 1.7 + dy;
    camera.position.set(cx + dist * Math.sin(az) * Math.cos(el), cy + dist * Math.sin(el), dist * Math.cos(az) * Math.cos(el));
    camera.lookAt(cx, cy, 0);
    (camera as any).setViewOffset?.(1080, 1920, 0, 110, 1080, 1920);
    camera.updateProjectionMatrix();
    foco(dist);
  }, [camera, t, lejos, largo, p.duracion, techo, foco]);
  return null;
};

/** Luz de entorno + brillo + foco de cámara. Toma el control del dibujado. */
const Post: React.FC<{ focoRef: React.MutableRefObject<number> }> = ({ focoRef }) => {
  const { gl, scene, camera, size } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = NoToneMapping; // respeta los colores de la marca
    const pm = new PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    scene.environmentIntensity = 0.35;
    return () => { scene.environment = null; tex.dispose(); pm.dispose(); };
  }, [gl, scene]);
  const { composer, bokeh } = useMemo(() => {
    const c = new EffectComposer(gl);
    c.setPixelRatio(gl.getPixelRatio());
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    const b = new BokehPass(scene, camera, { focus: 30, aperture: 0.0016, maxblur: 0.011 });
    c.addPass(b);
    c.addPass(new UnrealBloomPass(new Vector2(size.width, size.height), 0.85, 0.65, 0.95));
    c.addPass(new OutputPass());
    return { composer: c, bokeh: b };
  }, [gl, scene, camera, size.width, size.height]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => {
    (bokeh.uniforms as any).focus.value = focoRef.current;
    composer.render();
  }, 1);
  return null;
};

/** capa: "escena" = solo el 3D, "textos" = solo el contador (va nítido, fuera de los efectos), "todo" = ambos. */
export const Barras3DF: React.FC<Barras3DProps & { capa?: "todo" | "escena" | "textos" }> = (p) => {
  const capa = p.capa ?? "todo";
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const fuente = useMemo(() => cargarInter("normal", { weights: ["500", "700", "800"], subsets: ["latin"] }).fontFamily, []);
  const m = p.marca;
  const barras = estado(p, t);
  const n = p.valores.length;
  const largo = (n - 1) * PASO;
  const techo = de(p.acciones, "techo")[0];
  const nivelTecho = techo ? interpolate(t, [techo.t - 0.32, techo.t], [2.3, techo.nivel], { ...clamp, easing: Easing.in(Easing.cubic) }) : null;
  const techoOp = techo ? interpolate(t, [techo.t - 0.32, techo.t - 0.12], [0, 1], clamp) : 0;
  const dtG = techo ? t - techo.t : -1;
  const golpe = Math.max(0, ...barras.map((b) => b.golpe));
  const entrada = interpolate(t, [0, 0.5], [0, 1], { ...clamp, easing: suave });
  const focoRef = React.useRef(30);
  const setFoco = React.useCallback((d: number) => { focoRef.current = d; }, []);

  // geometrías compartidas: caja con base en y=0 y degradado vertical (oscura abajo, color pleno arriba)
  const { caja, aristas, polvo, charco } = useMemo(() => {
    const g = new BoxGeometry(ANCHO, 1, ANCHO);
    g.translate(0, 0.5, 0);
    const pos = g.getAttribute("position");
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const k = pos.getY(i) > 0.5 ? 1 : 0.1; col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k; }
    g.setAttribute("color", new BufferAttribute(col, 3));
    const e = new EdgesGeometry(g);
    const N = 46;
    const pp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pp[i * 3] = -2 + random(`px${i}`) * (largo + 4);
      pp[i * 3 + 1] = 0.3 + random(`py${i}`) * 5.5;
      pp[i * 3 + 2] = -2.5 + random(`pz${i}`) * 5.5;
    }
    const pg = new BufferGeometry();
    pg.setAttribute("position", new BufferAttribute(pp, 3));
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const cx = cv.getContext("2d")!;
    const gr = cx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
    return { caja: g, aristas: e, polvo: pg, charco: new CanvasTexture(cv) };
  }, [largo]);

  // chispas del golpe: salen de la tapa de cada barra aplastada
  const chispas = useMemo(() => {
    const out: { i: number; vx: number; vy: number; vz: number; vida: number; ox: number; oz: number }[] = [];
    p.valores.forEach((v, i) => {
      if (!techo || v <= techo.nivel) return;
      for (let k = 0; k < 7; k++) {
        const a = random(`ca${i}-${k}`) * Math.PI * 2;
        const r = 1.2 + random(`cr${i}-${k}`) * 2.6;
        out.push({ i, vx: Math.cos(a) * r, vz: Math.sin(a) * r, vy: 0.4 + random(`cy${i}-${k}`) * 2.2,
          vida: 0.45 + random(`cl${i}-${k}`) * 0.45, ox: (random(`co${i}-${k}`) - 0.5) * ANCHO, oz: (random(`cz${i}-${k}`) - 0.5) * ANCHO });
      }
    });
    return out;
  }, [p.valores, techo]);

  const barrido = de(p.acciones, "barrer").map((b) => ({
    x: interpolate(t, [b.t, b.t + (b.dur ?? 0.9)], [-1.5 * PASO, (n + 3.5) * PASO], { ...clamp, easing: Easing.inOut(Easing.quad) }),
    op: interpolate(t, [b.t, b.t + 0.12, b.t + (b.dur ?? 0.9) - 0.15, b.t + (b.dur ?? 0.9)], [0, 1, 1, 0], clamp),
  })).find((b) => b.op > 0);

  const c = p.contador;
  const valor = c ? interpolate(t, [c.t0, c.t1], [c.de, c.a], { ...clamp, easing: Easing.bezier(0.3, 0, 0.4, 1) }) : 0;
  const enTecho = techo ? interpolate(t, [techo.t, techo.t + 0.3], [0, 1], { ...clamp, easing: suave }) : 0;
  const pulso = dtG > 0 ? 1 + 0.045 * Math.exp(-dtG * 6) * Math.cos(dtG * 14) : 1;

  const filaDeBarras = (reflejo: boolean) => barras.map((b, i) => (
    <group key={i} position={[b.x, 0, Z]} visible={b.h > 0.02}>
      <mesh geometry={caja} scale={[1, b.h, 1]}>
        <meshPhysicalMaterial vertexColors color={b.color} emissive={b.color}
          emissiveIntensity={0.1 + 0.7 * b.luz + 0.35 * b.error + 0.2 * b.golpe}
          roughness={0.28} metalness={0.15} clearcoat={0.6} clearcoatRoughness={0.15} envMapIntensity={0.5}
          transparent={b.fuera > 0} opacity={1 - b.fuera} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={2} />
      </mesh>
      {/* aristas de luz */}
      <lineSegments geometry={aristas} scale={[1, b.h, 1]}>
        <lineBasicMaterial color={luzDe(mezclar(b.color, "#ffffff", 0.3 + 0.4 * b.luz), 1.5 + 0.9 * b.luz + 0.6 * b.golpe + 0.6 * b.error)} toneMapped={false} transparent
          opacity={(0.55 + 0.45 * Math.max(b.luz, b.golpe, b.error)) * Math.min(1, b.h / 0.3) * (1 - b.fuera)} />
      </lineSegments>
      {/* tapa luminosa */}
      {!reflejo ? (
        <mesh position={[0, b.h + 0.012, 0]}>
          <boxGeometry args={[ANCHO * 0.94, 0.02, ANCHO * 0.94]} />
          <meshBasicMaterial color={luzDe(mezclar(b.color, "#ffffff", 0.12 + 0.25 * Math.max(b.luz, b.golpe)), 1.2 + 0.6 * b.luz + 0.45 * b.golpe + 0.5 * b.error)} toneMapped={false} transparent
            opacity={Math.min(1, b.h / 0.3) * (1 - b.fuera)} />
        </mesh>
      ) : null}
    </group>
  ));

  return (
    <AbsoluteFill style={{ background: capa === "textos" ? undefined : m.fondo }}>
      {capa !== "textos" ? <AbsoluteFill style={{ opacity: entrada }}>
        <ThreeCanvas width={width} height={height} camera={{ fov: 30, near: 0.5, far: 160 }} gl={{ antialias: true }}>
          <color attach="background" args={[m.fondo]} />
          <fog attach="fog" args={[m.fondo, 26, 62]} />
          <Camara t={t} p={p} largo={largo} foco={setFoco} />
          <Post focoRef={focoRef} />
          <ambientLight intensity={0.22} />
          <directionalLight position={[-8, 14, 10]} intensity={1.25} />
          <pointLight position={[largo * 0.85, 5, 5]} intensity={55} color={m.acento} distance={22} />
          <pointLight position={[largo * 0.1, 4, 5]} intensity={45} color={m.principal} distance={22} />

          {/* reflejo: la misma fila, espejada bajo el piso translúcido */}
          <group scale={[1, -1, 1]}>{filaDeBarras(true)}</group>
          {/* piso espejado */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[largo / 2, 0, 0]}>
            <planeGeometry args={[160, 160]} />
            <meshBasicMaterial color={m.fondo} transparent opacity={0.8} />
          </mesh>
          {/* charco de luz bajo la fila */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[largo / 2, 0.003, 0.4]}>
            <planeGeometry args={[largo + 12, 10]} />
            <meshBasicMaterial map={charco} color={m.secundario} transparent opacity={0.24} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          {/* grilla del piso: da escala y profundidad */}
          <gridHelper args={[PASO * 120, 120, m.principal, m.principal]} position={[largo / 2 + PASO / 2, 0.004, PASO / 2]}
            material-transparent material-opacity={0.085} material-depthWrite={false} />
          {/* riel de luz bajo la fila */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[largo / 2, 0.012, Z + s * (ANCHO / 2 + 0.34)]}>
              <boxGeometry args={[(largo + 2.4) * interpolate(t, [0.05, 0.9], [0, 1], { ...clamp, easing: frena }), 0.012, 0.022]} />
              <meshBasicMaterial color={luzDe(mezclar(m.principal, "#ffffff", 0.2), s === 1 ? 1.8 : 0.7)} toneMapped={false} />
            </mesh>
          ))}

          {filaDeBarras(false)}

          {/* techo: losa de vidrio con borde de luz */}
          {nivelTecho !== null && techoOp > 0 ? (
            <group position={[largo / 2, nivelTecho * H + 0.05, Z]}>
              <mesh>
                <boxGeometry args={[largo + 2.6, 0.05, 1.9]} />
                <meshBasicMaterial color={m.error} transparent opacity={(0.07 + 0.07 * golpe) * techoOp} depthWrite={false} side={DoubleSide} />
              </mesh>
              {[[0, 0.96, largo + 2.6, 0.03], [0, -0.96, largo + 2.6, 0.03], [(largo + 2.6) / 2, 0, 0.03, 1.92], [-(largo + 2.6) / 2, 0, 0.03, 1.92]].map(([x, z, w, d], k) => (
                <mesh key={k} position={[x, 0, z]}>
                  <boxGeometry args={[w, 0.03, d]} />
                  <meshBasicMaterial color={luzDe(mezclar(m.error, "#ffffff", 0.15 + 0.35 * golpe), 1.45 + 0.85 * golpe)} toneMapped={false} transparent opacity={techoOp} />
                </mesh>
              ))}
              {/* onda del golpe: se expande y se apaga */}
              {dtG > 0 && dtG < 0.7 ? (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}
                  scale={[1 + 0.25 * frena(dtG / 0.7), 1 + 1.6 * frena(dtG / 0.7), 1]}>
                  <planeGeometry args={[largo + 2.6, 1.9]} />
                  <meshBasicMaterial color={m.error} transparent opacity={0.13 * (1 - dtG / 0.7) ** 2} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
                </mesh>
              ) : null}
            </group>
          ) : null}

          {/* chispas */}
          {techo && dtG > 0 ? chispas.map((ch, k) => {
            if (dtG > ch.vida) return null;
            const b = barras[ch.i];
            const y = techo.nivel * H + ch.vy * dtG - 4.5 * dtG * dtG;
            const s = 0.06 * (1 - dtG / ch.vida);
            return (
              <mesh key={k} position={[b.x + ch.ox + ch.vx * dtG * (1 - 0.5 * dtG), y, Z + ch.oz + ch.vz * dtG * (1 - 0.5 * dtG)]} scale={[s, s, s]}>
                <sphereGeometry args={[1, 6, 6]} />
                <meshBasicMaterial color={luzDe(mezclar(m.error, "#ffffff", 0.5), 2.4)} toneMapped={false} />
              </mesh>
            );
          }) : null}

          {/* barrido: una cuenta de luz corre por el riel y enciende cada barra al pasar (la estela la dan las barras) */}
          {barrido ? (
            <group position={[barrido.x, 0, Z]}>
              <mesh position={[0, 0.03, ANCHO / 2 + 0.34]}>
                <boxGeometry args={[0.5, 0.03, 0.04]} />
                <meshBasicMaterial color={luzDe(mezclar(m.acento, "#ffffff", 0.6), 3)} toneMapped={false} transparent opacity={barrido.op} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.3, 0.006, 0.2]}>
                <planeGeometry args={[4.2, 3.4]} />
                <meshBasicMaterial map={charco} color={m.acento} transparent opacity={0.4 * barrido.op} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
            </group>
          ) : null}

          {/* polvo en el aire: deriva lenta, se desenfoca con el foco de cámara */}
          <points geometry={polvo} position={[0.25 * t, 0.12 * t, 0]}>
            <pointsMaterial color={mezclar(m.secundario, "#ffffff", 0.5)} size={0.05} sizeAttenuation transparent opacity={0.4}
              blending={AdditiveBlending} depthWrite={false} />
          </points>
        </ThreeCanvas>
      </AbsoluteFill> : null}
      {/* halo de color detrás de la fila */}
      {capa !== "textos" ? <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 34% at 55% 46%, ${m.secundario}38 0%, ${m.principal}12 50%, transparent 78%)`, mixBlendMode: "screen", opacity: entrada * 0.7 }} /> : null}
      {c && capa !== "escena" ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: c.y ?? 1500, textAlign: "center", fontFamily: fuente,
          opacity: interpolate(t, [c.t0 - 0.2, c.t0 + 0.25], [0, 1], { ...clamp, easing: suave }),
          transform: `translateY(${interpolate(t, [c.t0 - 0.2, c.t0 + 0.35], [18, 0], { ...clamp, easing: frena })}px)` }}>
          <div style={{ fontSize: 34, fontWeight: 500, color: m.texto, opacity: 0.55, letterSpacing: -0.3 }}>{c.etiqueta}</div>
          <div style={{ marginTop: 6, fontSize: 104, fontWeight: 800, letterSpacing: -3, lineHeight: 1.05, fontVariantNumeric: "tabular-nums",
            color: mezclar(m.texto, m.error, enTecho), textShadow: `0 0 ${40 * enTecho}px ${m.error}88`,
            transform: `scale(${pulso})` }}>
            {c.prefijo ?? ""}{Math.round(valor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
            <span style={{ fontSize: 44, fontWeight: 500, opacity: 0.6, letterSpacing: -0.5 }}>{c.sufijo ?? ""}</span>
          </div>
          <div style={{ margin: "14px auto 0", height: 6, width: 260, borderRadius: 3,
            background: enTecho > 0 ? `linear-gradient(90deg, ${mezclar(m.principal, m.error, enTecho)}, ${m.error})` : degradeCSS(m), opacity: 0.85 }} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
