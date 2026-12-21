import React, { useLayoutEffect, useMemo } from "react";
import { interpolate, random, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color } from "three";
import { Marca } from "../marca";
import { clamp, frena, suave, useT } from "../piezas";

// RECURSO "particulas-forma" (referencia: 1:02-1:06, cerebro de partículas que "se instala").
// Una nube de partículas que se ordena en una forma (por ahora: "cerebro"), gira lento, suelta chorros hacia abajo
// (hacia una ventana o lo que haya debajo), puede pasar al color de error y al final se deshace hacia arriba.

export type ParticulasProps = {
  marca: Marca;
  forma: "cerebro";
  formar: number;                 // t en que la nube se ordena en la forma
  chorrear?: [number, number];    // t0, t1 de los chorros hacia abajo
  error?: number;                 // t en que pasa al color de error
  deshacer?: number;              // t en que se desarma y se va
  alto?: number;                  // alto del lienzo en px (ancho = el del video)
  bajada?: number;                // cuánto caen los chorros (px)
};

const N = 5200;
const CH = 700; // partículas de los chorros

/** Puntos sobre la superficie de un cerebro: dos hemisferios con pliegues y la cisura en el medio. */
const puntosCerebro = () => {
  const p = new Float32Array(N * 3);
  let intento = 0;
  for (let i = 0; i < N; i++) {
    // los puntos se concentran sobre las crestas de los pliegues (circunvoluciones): así se ven las líneas del cerebro
    let s = 1, u = 0, th = 0;
    for (;;) {
      intento++;
      s = random(`h${intento}`) < 0.5 ? -1 : 1;
      u = random(`u${intento}`) * 2 - 1;
      th = random(`t${intento}`) * Math.PI * 2;
      const cresta = Math.sin(7 * th + 5 * u + s) + 0.8 * Math.sin(11 * u - 2 * th) + 0.5 * Math.sin(17 * th + 9 * u);
      if (Math.abs(cresta) < 0.32 || random(`r${intento}`) < 0.12) break;
    }
    const q = Math.sqrt(1 - u * u);
    let x = q * Math.cos(th), y = u, z = q * Math.sin(th);
    // cara interna aplanada contra la cisura (como un cerebro real)
    if (x * s < -0.55) x = -s * 0.55;
    const pliegue = 1 + 0.075 * Math.sin(9 * th + 4 * u) + 0.05 * Math.sin(15 * u + 3 * th) + 0.03 * Math.sin(23 * th);
    x = (x * 0.66 * pliegue + s * 0.42);
    y = y * 0.86 * pliegue;
    z = z * 1.18 * pliegue;
    if (y < -0.55) y = -0.55 + (y + 0.55) * 0.35; // base aplanada
    p[i * 3] = x; p[i * 3 + 1] = y + 0.05; p[i * 3 + 2] = z;
  }
  return p;
};

const Camara: React.FC<{ t: number }> = ({ t }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    const a = 0.25 * Math.sin(t * 0.35) + t * 0.06;
    camera.position.set(Math.sin(a) * 6.3, 3.9, Math.cos(a) * 6.3);
    camera.lookAt(0, -0.25, 0);
    camera.updateProjectionMatrix();
  }, [camera, t]);
  return null;
};

