// Número 3D REAL (Three.js): texto extruido con bisel, material brillante del color de la marca, luz de entorno con
// reflejos y brillo. Entra «desde la cámara» (grande, cerca y desenfocado) y se asienta; después gira y flota apenas.
// `flat` (sin mapeo de tonos): si no, Three lava el color y el azul de la marca sale celeste pálido.
// Fuente: public/anuncios/o/fuente3d.json (Segoe UI Black, solo números y «º»), generada con scripts/fuente_3d.py.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Color, MeshPhysicalMaterial, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FontLoader, type Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { Audio } from "@remotion/media";
import { Sequence } from "remotion";

const FUENTE = "anuncios/o/fuente3d.json";
let cache: Font | null = null;
const usarFuente = () => {
  const [f, setF] = useState<Font | null>(cache);
  const [h] = useState(() => (cache ? null : delayRender("fuente 3D")));
  useEffect(() => {
    if (cache || h === null) return;
    fetch(staticFile(FUENTE)).then((r) => r.json()).then((j) => { cache = new FontLoader().parse(j); setF(cache); continueRender(h); });
  }, [h]);
  return f;
};

const Entorno: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => { env.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
};

const Texto: React.FC<{ t: string; color: string; font: Font; giro: number; z: number; escala: number }> = ({ t, color, font, giro, z, escala }) => {
  const geo = useMemo(() => {
    const g = new TextGeometry(t, { font, size: 1, depth: 0.32, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.035, bevelSegments: 6 });
    g.center();
    return g;
  }, [t, font]);
  const mat = useMemo(() => new MeshPhysicalMaterial({ color: new Color(color), metalness: 0.05, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.22, emissive: new Color(color), emissiveIntensity: 0.05 }), [color]);
  return <mesh geometry={geo} material={mat} rotation={[0.08, giro, -0.04]} position={[0, 0, z]} scale={escala} />;
};

/** Número 3D detrás de la persona. `y` = altura del centro (px), `alto` = altura aproximada del número (px). */
export const Numero3D: React.FC<{ t: string; color: string; y?: number; alto?: number; dur: number; sonido?: string }> = ({ t, color, y = 330, alto = 370, dur, sonido }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const font = usarFuente();
  const k = interpolate(f, [0, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - (1 - x) ** 3 });
  const sale = interpolate(f, [dur - 10, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const giro = -0.35 + 0.35 * k + Math.sin(f / 40) * 0.12;
  const z = (1 - k) * 4.5; // viene desde la cámara
  // cámara a 10 de distancia con fov 30: 1 unidad ≈ alto visible / 5.36 → escala para que el número mida `alto` px
  const escala = (alto / height) * 5.36 * 1.3;
  const flota = Math.sin(f / 30) * 0.04;
  return (
    <AbsoluteFill style={{ opacity: sale * Math.min(1, k * 2), filter: k < 1 ? `blur(${(1 - k) * 14}px)` : undefined }}>
      {font && (
        <ThreeCanvas width={width} height={height} flat linear camera={{ fov: 30, position: [0, 0, 10] }} gl={{ alpha: true, antialias: true }} style={{ position: "absolute", top: y - height / 2 }}>
          <Entorno />
          <ambientLight intensity={0.12} />
          <directionalLight position={[3, 4, 5]} intensity={1.0} />
          <directionalLight position={[-4, -1, 3]} intensity={0.35} color="#ffffff" />
          <group position={[0, flota, 0]}><Texto t={t} color={color} font={font} giro={giro} z={z} escala={escala} /></group>
        </ThreeCanvas>
      )}
      {sonido && <Sequence from={2} durationInFrames={60} layout="none"><Audio src={staticFile(sonido)} /></Sequence>}
    </AbsoluteFill>
  );
};
