// Dónde viven los datos de esta instalación de la Sala.
// Por defecto, la carpeta datos/ del repositorio (la Sala de Alen).
// Otra instalación (colaborador, comunidad, prueba) puede usar otra carpeta con la variable SALA_DATOS.
import fs from 'node:fs';
import path from 'node:path';

export const RAIZ_SALA = path.resolve(import.meta.dirname, '../..');
export const DATOS = path.resolve(process.env.SALA_DATOS || path.join(RAIZ_SALA, 'datos'));
export const enDatos = (...partes) => path.join(DATOS, ...partes);
// Versión pública (la que se descarga): solo se modifican los estilos; el resto llega con las actualizaciones.
export const PUBLICA = fs.existsSync(path.join(RAIZ_SALA, 'novedades.json'));
export const PUERTO = Number(process.env.SALA_PUERTO) || 4321;

// Instalación nueva: copia de plantilla/ los archivos que falten (nunca pisa los existentes).
export const PLANTILLA = path.join(RAIZ_SALA, 'plantilla');
function sembrar(origen, destino) {
  if (!fs.existsSync(origen)) return;
  fs.mkdirSync(destino, { recursive: true });
  for (const ent of fs.readdirSync(origen, { withFileTypes: true })) {
    const o = path.join(origen, ent.name), d = path.join(destino, ent.name);
    if (ent.isDirectory()) sembrar(o, d);
    else if (!fs.existsSync(d)) fs.copyFileSync(o, d);
  }
}
sembrar(PLANTILLA, DATOS);
