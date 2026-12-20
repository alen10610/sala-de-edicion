// Carpetas de esta instalación (config.json → "carpetas", con valores por defecto del servidor).
// App las fija apenas carga la configuración, antes de mostrar cualquier sección.
export const carpetas = { trabajo: '', musica: '', referencias: '', clientes: '', grabaciones: '' };
export const fijarCarpetas = (c) => Object.assign(carpetas, c || {});
