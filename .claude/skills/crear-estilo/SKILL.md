---
name: crear-estilo
description: Crear o modificar un estilo de edición para la Sala de Edición a partir de videos de referencia y una descripción (ficha, motor en Remotion, muestra y registro en el catálogo). Usar cuando la cola tenga un pedido con tipo "estilo", o cuando la persona pida «creá un estilo nuevo», «armá un estilo como este video» o «sumá este estilo a la Sala».
---

# Crear un estilo nuevo en la Sala

Carpeta de la Sala: `{SALA}` (todas las rutas de abajo son relativas a ella). La Sala corre en http://localhost:4321 (si no responde, pedí que la abran con el acceso directo «Sala de Edición»).

Un estilo es la **línea** de edición (composición, ritmo, movimiento, tipografía, tratamiento, sonido). El contenido lo pone cada guion. El objetivo es que cualquier guion de cualquier marca se pueda editar con este estilo y se vea como las referencias.

## 0. Datos del pedido

- Desde la cola: `datos/cola.json`, pedido con `tipo: "estilo"` → `estilo.id`, `estilo.nombre`, `descripcion`, `referencias` (archivos de la PC o links), `formato`, `adaptable`. Ponelo en `"en proceso"`.
- Pedido directo en el chat: pedí nombre, qué le gusta de las referencias y las referencias. Elegí un `id` corto en minúsculas con guiones.
- Links (Instagram, YouTube, Drive): bajalos si podés (Drive con su conector); si no, pedí el archivo con una pregunta del pedido (`POST /api/cola/<id>/preguntas`).

## 1. Analizar las referencias (antes de programar nada)

Por cada video, en una carpeta de trabajo `motor/public/mios/<id>/ref/`:
- Cortes y ritmo: `ffmpeg -i ref.mp4 -vf "select='gt(scene,0.25)',showinfo" -f null -` → anotá cuánto dura cada plano y cada placa.
- Fotogramas: uno cada 0,5 s (`ffmpeg -i ref.mp4 -vf fps=2 f_%03d.jpg`) y mirá **todos**, y a 10 fps en las transiciones.
- Anotá: encuadre de la persona, dónde va el subtítulo (cuántas palabras, letra, color, cómo entra), titulares, gráficos y su animación, transiciones, zooms, color de acentos, qué va detrás o delante de la persona, música y efectos.
- Separá lo que es **del estilo** (se repite) de lo que es **del contenido** de ese video (no se copia).

## 2. Escribir la ficha

Markdown con estas secciones (es lo que va a leer Claude cada vez que edite con este estilo):
- `# <Nombre>` y un párrafo de qué es.
- `## Qué tiene`: cada recurso visual con medidas y tiempos (posición en 1080x1920, tamaño de letra, duración de entradas y salidas).
- `## Reglas`: lo que siempre o nunca se hace en este estilo.
- `## Receta de recursos`: cómo se generan las imágenes o tomas que pida el estilo (prompt base, fondo, luz, tratamiento), para que todos los recursos parezcan de la misma familia.
- `## Código`: dónde está el motor y cómo se usa en una pieza.
- `## Sonido`: música y efectos (qué tipo, a qué volumen respecto de la voz).
Si el pedido dice `adaptable`, los colores y las letras salen de `pedido.tema` (los de cada marca), no fijos.

## 3. Programar el motor

- Carpeta: `motor/src/mios/<id>/`. Todo el estilo vive ahí (así «Volver a la versión original» no lo toca).
- Reusá lo que ya existe antes de escribir de cero: `motor/src/lote/base.tsx` (`AnuncioBase`: cámara con zoom suave, subtítulos, capas detrás de la persona, placas), `motor/src/lote/comun.tsx` (letras que entran sin cortarse), `motor/src/lote/iconos.tsx`, `motor/src/recursos/` (motions listos).
- Componente principal `Reel<Algo>.tsx` que recibe el anuncio (toma base, palabras con tiempos, escenas) y una `muestra.tsx` con datos de ejemplo.
- Registrá la composición de la muestra en `motor/src/mios/index.tsx` (`Estilo-<id>`), nunca en `Root.tsx`.
- Material de la muestra en `motor/public/mios/<id>/` (no va al repositorio).

