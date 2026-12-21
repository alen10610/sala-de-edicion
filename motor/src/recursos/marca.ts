// Paleta de marca que reciben TODOS los recursos. Se arma desde el brandbook de cada cliente.
// Ningún recurso tiene colores fijos: todo sale de acá.
export type Marca = {
  id: string;
  nombre: string;
  fondo: string;      // fondo de las escenas de gráficos
  superficie: string; // tarjetas, plataformas, bases
  principal: string;  // color principal de la marca
  secundario: string; // segundo color (el degradado va principal → secundario → acento)
  acento: string;     // tercer color / destacados
  error: string;      // lo que está mal, lo que se quita, el límite
  texto: string;      // texto principal
  tipografia: string; // familia de Google Fonts (cargada en cada recurso)
};

export const MARCAS: Record<string, Marca> = {
  neon: {
    id: "neon", nombre: "Neón (referencia)",
    fondo: "#0A0A12", superficie: "#161622", principal: "#54A9EF", secundario: "#7C61F6", acento: "#EE9355",
    error: "#E0569B", texto: "#FFFFFF", tipografia: "Inter",
  },
  alen: {
    id: "alen", nombre: "Alen Antoniazzi",
    fondo: "#0B0D12", superficie: "#171B24", principal: "#549EFF", secundario: "#7FB8FF", acento: "#FFFFFF",
    error: "#FF5A5A", texto: "#FFFFFF", tipografia: "Inter",
  },
};

/** Mezcla lineal entre dos colores hex (k entre 0 y 1). */
export const mezclar = (a: string, b: string, k: number) => {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * Math.min(1, Math.max(0, k))));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
};

/** Color del degradado de marca en la posición k (0 = principal, 0,5 = secundario, 1 = acento). */
export const degradeEn = (m: Marca, k: number) =>
  k < 0.5 ? mezclar(m.principal, m.secundario, k * 2) : mezclar(m.secundario, m.acento, (k - 0.5) * 2);

export const degradeCSS = (m: Marca, ang = 90) => `linear-gradient(${ang}deg, ${m.principal} 0%, ${m.secundario} 50%, ${m.acento} 100%)`;
