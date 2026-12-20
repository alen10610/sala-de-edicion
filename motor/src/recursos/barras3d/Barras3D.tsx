import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshPhysicalMaterial, PMREMGenerator, Vector2 } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { loadFont as cargarInter } from "@remotion/google-fonts/Inter";
import { degradeCSS, degradeEn, Marca, mezclar } from "../marca";
import { fuenteDe } from "../piezas";

// RECURSO "barras3d" — Objeto 3D que se transforma con cada verbo (ver recursos/01 objeto 3D que se transforma.md).
// Una fila de barras 3D sobre una plataforma, vista desde arriba en diagonal, con cámara siempre en movimiento suave.
// Todo se maneja con datos serializables (JSON): valores, acciones con su tiempo y la marca.
// Los tiempos de las acciones son RELATIVOS al inicio del bloque (si el bloque se mueve en la línea de tiempo, se mueve todo).

export type AccionBarras =
  | { tipo: "crecer"; t: number; dur?: number }               // las barras crecen una tras otra
  | { tipo: "barrer"; t: number; dur?: number }               // una línea de luz recorre la fila
  | { tipo: "techo"; t: number; nivel: number }               // baja un techo (0..1 de la altura máxima) y aplasta lo que lo supera
  | { tipo: "resaltar"; t: number; indices: number[] }        // esas barras pasan al color de error
  | { tipo: "quitar"; t: number; indices: number[] }          // esas barras se van y la fila se compacta
  | { tipo: "alejar"; t: number; dur?: number };              // la cámara se aleja

export type Barras3DProps = {
  marca: Marca;
  valores: number[];              // alturas 0..1 (1 = altura máxima)
  acciones: AccionBarras[];
  contador?: { etiqueta: string; prefijo?: string; sufijo?: string; de: number; a: number; t0: number; t1: number; y?: number };
  duracion: number;               // segundos del bloque
  calidad?: "normal" | "alta";
  capa?: "todo" | "escena" | "textos"; // "textos" = solo el contador, para la capa nítida de <Terminacion>    // "alta": luz de entorno con reflejos, materiales de vidrio, reflejo en el piso y brillo real
};

/** Luz de entorno procedural (sin descargar nada): da reflejos reales a los materiales. */
const Entorno: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    scene.environment = tex;
    return () => { scene.environment = null; tex.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
};

/** Brillo real (bloom): solo lo que emite luz resplandece. Toma el control del dibujado de la escena. */
const Brillo: React.FC<{ fuerza: number; radio: number; umbral: number }> = ({ fuerza, radio, umbral }) => {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.setPixelRatio(gl.getPixelRatio());
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new Vector2(size.width, size.height), fuerza, radio, umbral));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, size.width, size.height, fuerza, radio, umbral]);
  useEffect(() => () => composer.dispose(), [composer]);
  useFrame(() => composer.render(), 1);
  return null;
};

const FPS = 30;
const H = 4.2;      // altura máxima en unidades 3D
const PASO = 1.15;  // separación entre barras
const ANCHO = 0.72;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.bezier(0.45, 0, 0.25, 1);
const rebote = Easing.bezier(0.34, 1.45, 0.64, 1); // pasa un poco y vuelve

const accionesDe = <T extends AccionBarras["tipo"]>(a: AccionBarras[], tipo: T) =>
  a.filter((x) => x.tipo === tipo) as Extract<AccionBarras, { tipo: T }>[];

