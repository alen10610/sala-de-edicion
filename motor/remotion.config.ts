/**
 * Configuración de Remotion del motor de estilos.
 * Todas las opciones: https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

// Archivos temporales de los renders dentro del motor (cada render copia public/ ahí).
// Si tu disco principal es chico, cambiá esta carpeta por una de otro disco.
const TEMP_RENDERS = join(process.cwd(), ".temp-renders");
mkdirSync(TEMP_RENDERS, { recursive: true });
process.env.TEMP = TEMP_RENDERS;
process.env.TMP = TEMP_RENDERS;

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