export const ParticulasForma: React.FC<ParticulasProps> = (p) => {
  const t = useT();
  const { width } = useVideoConfig();
  const alto = p.alto ?? 1000;
  const m = p.marca;

  const { geo, base, nube, fase, chGeo, chBase, punto } = useMemo(() => {
    const destino = puntosCerebro();
    const n = new Float32Array(N * 3), f = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      n[i * 3] = (random(`nx${i}`) - 0.5) * 9; n[i * 3 + 1] = (random(`ny${i}`) - 0.5) * 6; n[i * 3 + 2] = (random(`nz${i}`) - 0.5) * 6;
      f[i] = random(`f${i}`);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(N * 3), 3));
    const cb = new Float32Array(CH * 4); // x, z de salida, velocidad, fase
    for (let i = 0; i < CH; i++) {
      cb[i * 4] = (random(`cx${i}`) - 0.5) * 1.6; cb[i * 4 + 1] = (random(`cz${i}`) - 0.5) * 1.2;
      cb[i * 4 + 2] = 0.7 + random(`cv${i}`) * 0.9; cb[i * 4 + 3] = random(`cf${i}`);
    }
    const cg = new BufferGeometry();
    cg.setAttribute("position", new BufferAttribute(new Float32Array(CH * 3), 3));
    // textura de punto redondo y suave
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const cx = cv.getContext("2d")!; const gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
    return { geo: g, base: destino, nube: n, fase: f, chGeo: cg, chBase: cb, punto: new CanvasTexture(cv) };
  }, []);

  // estado de este cuadro
  const k = interpolate(t, [p.formar, p.formar + 0.9], [0, 1], { ...clamp, easing: frena });
  const rojo = p.error !== undefined ? interpolate(t, [p.error, p.error + 0.6], [0, 1], { ...clamp, easing: suave }) : 0;
  const fuera = p.deshacer !== undefined ? interpolate(t, [p.deshacer, p.deshacer + 0.7], [0, 1], { ...clamp, easing: suave }) : 0;
  const c1 = new Color(m.principal), c2 = new Color(m.secundario), ce = new Color(m.error);
  const pos = geo.getAttribute("position") as BufferAttribute;
  const col = geo.getAttribute("color") as BufferAttribute;
  for (let i = 0; i < N; i++) {
    const ki = Math.min(1, Math.max(0, k * 1.35 - fase[i] * 0.35)); // llegan escalonadas
    const vib = 0.025 * Math.sin(t * 3 + fase[i] * 40);
    let x = nube[i * 3] + (base[i * 3] - nube[i * 3]) * ki + vib;
    let y = nube[i * 3 + 1] + (base[i * 3 + 1] - nube[i * 3 + 1]) * ki + vib;
    let z = nube[i * 3 + 2] + (base[i * 3 + 2] - nube[i * 3 + 2]) * ki;
    if (fuera > 0) { const d = fuera * (1.5 + fase[i] * 3); x *= 1 + fuera * 0.6; y += d; z *= 1 + fuera * 0.6; }
    pos.setXYZ(i, x, y, z);
    const mz = (base[i * 3 + 2] / 1.3 + 1) / 2; // degradado de marca de adelante hacia atrás
    const c = c1.clone().lerp(c2, mz).lerp(ce, rojo * (0.6 + 0.4 * fase[i]));
    const luz = 0.55 + 0.45 * ki;
    col.setXYZ(i, c.r * luz, c.g * luz, c.b * luz);
  }
  pos.needsUpdate = true; col.needsUpdate = true;

  // chorros: salen de la base del cerebro y caen
  const bajada = (p.bajada ?? 360) / (alto / 4.4); // px → unidades (aprox. con fov 35 a distancia 7,2)
  const chOp = p.chorrear ? interpolate(t, [p.chorrear[0], p.chorrear[0] + 0.3, p.chorrear[1] - 0.2, p.chorrear[1]], [0, 1, 1, 0], clamp) : 0;
  const cpos = chGeo.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < CH; i++) {
    const ciclo = ((t * chBase[i * 4 + 2] * 0.9 + chBase[i * 4 + 3]) % 1);
    cpos.setXYZ(i, chBase[i * 4] * (1 - 0.4 * ciclo), -0.55 - ciclo * bajada, chBase[i * 4 + 1] * (1 - 0.6 * ciclo));
  }
  cpos.needsUpdate = true;

  const op = interpolate(t, [p.formar - 0.6, p.formar], [0, 1], clamp) * (1 - fuera);
  const glow = rojo > 0.5 ? m.error : m.principal;

  return (
    <div style={{ position: "absolute", left: 0, right: 0, height: alto, opacity: op,
      filter: `drop-shadow(0 0 10px ${glow}AA) drop-shadow(0 0 30px ${glow}55)` }}>
      <ThreeCanvas width={width} height={alto} camera={{ fov: 35, near: 0.1, far: 100 }} gl={{ antialias: true, alpha: true }}>
        <Camara t={t} />
        <points geometry={geo}>
          <pointsMaterial vertexColors size={0.055} map={punto} transparent depthWrite={false} blending={AdditiveBlending} sizeAttenuation />
        </points>
        {chOp > 0 ? (
          <points geometry={chGeo}>
            <pointsMaterial color={rojo > 0.5 ? m.error : m.secundario} size={0.04} map={punto} transparent opacity={0.85 * chOp}
              depthWrite={false} blending={AdditiveBlending} sizeAttenuation />
          </points>
        ) : null}
      </ThreeCanvas>
    </div>
  );
};
