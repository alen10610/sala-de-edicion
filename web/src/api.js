// Llamadas al servidor.
async function pedir(url, opciones = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opciones,
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  const datos = await res.json().catch(() => ({}));
  if (res.status === 404 && !datos.error) {
    // La pantalla es más nueva que el servidor: le falta esta función hasta que se reinicie.
    throw new Error('El servidor de la app está desactualizado: cerrá la ventana del servidor y abrí de nuevo «Abrir Sala de Edicion».');
  }
  if (!res.ok) throw new Error(datos.error || 'Error del servidor');
  return datos;
}

export const conexiones = {
  claude: () => pedir('/api/conexiones/claude'),
  codigoClaude: (codigo) => pedir('/api/conexiones/claude-codigo', { method: 'POST', body: { codigo } }),
  conectarClaude: () => pedir('/api/conexiones/claude', { method: 'POST' }),
  herramientas: (forzar) => pedir(`/api/conexiones/herramientas${forzar ? '?forzar=1' : ''}`),
};

export const comunidad = {
  estado: () => pedir('/api/comunidad'),
  enviar: (datos) => pedir('/api/comunidad', { method: 'POST', body: datos }),
  buzon: () => pedir('/api/comunidad/buzon'),
  marcar: (id, estado) => pedir('/api/comunidad/buzon', { method: 'POST', body: { id, estado } }),
};

export const versiones = {
  novedades: () => pedir('/api/actualizacion'),
  estado: () => pedir('/api/versiones'),
  guardar: (nombre) => pedir('/api/versiones/guardar', { method: 'POST', body: { nombre } }),
  volver: (destino) => pedir('/api/versiones/volver', { method: 'POST', body: { destino } }),
  actualizar: () => pedir('/api/versiones/actualizar', { method: 'POST' }),
  buscar: () => pedir('/api/versiones/buscar', { method: 'POST' }),
};

export const equipo = {
  estado: () => pedir('/api/equipo'),
  conectarSupabase: (url, clave) => pedir('/api/equipo/supabase', { method: 'POST', body: { url, clave } }),
  entrar: (email, contrasena) => pedir('/api/equipo/entrar', { method: 'POST', body: { email, contrasena } }),
  crearCuenta: (email, contrasena) => pedir('/api/equipo/crear-cuenta', { method: 'POST', body: { email, contrasena } }),
  salir: () => pedir('/api/equipo/salir', { method: 'POST' }),
  crear: (nombre, miNombre) => pedir('/api/equipo/crear', { method: 'POST', body: { nombre, miNombre } }),
  unirse: (equipoId, raiz) => pedir('/api/equipo/unirse', { method: 'POST', body: { equipoId, raiz } }),
  sincronizar: () => pedir('/api/equipo/sincronizar', { method: 'POST' }),
  miembros: () => pedir('/api/equipo/miembros'),
  invitar: (email, nombre) => pedir('/api/equipo/invitar', { method: 'POST', body: { email, nombre } }),
  quitarInvitacion: (email) => pedir(`/api/equipo/invitaciones/${encodeURIComponent(email)}`, { method: 'DELETE' }),
};

const base = (proyecto, pieza) => `/api/proyectos/${proyecto}/piezas/${pieza}`;

export const api = {
  config: () => pedir('/api/config'),
  arranque: () => pedir('/api/arranque'),
  elegirArchivos: (titulo) => pedir('/api/elegir-archivos', { method: 'POST', body: { titulo } }),
  elegirCarpeta: (titulo, inicio) => pedir('/api/elegir-carpeta', { method: 'POST', body: { titulo, inicio } }),
  completarArranque: (datos) => pedir('/api/arranque', { method: 'POST', body: datos }),
  piezas: (proyecto) => pedir(`/api/proyectos/${proyecto}/piezas`),
  revision: (proyecto, pieza) => pedir(`${base(proyecto, pieza)}/revision`),
  cambiarEstado: (proyecto, pieza, estado) => pedir(`${base(proyecto, pieza)}/estado`, { method: 'PUT', body: { estado } }),
  comentar: (proyecto, pieza, datos) => pedir(`${base(proyecto, pieza)}/comentarios`, { method: 'POST', body: datos }),
  borrarComentario: (proyecto, pieza, id) => pedir(`${base(proyecto, pieza)}/comentarios/${id}`, { method: 'DELETE' }),
  rehacer: (proyecto, pieza, version) => pedir(`${base(proyecto, pieza)}/rehacer`, { method: 'POST', body: { version } }),
  variantes: (proyecto, pieza, version) => pedir(`${base(proyecto, pieza)}/variantes?version=${version}`),
  pedirVariante: (proyecto, pieza, datos) => pedir(`${base(proyecto, pieza)}/variantes`, { method: 'POST', body: datos }),
  cola: () => pedir('/api/cola'),
  responderPreguntas: (id, respuestas) => pedir(`/api/cola/${id}/respuestas`, { method: 'POST', body: { respuestas } }),
  estadoProcesar: () => pedir('/api/cola-procesar'),
  procesarCola: (pedido) => pedir('/api/cola-procesar', { method: 'POST', body: { pedido } }),
  detenerCola: () => pedir('/api/cola-detener', { method: 'POST' }),
  uso: (ya) => pedir(`/api/uso${ya ? '?ya=1' : ''}`),
  ajustarCola: (ajustes) => pedir('/api/cola-ajustes', { method: 'PUT', body: ajustes }),
};

