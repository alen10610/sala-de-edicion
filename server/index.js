// Solo conecta rutas: la lógica está en server/modulos/.
import express from 'express';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { leerConfig, listarPiezas, buscarProyecto, archivoVersion, carpetasConfig } from './modulos/proyectos.js';
import { ESTADOS, leerRevision, cambiarEstado, agregarComentario, borrarComentario } from './modulos/revision.js';
import { leerCola, agregarPedido } from './modulos/cola.js';
import { miniatura } from './modulos/medios.js';
import * as biblioteca from './modulos/biblioteca.js';
import { explorar, dentroDeRaices, archivoPermitido, recordarElegidos } from './modulos/archivos.js';
import { crearPedidoDesdeCrudo } from './modulos/pedidos.js';
import { crearProyecto } from './modulos/proyectos.js';
import { cancelarPedido } from './modulos/cola.js';
import * as guion from './modulos/guion.js';
import * as fragmentos from './modulos/fragmentos.js';
import { aprobarYEntregar, carpetaEntrega } from './modulos/entregas.js';
import * as carruseles from './modulos/carruseles.js';
import * as guiones from './modulos/guiones.js';
import * as indicaciones from './modulos/indicaciones.js';
import * as motion from './modulos/motion.js';
import * as preguntas from './modulos/preguntas.js';
import * as variantes from './modulos/variantes.js';
import * as arranque from './modulos/arranque.js';
import * as equipo from './modulos/equipo.js';
import * as trabajo from './modulos/trabajo.js';
import * as uso from './modulos/uso.js';
import * as versiones from './modulos/versiones.js';
import * as conexiones from './modulos/conexiones.js';
import * as comunidad from './modulos/comunidad.js';

import { PUBLICA, PUERTO } from './modulos/ajustes.js';
biblioteca.migrarRecetasAMarcas(); // una sola vez: la receta de cada proyecto pasa a las preferencias de su marca
const app = express();
app.use(express.json({ limit: '20mb' })); // los guiones en .docx llegan en base64