## 4. Reglas que valen para todos los estilos

Leé `GET /api/reglas` (las generales mandan). Las principales:
- Textos solo entre y=270 e y=1250 (1080x1920) y nada importante a la derecha de x=960 (zona segura de anuncios).
- Zooms y movimientos suaves y continuos, sin saltos de encuadre. Textos que entran y salen con fundido.
- Lo que se dice aparece escrito una sola vez (si va en un gráfico, sale del subtítulo).
- Subtítulos debajo del mentón, nunca sobre la boca. Ningún texto pisa a otro.
- Sin letras ni palabras colgadas en los titulares. Flechas que apuntan a algo concreto.
- Placas a pantalla completa: nunca menos de 2,5 s.
- Sin corrección de color sobre las tomas reales.

## 5. Muestra, revisión y registro

1. Render: `cd motor && npx remotion render Estilo-<id> out/<id>-muestra.mp4` (con 3D: `--gl=angle --concurrency=2 --timeout=180000`).
2. Revisión: `python motor/scripts/revisar_video.py motor/out/<id>-muestra.mp4` y mirá fotogramas cada medio segundo. Corregí hasta que no haya avisos.
3. Copiá la muestra a `datos/estilos-muestras/<id>/muestra.mp4` y sacá una miniatura: `ffmpeg -ss 2 -i muestra.mp4 -frames:v 1 -vf scale=540:-2 miniatura.jpg` en la misma carpeta.
4. Registrá el estilo: `POST http://localhost:4321/api/estilos` con JSON
   `{ "id", "nombre", "resumen" (una o dos frases), "formato", "adaptable", "ficha" (el markdown completo), "muestras": ["<ruta absoluta de la muestra>"], "miniatura": "<ruta absoluta>", "herramientas": [{ "id": "remotion", "uso": "..." }] }`.
5. Pedido de la cola en `"hecho"` con una nota corta de qué se hizo. Avisale a la persona que mire la muestra en Sala → Creador de estilos → Mis estilos, que desde ahí puede pedir cambios, y que lo pruebe con un guion en Editar.
6. Guardá un punto en Sala → Versiones (o `POST /api/versiones/guardar` con `{ "nombre": "Estilo nuevo: <nombre>" }`).

## Modificar un estilo que ya existe

Desde la cola: pedido `tipo: "estilo"` con `cambios` (qué cambiar, en palabras de la persona) y `estilo.id`.

1. Guardá un punto (`POST /api/versiones/guardar` con `{ "nombre": "Antes de cambiar <estilo>" }`).
2. Si el estilo es un original de la Sala (`original: true` en `GET /api/estilos`), no se toca: duplicalo con `POST /api/estilos/<id>/duplicar` `{ "nombre" }` y seguí con el `id` de la copia. Los pedidos de la cola ya vienen sobre una copia.
3. Si la copia tiene `base` y todavía no tiene carpeta en `motor/src/mios/<id>/`, copiá ahí el motor de `base` (la sección «Código» de la ficha dice cuál es), registrá su muestra en `motor/src/mios/index.tsx` y trabajá sobre esos archivos. Si el cambio es solo de la ficha, no hace falta. Si ya tiene su carpeta, editalo ahí.
4. Cambiá solo lo que pidió la persona, actualizá la ficha (también «Código» si copiaste el motor) y renderizá la muestra de nuevo (paso 5).
5. Registralo con el `id` de la copia (`POST /api/estilos`). Si usás el de un original, la Sala lo rechaza.

Nunca edites los archivos originales del paquete ni el programa: las actualizaciones los reemplazan.