const json = (metodo, body) => ({ method: metodo, body });

export const biblioteca = {
  marcas: () => pedir('/api/marcas'),
  guardarMarca: (id, ficha) => pedir(`/api/marcas/${id}`, json('PUT', ficha)),
  crearMarca: (datos) => pedir('/api/marcas', json('POST', datos)),
  subirImagenMarca: (id, datos) => pedir(`/api/marcas/${id}/imagen`, json('POST', datos)),
  cargarManual: (id, datos) => pedir(`/api/marcas/${id}/manual`, json('POST', datos)),
  escanearCarpeta: (carpeta) => pedir('/api/marcas-escanear', json('POST', { carpeta })),
  guardarArchivosMarca: (id, cambios) => pedir(`/api/marcas/${id}/archivos`, json('PUT', cambios)),
  guardarPreferencias: (id, prefs) => pedir(`/api/marcas/${id}/preferencias`, json('PUT', prefs)),
  pedirBrandBook: (id, datos = {}) => pedir(`/api/marcas/${id}/brandbook`, json('POST', datos)),
  estilos: () => pedir('/api/estilos'),
  guardarFichaEstilo: (id, texto) => pedir(`/api/estilos/${id}/ficha`, json('PUT', { texto })),
  guardarParametros: (id, clave, valor) => pedir(`/api/estilos/${id}/parametros/${clave}`, json('PUT', { valor })),
  actualizarEstilo: (id, cambios) => pedir(`/api/estilos/${id}`, json('PUT', cambios)),
  duplicarEstilo: (id, nombre) => pedir(`/api/estilos/${id}/duplicar`, json('POST', { nombre })),
  pedirCambioEstilo: (id, cambios) => pedir(`/api/estilos/${id}/cambios`, json('POST', { cambios })),
  pedirEstiloNuevo: (datos) => pedir('/api/estilos-nuevo', json('POST', datos)),
  herramientas: () => pedir('/api/herramientas'),
  reglas: () => pedir('/api/reglas'),
  puntosReglas: () => pedir('/api/reglas-puntos'),
  guardarPuntoReglas: () => pedir('/api/reglas-puntos', { method: 'POST' }),
  volverReglas: (id) => pedir('/api/reglas-volver', json('POST', { id })),
  crearRegla: (datos) => pedir('/api/reglas', json('POST', datos)),
  actualizarRegla: (id, cambios) => pedir(`/api/reglas/${id}`, json('PUT', cambios)),
  borrarRegla: (id) => pedir(`/api/reglas/${id}`, { method: 'DELETE' }),
  propuestas: () => pedir('/api/propuestas'),
  descartarPropuesta: (id) => pedir(`/api/propuestas/${id}/descartar`, { method: 'POST' }),
  receta: (proyecto) => pedir(`/api/recetas/${proyecto}`),
  guardarReceta: (proyecto, receta) => pedir(`/api/recetas/${proyecto}`, json('PUT', receta)),
  recetaEfectiva: (proyecto) => pedir(`/api/recetas/${proyecto}/efectiva`),
};

