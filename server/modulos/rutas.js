// Dónde viven las piezas de cada tipo de proyecto.
// - reels:  <carpeta>/trabajo/<pieza>/  (clip.json + hacer_reel.py; versiones en <carpeta>/exportados/)
// - piezas: <carpeta>/piezas/<pieza>/   (pieza.json; versiones en <pieza>/versiones/<nombre> vN.mp4)
// - carruseles: <carpeta>/carruseles/sala/<pieza>/ (solo revision.json; placas en <carpeta>/exportados/carruseles/<nombre>[ vN]/)
import path from 'node:path';

const SUBCARPETA = { reels: 'trabajo', piezas: 'piezas', carruseles: path.join('carruseles', 'sala') };

export function carpetaPieza(proyecto, piezaId) {
  if (!/^[\w-]+$/.test(piezaId)) throw new Error('Pieza inválida');
  return path.join(proyecto.carpeta, SUBCARPETA[proyecto.tipo] || 'piezas', piezaId);
}

// Id estable a partir de un nombre: minúsculas, sin acentos, guiones.
export const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