/** Estado de cada barra en el tiempo t (altura, color, posición x, brillo). */
const estado = (p: Barras3DProps, t: number) => {
  const n = p.valores.length;
  const crecer = accionesDe(p.acciones, "crecer")[0] ?? { t: 0, dur: 0.8 };
  const techo = accionesDe(p.acciones, "techo")[0];
  const quitadas = accionesDe(p.acciones, "quitar");
  const resaltes = accionesDe(p.acciones, "resaltar");
  const barridos = accionesDe(p.acciones, "barrer");
  // nivel del techo en el tiempo (baja desde arriba)
  const nivelTecho = techo ? interpolate(t, [techo.t - 0.25, techo.t + 0.2], [1.6, techo.nivel], { ...clamp, easing: suave }) : 99;
  const visibles = Array.from({ length: n }, (_, i) => i);
  return visibles.map((i) => {
    const v = p.valores[i];
    const d = crecer.dur ?? 0.8;
    const t0 = crecer.t + (i / n) * d;
    let h = v * interpolate(t, [t0, t0 + 0.45], [0, 1], { ...clamp, easing: rebote });
    // el techo aplasta lo que lo supera (con un pequeño rebote)
    let golpe = 0;
    if (techo && v > techo.nivel) {
      const k = interpolate(t, [techo.t, techo.t + 0.3], [0, 1], { ...clamp, easing: rebote });
      const tope = Math.min(h, nivelTecho);
      h = h + (tope - h) * Math.max(k, h > nivelTecho ? 1 : 0);
      golpe = interpolate(t, [techo.t, techo.t + 0.08, techo.t + 0.7], [0, 1, 0], clamp);
    } else if (techo) {
      h = Math.min(h, nivelTecho);
    }
    // quitar: se achica y desaparece
    let fuera = 0;
    for (const q of quitadas) if (q.indices.includes(i)) fuera = Math.max(fuera, interpolate(t, [q.t, q.t + 0.35], [0, 1], { ...clamp, easing: suave }));
    h *= 1 - fuera;
    // posición: las que quedan se compactan
    let x = 0;
    for (let j = 0; j < i; j++) {
      let fj = 0;
      for (const q of quitadas) if (q.indices.includes(j)) fj = Math.max(fj, interpolate(t, [q.t + 0.15, q.t + 0.6], [0, 1], { ...clamp, easing: suave }));
      x += PASO * (1 - fj);
    }
    // color: degradado de marca a lo largo de la fila; resaltadas → error
    let error = 0;
    for (const r of resaltes) if (r.indices.includes(i)) error = Math.max(error, interpolate(t, [r.t, r.t + 0.3], [0, 1], { ...clamp, easing: suave }));
    const base = degradeEn(p.marca, i / Math.max(1, n - 1));
    const color = mezclar(base, p.marca.error, error);
    // brillo cuando pasa la línea de luz
    let luz = 0;
    for (const b of barridos) {
      const pos = interpolate(t, [b.t, b.t + (b.dur ?? 0.9)], [-1, n], clamp);
      luz = Math.max(luz, Math.max(0, 1 - Math.abs(pos - i) / 1.4));
    }
    return { h: Math.max(0.0001, h * H), x, color, luz, golpe, error, fuera };
  });
};

const Camara: React.FC<{ t: number; acciones: AccionBarras[]; centro: number; dur: number }> = ({ t, acciones, centro, dur }) => {
  const camera = useThree((s) => s.camera);
  const alejar = accionesDe(acciones, "alejar")[0];
  const lejos = alejar ? interpolate(t, [alejar.t, alejar.t + (alejar.dur ?? 1.2)], [0, 1], { ...clamp, easing: suave }) : 0;
  useLayoutEffect(() => {
    // vista desde arriba en diagonal; la cámara gira y se desplaza lento todo el tiempo
    const az = interpolate(t, [0, dur], [-0.74, -0.6]); // radianes: la fila se ve en diagonal, alejándose
    const el = 0.58 + 0.1 * lejos;
    const dist = 28 * (1 + 0.35 * lejos) - interpolate(t, [0, dur], [0, 2.2]);
    const cx = centro + interpolate(t, [0, dur], [-0.6, 0.6]);
    camera.position.set(cx + dist * Math.sin(az) * Math.cos(el), dist * Math.sin(el), dist * Math.cos(az) * Math.cos(el));
    camera.lookAt(cx, 1.6, 0);
    // encuadre vertical: deja aire arriba para el texto y abajo para el contador
    (camera as any).setViewOffset?.(1080, 1920, 0, -20, 1080, 1920);
    camera.updateProjectionMatrix();
  }, [camera, t, lejos, centro, dur]);
  return null;
};