export const crudo = {
  explorar: (ruta) => pedir(`/api/archivos${ruta ? `?ruta=${encodeURIComponent(ruta)}` : ''}`),
  crearProyecto: (espacio, datos) => pedir(`/api/espacios/${espacio}/proyectos`, json('POST', datos)),
  crearPedido: (proyecto, datos) => pedir(`/api/proyectos/${proyecto}/pedidos`, json('POST', datos)),
  cancelarPedido: (id) => pedir(`/api/cola/${id}`, { method: 'DELETE' }),
};
export const guion = {
  catalogos: () => pedir('/api/catalogos'),
  guardarFavorita: (datos) => pedir('/api/favoritas', json('POST', datos)),
  borrarFavorita: (id) => pedir(`/api/favoritas/${id}`, { method: 'DELETE' }),
  agregarAvatar: (enlace, nombre) => pedir('/api/avatares', json('POST', { enlace, nombre })),
  quitarAvatar: (id) => pedir(`/api/avatares/${id}`, { method: 'DELETE' }),
  stock: (carpetas) => pedir('/api/stock', json('POST', { carpetas })),
  crearPedido: (proyecto, datos) => pedir(`/api/proyectos/${proyecto}/pedidos-guion`, json('POST', datos)),
};
export const entregas = {
  aprobar: (proyecto, pieza, version) => pedir(`/api/proyectos/${proyecto}/piezas/${pieza}/aprobar`, json('POST', { version })),
  carpeta: (proyecto) => pedir(`/api/proyectos/${proyecto}/entregas`),
  mostrarArchivo: (proyecto, pieza, version) => pedir(`/api/proyectos/${proyecto}/piezas/${pieza}/mostrar-archivo`, json('POST', { version })),
};
export const fragmentos = {
  semanas: (proyecto) => pedir(`/api/proyectos/${proyecto}/fragmentos`),
  semana: (proyecto, archivo) => pedir(`/api/proyectos/${proyecto}/fragmentos/semana?archivo=${encodeURIComponent(archivo)}`),
  pedir: (proyecto, datos) => pedir(`/api/proyectos/${proyecto}/fragmentos/pedido`, json('POST', datos)),
};

export const motion = {
  listar: () => pedir('/api/motion'),
  actualizar: (id, cambios) => pedir(`/api/motion/${id}`, json('PUT', cambios)),
};
export const urlVistaMotion = (id) => `/motion/${id}/vista.mp4`;

export const urlMiniaturaArchivo = (ruta) => `/miniatura?ruta=${encodeURIComponent(ruta)}`;

export const urlCrudo = (ruta) => `/crudo?ruta=${encodeURIComponent(ruta)}`;

export const urlLogo = (id) => `/biblioteca/marca/${id}/logo`;
export const urlManual = (id) => `/biblioteca/marca/${id}/manual`;
export const urlBrief = (id) => `/biblioteca/marca/${id}/brief`;
export const urlMiniaturaEstilo = (id) => `/biblioteca/estilo/${id}/miniatura`;
export const urlMuestraEstilo = (id, n) => `/biblioteca/estilo/${id}/muestra/${n}`;

export const urlVideo = (proyecto, pieza, n) => `/medios/${proyecto}/${pieza}/v${n}.mp4`;
export const urlMiniatura = (proyecto, pieza, n) => `/medios/${proyecto}/${pieza}/v${n}.jpg`;

export function formatoTiempo(seg) {
  if (seg == null || Number.isNaN(seg)) return '–';
  const m = Math.floor(seg / 60);
  const s = (seg % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

export const carruseles = {
  placas: (proyecto, pieza, n) => pedir(`/api/proyectos/${proyecto}/piezas/${pieza}/placas/${n}`),
  pedir: (proyecto, datos) => pedir(`/api/proyectos/${proyecto}/carruseles`, json('POST', datos)),
};
export const editar = {
  guiones: (estado) => pedir(`/api/guiones${estado ? `?estado=${estado}` : ''}`),
  crearGuion: (datos) => pedir('/api/guiones', json('POST', datos)),
  actualizarGuion: (id, cambios) => pedir(`/api/guiones/${id}`, json('PUT', cambios)),
  borrarGuion: (id) => pedir(`/api/guiones/${id}`, { method: 'DELETE' }),
  mandar: (datos) => pedir('/api/ediciones', json('POST', datos)),
  notaDeVoz: (datos) => pedir('/api/indicaciones/audio', json('POST', datos)),
};
export const urlPlaca =(proyecto, pieza, n, placa) => `/placa/${proyecto}/${pieza}/v${n}/${placa}`;