const conProyecto = (fn) => (req, res) => {
  const proyecto = buscarProyecto(req.params.proyecto);
  if (!proyecto) return res.status(404).json({ error: 'Proyecto no encontrado' });
  try {
    res.json(fn(proyecto, req));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};

app.get('/api/config', (req, res) => res.json({ ...leerConfig(), carpetas: carpetasConfig(), estados: ESTADOS, primerArranque: !arranque.listo(), publica: PUBLICA }));
// Primer arranque de una instalación nueva (programas de la PC y carpeta de trabajo).
app.get('/api/arranque', async (req, res) => res.json(await arranque.estado()));
app.post('/api/arranque', (req, res) => { try { res.json(arranque.completar(req.body || {})); } catch (e) { res.status(400).json({ error: e.message }); } });
app.post('/api/elegir-archivos', async (req, res) => { try { const r = await arranque.elegirArchivos(req.body || {}); if (r.rutas.length) recordarElegidos(r.rutas); res.json(r); } catch (e) { res.status(400).json({ error: e.message }); } });
app.post('/api/elegir-carpeta', async (req, res) => { try { res.json(await arranque.elegirCarpeta(req.body || {})); } catch (e) { res.status(400).json({ error: e.message }); } });
// Modo equipo (datos compartidos por Supabase; ver modulos/equipo.js).
const conEquipo = (fn) => async (req, res) => { try { res.json(await fn(req.body || {}, req)); } catch (e) { res.status(e.status === 401 ? 401 : 400).json({ error: e.message }); } };
app.get('/api/equipo', conEquipo(() => equipo.estado()));
app.post('/api/equipo/supabase', conEquipo((b) => equipo.conectarSupabase(b.url, b.clave)));
app.post('/api/equipo/entrar', conEquipo((b) => equipo.entrar(b.email, b.contrasena)));
app.post('/api/equipo/crear-cuenta', conEquipo((b) => equipo.crearCuenta(b.email, b.contrasena)));
app.post('/api/equipo/salir', conEquipo(() => equipo.salir()));
app.post('/api/equipo/crear', conEquipo((b) => equipo.crearEquipo(b.nombre, b.miNombre)));
app.post('/api/equipo/unirse', conEquipo((b) => equipo.unirse({ equipoId: b.equipoId, raiz: b.raiz })));
app.post('/api/equipo/sincronizar', conEquipo(async () => { await equipo.sincronizar(); return equipo.estado(); }));
app.get('/api/equipo/miembros', conEquipo(() => equipo.miembros()));
app.post('/api/equipo/invitar', conEquipo((b) => equipo.invitar(b.email, b.nombre)));
app.delete('/api/equipo/invitaciones/:email', conEquipo((b, req) => equipo.quitarInvitacion(req.params.email)));
app.get('/api/proyectos/:proyecto/piezas', (req, res) => res.json(listarPiezas(req.params.proyecto) ?? []));

app.get('/api/proyectos/:proyecto/piezas/:pieza/revision', conProyecto((p, req) => leerRevision(p, req.params.pieza)));
app.put('/api/proyectos/:proyecto/piezas/:pieza/estado', conProyecto((p, req) => cambiarEstado(p, req.params.pieza, req.body.estado)));
app.post('/api/proyectos/:proyecto/piezas/:pieza/comentarios', conProyecto((p, req) => agregarComentario(p, req.params.pieza, req.body)));
app.delete('/api/proyectos/:proyecto/piezas/:pieza/comentarios/:id', conProyecto((p, req) => borrarComentario(p, req.params.pieza, req.params.id)));

app.post('/api/proyectos/:proyecto/piezas/:pieza/rehacer', conProyecto((p, req) => {
  const pieza = req.params.pieza;
  const version = Number(req.body.version) || 1;
  const comentarios = leerRevision(p, pieza).comentarios.filter((c) => c.version === version);
  if (!comentarios.some((c) => c.tipo === 'mal')) throw new Error('Dejá al menos un comentario ✗ antes de pedir que se rehaga');
  const pedido = agregarPedido({ tipo: 'rehacer', espacio: p.espacio, proyecto: p.id, pieza, version, comentarios });
  cambiarEstado(p, pieza, 'Rehacer');
  return pedido;
}));

app.get('/api/cola', (req, res) => res.json(leerCola()));

// Revisar → «Probar con…»: qué se usó en cada versión y pedido de variante (versión nueva con otro estilo, avatar, voz o música).
app.get('/api/proyectos/:proyecto/piezas/:pieza/variantes', conProyecto((p, req) => variantes.datosVariantes(p, req.params.pieza, Number(req.query.version) || 1)));
app.post('/api/proyectos/:proyecto/piezas/:pieza/variantes', conProyecto((p, req) => variantes.pedirVariante(p, req.params.pieza, req.body)));

app.get('/medios/:proyecto/:pieza/v:n.mp4', (req, res) => {
  const ruta = archivoVersion(req.params.proyecto, req.params.pieza, req.params.n);
  if (!ruta) return res.sendStatus(404);
  res.sendFile(ruta);
});

// «Abrir ubicación»: abre el Explorador de Windows con el archivo original de la versión ya marcado.
app.post('/api/proyectos/:proyecto/piezas/:pieza/mostrar-archivo', (req, res) => {
  const ruta = archivoVersion(req.params.proyecto, req.params.pieza, Number(req.body.version) || 1);
  if (!ruta) return res.status(404).json({ error: 'No encontré el archivo de esa versión' });
  const windows = path.win32.normalize(ruta);
  spawn('explorer.exe', [`/select,"${windows}"`], { windowsVerbatimArguments: true, detached: true, stdio: 'ignore' }).unref();
  res.json({ ruta: windows });
});

app.get('/medios/:proyecto/:pieza/v:n.jpg', async (req, res) => {
  const { proyecto, pieza, n } = req.params;
  const ruta = archivoVersion(proyecto, pieza, n);
  if (!ruta) return res.sendStatus(404);
  if (/\.png$/i.test(ruta)) return res.sendFile(ruta); // carruseles: la primera placa ya es la miniatura
  try {
    res.sendFile(await miniatura(ruta, `${proyecto}-${pieza}-v${n}`));
  } catch {
    res.sendStatus(500);
  }
});

// ---------- Biblioteca ----------
const responder = (fn) => (req, res) => {
  try {
    res.json(fn(req));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};

app.get('/api/marcas', responder(() => biblioteca.listarMarcas()));
app.put('/api/marcas/:id', responder((req) => biblioteca.guardarFichaMarca(req.params.id, req.body)));
app.post('/api/marcas', responder((req) => biblioteca.crearMarca(req.body)));
app.post('/api/marcas/:id/manual', responder((req) => biblioteca.cargarManual(req.params.id, req.body)));
app.post('/api/marcas/:id/imagen', responder((req) => { trabajo.demorar(); return biblioteca.subirImagenMarca(req.params.id, req.body); }));
app.post('/api/marcas-escanear', responder((req) => biblioteca.escanearCarpeta(req.body.carpeta)));
app.put('/api/marcas/:id/archivos', responder((req) => biblioteca.guardarArchivosMarca(req.params.id, req.body)));
app.put('/api/marcas/:id/preferencias', responder((req) => biblioteca.guardarPreferencias(req.params.id, req.body)));
app.post('/api/marcas/:id/brandbook', responder((req) => biblioteca.pedirBrandBook(req.params.id, req.body)));
app.get('/api/estilos', responder(() => biblioteca.listarEstilos()));
app.post('/api/estilos', responder((req) => biblioteca.registrarEstilo(req.body)));
app.post('/api/estilos/:id/duplicar', responder((req) => biblioteca.duplicarEstilo(req.params.id, req.body.nombre)));
app.post('/api/estilos/:id/cambios', responder((req) => biblioteca.pedirCambioEstilo(req.params.id, req.body.cambios)));
app.post('/api/estilos-nuevo', responder((req) => biblioteca.pedirEstiloNuevo(req.body)));
// Cambiar de versión reinicia la Sala: no mientras Claude trabaja.
const sinTrabajo = () => { if (trabajo.trabajando()) throw new Error('Claude está trabajando en un pedido. Esperá a que termine o detenelo desde «Cola del editor».'); };
app.get('/api/versiones', responder(() => versiones.estado()));
app.post('/api/versiones/guardar', responder((req) => versiones.guardar(req.body.nombre)));
app.post('/api/versiones/volver', responder((req) => { sinTrabajo(); return versiones.volver(req.body.destino); }));
app.post('/api/versiones/actualizar', responder(() => { sinTrabajo(); return versiones.actualizar(); }));
app.post('/api/versiones/buscar', responder(() => versiones.buscarActualizaciones()));
app.get('/api/actualizacion', responder(() => versiones.novedades()));
app.get('/api/conexiones/claude', conEquipo(() => conexiones.estadoClaude()));
app.post('/api/conexiones/claude-codigo', conEquipo((b) => conexiones.codigoLogin(b.codigo)));
app.post('/api/conexiones/claude', conEquipo(() => conexiones.conectarClaude()));
app.get('/api/conexiones/herramientas', conEquipo((_, req) => conexiones.herramientas({ forzar: req.query.forzar === '1' })));
app.get('/api/herramientas', responder(() => biblioteca.HERRAMIENTAS));
app.put('/api/estilos/:id', responder((req) => biblioteca.actualizarEstilo(req.params.id, req.body)));
app.put('/api/estilos/:id/ficha', responder((req) => biblioteca.guardarFichaEstilo(req.params.id, req.body.texto)));
app.put('/api/estilos/:id/parametros/:clave', responder((req) => biblioteca.guardarParametrosEstilo(req.params.id, req.params.clave, req.body.valor)));
app.get('/api/reglas', responder(() => biblioteca.listarReglas()));
app.post('/api/reglas', responder((req) => biblioteca.crearRegla(req.body)));
app.get('/api/reglas-puntos', responder(() => biblioteca.puntosReglas()));
app.post('/api/reglas-puntos', responder(() => biblioteca.guardarPuntoReglas()));
app.post('/api/reglas-volver', responder((req) => biblioteca.volverReglas(String(req.body.id))));
app.put('/api/reglas/:id', responder((req) => biblioteca.actualizarRegla(req.params.id, req.body)));
app.delete('/api/reglas/:id', responder((req) => biblioteca.borrarRegla(req.params.id)));
app.get('/api/propuestas', responder(() => biblioteca.listarPropuestas()));
app.post('/api/propuestas/:id/descartar', responder((req) => biblioteca.descartarPropuesta(req.params.id)));
app.get('/api/recetas/:proyecto', responder((req) => biblioteca.leerReceta(req.params.proyecto)));
app.put('/api/recetas/:proyecto', responder((req) => biblioteca.guardarReceta(req.params.proyecto, req.body)));
app.get('/api/recetas/:proyecto/efectiva', responder((req) => biblioteca.recetaEfectiva(req.params.proyecto)));

app.get('/biblioteca/marca/:id/:cual', (req, res) => {
  const ruta = biblioteca.archivoMarca(req.params.id, req.params.cual);
  ruta ? res.sendFile(ruta) : res.sendStatus(404);
});
app.get('/biblioteca/estilo/:id/miniatura', async (req, res) => {
  const ruta = biblioteca.archivoEstilo(req.params.id, 'miniatura');
  if (ruta) return res.sendFile(ruta);
  const muestra = biblioteca.archivoEstilo(req.params.id, 'muestra', 0);
  if (!muestra) return res.sendStatus(404);
  try {
    res.sendFile(await miniatura(muestra, `estilo-${req.params.id}`));
  } catch {
    res.sendStatus(500);
  }
});
app.get('/biblioteca/estilo/:id/muestra/:n', (req, res) => {
  const ruta = biblioteca.archivoEstilo(req.params.id, 'muestra', req.params.n);
  ruta ? res.sendFile(ruta) : res.sendStatus(404);
});

// ---------- Desde crudo (etapa 3) ----------
app.get('/api/archivos', responder((req) => explorar(req.query.ruta)));
app.post('/api/espacios/:espacio/proyectos', responder((req) => {
  if (!req.body.carpeta || !dentroDeRaices(req.body.carpeta)) throw new Error('Elegí una carpeta dentro de las permitidas');
  return crearProyecto(req.params.espacio, req.body);
}));
app.get('/crudo', (req, res) => {
  const ruta = archivoPermitido(req.query.ruta);
  ruta ? res.sendFile(ruta) : res.sendStatus(404);
});
app.post('/api/proyectos/:proyecto/pedidos', responder((req) => crearPedidoDesdeCrudo(req.params.proyecto, req.body)));
app.delete('/api/cola/:id', responder((req) => cancelarPedido(req.params.id)));

// ---------- Preguntas del editor y trabajo de Claude de fondo ----------
app.post('/api/cola/:id/preguntas', responder((req) => preguntas.preguntar(req.params.id, req.body)));
app.post('/api/cola/:id/respuestas', responder((req) => preguntas.responder(req.params.id, req.body)));
app.get('/api/cola-procesar', responder(() => trabajo.estado()));
app.post('/api/cola-procesar', responder((req) => trabajo.procesar(req.body?.pedido)));
app.post('/api/cola-detener', responder(() => trabajo.detener()));
// Comunidad: la Sala pública manda comentarios; la Sala principal los lee.
app.get('/api/comunidad', conEquipo(() => comunidad.estado()));
app.post('/api/comunidad', conEquipo((b) => comunidad.enviar(b)));
app.get('/api/comunidad/buzon', conEquipo(() => comunidad.buzon()));
app.post('/api/comunidad/buzon', conEquipo((b) => comunidad.marcar(b)));
app.get('/api/uso', conEquipo((_, req) => uso.uso(trabajo.ejecutableClaude(), req.query.ya === '1')));
app.put('/api/cola-ajustes', responder((req) => trabajo.ajustar(req.body)));

// ---------- Desde guion (etapa 4) ----------
app.get('/api/catalogos', responder(() => guion.catalogos()));
app.post('/api/favoritas', responder((req) => guion.guardarFavorita(req.body)));
app.delete('/api/favoritas/:id', responder((req) => guion.borrarFavorita(req.params.id)));
app.post('/api/avatares', responder((req) => guion.agregarAvatarFavorito(req.body)));
app.delete('/api/avatares/:id', responder((req) => guion.quitarAvatarFavorito(req.params.id)));
app.post('/api/stock', responder((req) => guion.listarStock(req.body.carpetas || [])));
app.post('/api/proyectos/:proyecto/pedidos-guion', responder((req) => guion.crearPedidoDesdeGuion(req.params.proyecto, req.body)));
app.get('/miniatura', async (req, res) => {
  const ruta = archivoPermitido(req.query.ruta);
  if (!ruta) return res.sendStatus(404);
  if (/\.(jpe?g|png|webp)$/i.test(ruta)) return res.sendFile(ruta);
  try {
    res.sendFile(await miniatura(ruta, guion.claveMiniatura(ruta)));
  } catch {
    res.sendStatus(500);
  }
});

// ---------- Entrega al aprobar (etapa 5) y fragmentos de la semana ----------
app.post('/api/proyectos/:proyecto/piezas/:pieza/aprobar', responder((req) => aprobarYEntregar(req.params.proyecto, req.params.pieza, req.body.version)));
app.get('/api/proyectos/:proyecto/entregas', conProyecto((p) => ({ carpeta: carpetaEntrega(p) })));
app.get('/api/proyectos/:proyecto/fragmentos', responder((req) => fragmentos.listarSemanas(req.params.proyecto)));
app.get('/api/proyectos/:proyecto/fragmentos/semana', responder((req) => fragmentos.leerSemana(req.params.proyecto, req.query.archivo)));
app.post('/api/proyectos/:proyecto/fragmentos/pedido', responder((req) => fragmentos.pedirFragmentos(req.params.proyecto, req.body)));

// ---------- Editar: bandeja de guiones y pedidos de edición (también los usan los agentes) ----------
const responderAsync = (fn) => async (req, res) => {
  try {
    res.json(await fn(req));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};
app.get('/api/guiones', responder((req) => guiones.listarGuiones({ estado: req.query.estado })));
app.post('/api/guiones', responderAsync((req) => guiones.crearGuion(req.body)));
app.put('/api/guiones/:id', responder((req) => guiones.actualizarGuion(req.params.id, req.body)));
app.delete('/api/guiones/:id', responder((req) => guiones.borrarGuion(req.params.id)));
app.post('/api/ediciones', responder((req) => guiones.crearEdicion(req.body)));
app.post('/api/indicaciones/audio', responderAsync((req) => indicaciones.guardarNotaDeVoz(req.body)));
app.get('/indicacion-audio', (req, res) => {
  const r = indicaciones.rutaAudio(req.query.ruta);
  return r ? res.sendFile(r) : res.status(404).end();
});

// ---------- Motion: catálogo de recursos de motion ----------
app.get('/api/motion', responder(() => motion.listarMotion()));
app.put('/api/motion/:id', responder((req) => motion.actualizarMotion(req.params.id, req.body)));
app.get('/motion/:id/vista.mp4', (req, res) => {
  const ruta = motion.archivoVista(req.params.id);
  ruta ? res.sendFile(ruta) : res.sendStatus(404);
});

// ---------- Carruseles ----------
app.get('/api/proyectos/:proyecto/piezas/:pieza/placas/:n', conProyecto((p, req) => carruseles.placas(p, req.params.pieza, req.params.n)));
app.post('/api/proyectos/:proyecto/carruseles', conProyecto((p, req) => carruseles.pedirCarrusel(p, req.body)));
app.get('/placa/:proyecto/:pieza/v:n/:placa', (req, res) => {
  const p = buscarProyecto(req.params.proyecto);
  const ruta = p?.tipo === 'carruseles' && carruseles.archivoPlaca(p, req.params.pieza, req.params.n, req.params.placa);
  ruta ? res.sendFile(ruta) : res.sendStatus(404);
});

const DIST = path.resolve(import.meta.dirname, '../dist');
app.use(express.static(DIST));
app.get('*', (req, res) => res.sendFile(path.join(DIST, 'index.html')));

try { biblioteca.separarTocados(); } catch (e) { console.error('No se pudieron separar los estilos modificados:', e.message); }
app.listen(PUERTO, '127.0.0.1', () => { console.log(`Sala de Edición → http://localhost:${PUERTO}`); equipo.iniciar(); trabajo.iniciar(); conexiones.refrescarSkills(); versiones.vigilar(); });