export const Barras3D: React.FC<Barras3DProps> = (p) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const fuente = useMemo(() => cargarInter("normal", { weights: ["500", "700", "800"], subsets: ["latin"] }).fontFamily, []);
  const m = p.marca;
  const barras = estado(p, t);
  const n = p.valores.length;
  const largo = (n - 1) * PASO;
  const techo = accionesDe(p.acciones, "techo")[0];
  const nivelTecho = techo ? interpolate(t, [techo.t - 0.25, techo.t + 0.2], [1.6, techo.nivel], { ...clamp, easing: suave }) : null;
  const techoOp = techo ? interpolate(t, [techo.t - 0.3, techo.t], [0, 1], clamp) : 0;
  const golpe = Math.max(0, ...barras.map((b) => b.golpe));
  const entrada = interpolate(t, [0, 0.4], [0, 1], { ...clamp, easing: suave });
  // micro-barras decorativas (como la forma de onda del audio en la referencia)
  const micro = useMemo(() => Array.from({ length: 90 }, (_, k) => 0.08 + random(`m${k}`) * 0.35), []);
  const barrido = accionesDe(p.acciones, "barrer").map((b) => interpolate(t, [b.t, b.t + (b.dur ?? 0.9)], [-1.5, largo + 1.5], clamp))
    .find((x) => x > -1.5 && x < largo + 1.5);
  const c = p.contador;
  const valor = c ? interpolate(t, [c.t0, c.t1], [c.de, c.a], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) }) : 0;
  const enTecho = techo ? interpolate(t, [techo.t, techo.t + 0.25], [0, 1], clamp) : 0;
  const alta = p.calidad === "alta";
  const capa = p.capa ?? "todo";
  // caras del bloque: [+x, -x, tapa, fondo, frente, atrás] — solo la tapa es translúcida
  const materialesPlataforma = useMemo(() => {
    const opaco = new MeshPhysicalMaterial({ color: m.superficie, roughness: 0.5, metalness: 0.3 });
    const tapa = new MeshPhysicalMaterial({ color: m.superficie, roughness: 0.18, metalness: 0.5, clearcoat: 1,
      transparent: true, opacity: 0.8, depthWrite: false });
    return [opaco, opaco, tapa, opaco, opaco, opaco];
  }, [m.superficie]);

  return (
    <AbsoluteFill style={{ background: capa === "textos" ? undefined : m.fondo }}>
      {capa !== "textos" ? <>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 40% at 50% 52%, ${m.secundario}33 0%, ${m.principal}10 45%, transparent 75%)` }} />
      {/* resplandor: el lienzo 3D es transparente, así que la sombra de color sigue la forma de las barras */}
      <AbsoluteFill style={{ opacity: entrada, filter: alta ? undefined : `drop-shadow(0 0 14px ${m.secundario}AA) drop-shadow(0 0 42px ${m.principal}55)` }}>
        <ThreeCanvas width={width} height={height} camera={{ fov: 34, near: 0.1, far: 200 }} gl={{ antialias: true }}>
          <Camara t={t} acciones={p.acciones} centro={largo / 2} dur={p.duracion} />
          <fog attach="fog" args={[m.fondo, 24, 50]} />
          {alta ? (
            <>
              <color attach="background" args={[m.fondo]} />
              <Entorno />
              <Brillo fuerza={0.75} radio={0.5} umbral={0.7} />
            </>
          ) : null}
          <ambientLight intensity={alta ? 0.25 : 0.55} />
          <directionalLight position={[6, 12, 8]} intensity={alta ? 1.1 : 1.6} />
          <pointLight position={[largo / 2, 6, 4]} intensity={30} color={m.secundario} />
          {/* plataforma */}
          {alta ? (
            // bloque de vidrio oscuro: la tapa es translúcida y deja ver el reflejo de las barras debajo
            <mesh position={[largo / 2, -1.3, 0]} material={materialesPlataforma}>
              <boxGeometry args={[largo + 2.2, 2.6, 2.6]} />
            </mesh>
          ) : (
            <mesh position={[largo / 2, -0.12, 0]}>
              <boxGeometry args={[largo + 2.2, 0.22, 2.6]} />
              <meshStandardMaterial color={m.superficie} roughness={0.6} metalness={0.2} />
            </mesh>
          )}
          {/* reflejo de las barras en el piso (más corto y tenue, como sobre vidrio pulido) */}
          {alta ? (
            <group scale={[1, -0.55, 1]}>
              {barras.map((b, i) => (
                <mesh key={i} position={[b.x, b.h / 2 + 0.02, -0.1]}>
                  <boxGeometry args={[ANCHO, b.h, ANCHO]} />
                  <meshBasicMaterial color={b.color} transparent opacity={0.22 * (1 - b.fuera)} depthWrite={false} fog />
                </mesh>
              ))}
            </group>
          ) : null}
          <mesh position={[largo / 2, 0.0, 1.31]}>
            <boxGeometry args={[largo + 2.2, 0.03, 0.03]} />
            <meshStandardMaterial color={m.principal} emissive={m.principal} emissiveIntensity={1.2} />
          </mesh>
          {/* micro-barras sobre el borde delantero */}
          {micro.map((mh, k) => {
            const x = -1 + (k / (micro.length - 1)) * (largo + 2);
            const vib = mh * (0.8 + 0.2 * Math.sin(t * 6 + k));
            return (
              <mesh key={k} position={[x, vib / 2, 1.0]}>
                <boxGeometry args={[0.05, vib, 0.05]} />
                <meshStandardMaterial color={m.principal} emissive={m.principal} emissiveIntensity={0.5} transparent opacity={0.55} />
              </mesh>
            );
          })}
          {/* barras */}
          {barras.map((b, i) => (
            <group key={i} position={[b.x, 0, -0.1]}>
              <mesh position={[0, b.h / 2, 0]}>
                <boxGeometry args={[ANCHO, b.h, ANCHO]} />
                {alta ? (
                  <meshPhysicalMaterial color={b.color} emissive={b.color} emissiveIntensity={0.16 + 1.6 * b.luz + 0.5 * b.error}
                    roughness={0.35} metalness={0} clearcoat={0.3} clearcoatRoughness={0.12} envMapIntensity={0.1}
                    transparent opacity={0.9 * (1 - b.fuera)} />
                ) : (
                  <meshStandardMaterial color={b.color} emissive={b.color} emissiveIntensity={0.28 + 1.4 * b.luz + 0.6 * b.error}
                    roughness={0.35} metalness={0.15} transparent opacity={0.92 * (1 - b.fuera)} />
                )}
              </mesh>
              {/* tapa luminosa */}
              <mesh position={[0, b.h + 0.012, 0]}>
                <boxGeometry args={[ANCHO * 1.02, 0.025, ANCHO * 1.02]} />
                <meshStandardMaterial color={alta ? b.color : "#ffffff"} emissive={b.color} emissiveIntensity={(alta ? 1.1 : 2) + 2 * b.golpe} transparent opacity={Math.min(1, b.h / 0.25) * (1 - b.fuera)} />
              </mesh>
            </group>
          ))}
          {/* techo */}
          {nivelTecho !== null ? (
            <group position={[largo / 2, nivelTecho * H + 0.03, -0.1]}>
              <mesh>
                <boxGeometry args={[largo + 2.6, 0.02, 2.2]} />
                <meshStandardMaterial color={m.error} emissive={m.error} emissiveIntensity={(alta ? 0.15 : 0.4) + 1.5 * golpe} transparent opacity={((alta ? 0.08 : 0.16) + 0.2 * golpe) * techoOp} />
              </mesh>
              {[-1.1, 1.1].map((z) => (
                <mesh key={z} position={[0, 0, z]}>
                  <boxGeometry args={[largo + 2.6, 0.04, 0.04]} />
                  <meshStandardMaterial color={m.error} emissive={m.error} emissiveIntensity={(1.5 + 3 * golpe) * techoOp} transparent opacity={techoOp} />
                </mesh>
              ))}
            </group>
          ) : null}
          {/* línea de luz que recorre la fila */}
          {barrido !== undefined ? (
            <mesh position={[barrido, H * 0.6, -0.1]}>
              <boxGeometry args={[0.05, H * 1.15, 1.9]} />
              <meshStandardMaterial color="#ffffff" emissive={m.acento} emissiveIntensity={2.5} transparent opacity={0.28} depthWrite={false} />
            </mesh>
          ) : null}
        </ThreeCanvas>
      </AbsoluteFill>
      {/* en calidad alta el lienzo es opaco: el halo de color de fondo se suma por encima, en modo pantalla */}
      {alta ? <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 40% at 50% 52%, ${m.secundario}40 0%, ${m.principal}14 45%, transparent 75%)`, mixBlendMode: "screen", opacity: entrada }} /> : null}
      {/* viñeta y desenfoque de profundidad en los bordes */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 55%, transparent 55%, ${m.fondo}F0 100%)` }} />
      </> : null}
      {c && capa !== "escena" ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: c.y ?? 1500, textAlign: "center", fontFamily: p.marca.tipografia && p.marca.tipografia !== "Inter" ? fuenteDe(p.marca) : fuente,
          opacity: interpolate(t, [c.t0 - 0.2, c.t0 + 0.2], [0, 1], clamp) }}>
          <div style={{ fontSize: 34, fontWeight: 500, color: m.texto, opacity: 0.55, letterSpacing: -0.3 }}>{c.etiqueta}</div>
          <div style={{ marginTop: 6, fontSize: 104, fontWeight: 800, letterSpacing: -3, lineHeight: 1.05,
            color: enTecho > 0.5 ? m.error : m.texto, textShadow: enTecho > 0.5 ? `0 0 40px ${m.error}88` : undefined }}>
            {c.prefijo ?? ""}{Math.round(valor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
            <span style={{ fontSize: 44, fontWeight: 500, opacity: 0.6, letterSpacing: -0.5 }}>{c.sufijo ?? ""}</span>
          </div>
          <div style={{ margin: "14px auto 0", height: 6, width: 260, borderRadius: 3, background: degradeCSS(m), opacity: 0.8 }} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
