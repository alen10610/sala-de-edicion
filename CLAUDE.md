# Sala de Edición — instrucciones para Claude

App local para ordenar las ediciones de video: cargás un guion, elegís estilo y marca, y Claude edita.
Se abre con `Abrir Sala de Edicion.bat` (o `npm start`) → http://localhost:4321

Todo lo de esta instalación (marcas, cola, guiones, reglas propias, configuración) vive en `datos/` y no se comparte.
Las carpetas de esta PC están en `datos/config.json` → `carpetas` (`trabajo`, `musica`, `clientes`…).

## Lo que manda en cada edición

1. Las **indicaciones** del pedido y las **respuestas** a preguntas.
2. Las **reglas** (`GET /api/reglas`), de la que más manda a la que menos: marca > estilo > tipo > general.
3. La **ficha del estilo** (`GET /api/estilos` → `ficha`; archivo en `estilos/<id>/ficha.md`).
4. El **brand book** de la marca (`GET /api/marcas` → `ficha`: colores, letras, tono, qué no decir).

## Estilos y motor

- Cada estilo tiene su ficha en `estilos/<id>/ficha.md`: qué es, cómo se arma, receta de recursos y reglas propias.
- El código de los estilos está en `motor/` (proyecto de Remotion). La primera vez: `cd motor && npm install`.
- Cada pieza se arma en `motor/src/piezas/<pieza>.tsx` usando el motor del estilo (p. ej. `AnuncioBase` de `motor/src/lote/base.tsx`, `ReelSobrio` de `motor/src/sobrio/ReelSobrio.tsx`) y se registra en `motor/src/piezas/index.tsx` (nunca en `Root.tsx`). Los archivos `muestra*` y `motor/src/lote/j.tsx`… son ejemplos de cómo se armó cada muestra (sus videos no vienen en el paquete).
- El material de la pieza (toma base, voz, recortes, recursos) va en `motor/public/piezas/<pieza>/`.
- Scripts de apoyo (Python, desde la carpeta de la Sala):
  - `python motor/scripts/transcribir.py audio.wav palabras.json` (tiempos por palabra; el audio en wav mono 16 kHz).
  - `python motor/scripts/recortar_persona.py base.mp4 persona.webm` (persona sin fondo, para textos detrás).
  - `python motor/scripts/seguir_cara.py base.mp4 base.cara.json` (zoom centrado en la cara).
  - `python motor/scripts/recortar_objeto.py <imagen o carpeta> <salida>` (objetos sin fondo).
  - `python motor/scripts/mezcla_sfx.py` (prepara efectos y música para que no tapen la voz).
  - `python motor/scripts/revisar_video.py <video>` (revisión antes de entregar: textos fuera de zona, sobre la boca, volumen).
  - Dependencias: `pip install -r motor/scripts/requisitos.txt`.
- Render: `cd motor && npx remotion render <Composicion> out/<nombre>.mp4`. Los estilos con 3D necesitan `--gl=angle --concurrency=2 --timeout=180000`.
- **Efectos y música:** el paquete no trae sonidos. Se usan los de `motor/public/anuncios/comun/sfx/` y la carpeta de música de la instalación (`carpetas.musica`). Si faltan, avisar en una pregunta del pedido.
- **Recursos visuales por guion:** el estilo pone la línea (composición, movimiento, tratamiento, colores de la marca); el guion pone el contenido. Cada pieza arma su propio kit: primero material real de la marca (sus carpetas de stock), si falta se genera con IA siguiendo la «Receta de recursos» de la ficha. Anotar cada recurso en `recursos.json` de la pieza (`{frase, concepto, tipo, prompt, archivo, origen}`).

## Imágenes con IA: qué herramienta usar

Generar imágenes con IA, orden por calidad (todos los estilos): 1) Nano Banana 3 en HeyGen; 2) Nano Banana 3 en Higgsfield; 3) Magnific, con el mejor modelo que incluya el plan (Nano Banana 3 si es pago; el cupo diario si es gratis); 4) Hugging Face (FLUX), gratis. Se usa la primera que esté conectada y con saldo. Si no está conectada, no tiene créditos o falla dos veces, se pasa sola a la siguiente, sin frenar el video. Mirar el saldo antes de empezar: si HeyGen también hace la voz o el avatar de ese video, reservar esos créditos y generar las imágenes con la siguiente. Todas las imágenes de un mismo video salen de la misma herramienta, salvo que se corte a mitad de camino, y siempre con la receta del estilo. Si la receta edita sobre una imagen de referencia, el reemplazo tiene que aceptar referencias. Si ninguna sirve, dejar una pregunta en el pedido.

En `recursos.json` anotar en cada recurso `herramienta` (cuál se usó) y, si se cambió, por qué. Al terminar, decir en la nota de la versión con qué se generaron las imágenes. Si la persona cambió esta regla en Sala → Reglas, manda la suya.

## Herramientas externas (conectores de Claude, con la cuenta de cada uno)

Voz (ElevenLabs), avatar (HeyGen), imágenes (ver arriba) y tomas de video con IA (Higgsfield) se usan con los conectores de Claude. Usar solo los que la persona tenga conectados. Ver `docs/conectores.md`.
- Higgsfield: para tomas o imágenes que falten en el material real; ver el costo antes de generar.
- Artlist: música, efectos y stock con licencia, cuando la persona no puso archivos propios.
- Canva: para traer logos y diseños que la persona ya tiene; no para armar el video.
- HeyGen: mandar siempre el motor de voz explícito (`voiceSettings.engine_settings`), nunca dejarlo sin indicar.
- ElevenLabs: modelo `eleven_v4`.
- Todo texto visible en imágenes o videos generados: en español real y legible; si no hace falta texto, pedir que no haya ninguno.
- Antes de gastar créditos en varias piezas, hacer una primero y dejarla en «Para revisar».

## Cola («procesá la cola»)

`datos/cola.json` → pedidos con `estado: "pendiente"`. La Sala los manda sola a Claude Code, de fondo y de a uno; la persona ve en el panel las frases cortas que escribís mientras trabajás.

Para cada pedido: ponerlo en `"en proceso"`, leer lo que manda (arriba), editar, exportar y dejar la pieza en «Para revisar»; al terminar, `"hecho"`.

- **Nombre de los videos:** cada versión se guarda como `<nombre de la pieza> vN.mp4` en `<carpeta del proyecto>/piezas/<id>/versiones/`, con `pieza.json` (`{"nombre", "serie", "estilo"}`) y `revision.json` en «Para revisar» con una nota de qué se hizo.
- **`modo: "guion"`** (pantalla Editar): `marca`, `guion`, `estilo` (`"proponer"` = elegilo y explicá por qué), `voz` y `avatar` (`"proponer"` = elegí según la marca y el estilo), `crudos` + `usoCrudo` (`continua`: se edita sobre esa toma; `partes`: tomas que se intercalan), `stock.carpetas` (carpetas de la PC o links de Google Drive: bajar ese material con el conector de Drive), `musica` (`{ archivo }` = usarlo sí o sí; `{ nota }` = preferencia), `tema` (colores y letras de la marca para los estilos adaptables), `sinMarca: true` (no eligió marca: usar los colores y las letras del ejemplo del estilo, o sea `tema` vacío en el motor; nunca el logo, el nombre ni los datos que aparezcan en ese ejemplo), `estilosMotion` e `indicaciones` (mandan sobre lo elegido en los pasos; si hay `audio` sin texto, transcribirlo).
- **`transcribir: true`** (Editar → «Subir mi video»): la persona ya se filmó. Transcribir el crudo con Whisper, corregir la transcripción (si vino texto en `piezas[0].guion`, usarlo solo para escribir bien nombres y términos: los subtítulos dicen lo que se dijo, no lo que decía el guion), sacar silencios largos y tomas repetidas, y editar sobre esa toma con el estilo elegido y subtítulos sincronizados. La voz y la imagen son las reales: nada de avatar ni voz generada.
- **`presenta`** (Editar → «Escribir el guion»): `"avatar"` = lo cuenta un avatar con voz generada; `"motion"` = voz en off con motion graphics, sin persona en cámara. Si no viene, elegir según el estilo, el guion y la marca.
- **`tipo: "variante"`** (Revisar → «Probar con…»): misma pieza cambiando solo lo pedido (`cambios`: estilo, avatar, voz, música). Exportar como versión siguiente y anotar en `pieza.json` → `usado.<N>` = `{ estilo, voz, avatar, musica }`.
- **`tipo: "rehacer"`**: leer los comentarios ✗ de la versión (y los ✓ como cosas a conservar), corregir y exportar la versión siguiente.
- **`modo: "manual"`** (Marcas → «Armar brand book»): leer el manual, el brief, el logo y las fotos de la marca y completar su `marca.json` (colores, letras, tono, cliente ideal, qué no decir). Lo que no se sepa, marcarlo «para confirmar». Si el pedido trae `instagram`, seguí la skill `manual-instagram` (`.claude/skills/manual-instagram/SKILL.md`): el manual sale de los últimos 30 posteos y reels.
- **Preguntas:** si aparece una duda que solo la persona puede resolver, `POST /api/cola/<id>/preguntas` `{ "preguntas": [{ "texto", "contexto"?, "opciones"?: ["A", "B"] }] }` y seguir con otro pedido. Al retomar, leer siempre `preguntas[].respuesta`.
- **`tipo: "estilo"`** (Creador de estilos): crear un estilo nuevo o, si trae `cambios`, modificar el que indica `estilo.id`, siguiendo la skill `crear-estilo` (`.claude/skills/crear-estilo/SKILL.md`).
- **Entrega:** el botón «Aprobar y entregar» de la app copia la versión a la carpeta de entrega sola; no hace falta Claude.

## Catálogos de avatares y voces

`datos/catalogos/avatares.json` y `voces.json`. Cuando digan **«actualizá avatares y voces»**: traer los avatares propios de HeyGen (`list_avatar_looks`, ownership private) y las voces de ElevenLabs (`creative_list_voices`) y reescribir los dos archivos, conservando los grupos `uso` y `favoritos`.

## Estilos propios

La persona puede crear estilos nuevos desde Sala → Creador de estilos (queda en la cola) o pidiéndolo en el chat («creá un estilo nuevo con estos videos»). En los dos casos seguí la skill `crear-estilo`. Todo el estilo vive en `motor/src/mios/<id>/` y su ficha en `datos/estilos-fichas/`.

**Los estilos originales de la Sala (`original: true` en `GET /api/estilos`) no se modifican nunca**, aunque lo pidan en el chat. Se duplican: `POST /api/estilos/<id>/duplicar` `{ "nombre": "…" }` devuelve la copia, con su propio `id`, y el cambio se hace ahí. Explicale a la persona que el original queda como estaba y cómo se llama su copia. `base` dice de qué estilo sale una copia: usa ese motor hasta que un cambio necesite tocar el código; ahí se copia a `motor/src/mios/<id de la copia>/`.

## Qué se puede modificar

Solo los **estilos propios** (creados o duplicados). Los originales y el programa (`server/`, `web/`, `estilos/`, `plantilla/`, instaladores y el resto de `motor/`) no se cambian, ni con herramientas de edición ni con comandos: llegan igual para todos con las actualizaciones, que los reemplazan. Si piden otro cambio en la app, explicá esto y ofrecé resolverlo con un estilo propio.


- Antes de modificar un estilo, guardá un punto: `POST /api/versiones/guardar` `{ "nombre": "Antes de …" }`. Si la persona quiere deshacer, Sala → Versiones (o `POST /api/versiones/volver` con el hash, o `"original"`).

- Tocar solo lo que se pidió.
- `datos/` nunca va al repositorio.
- Las actualizaciones las instala la persona desde la Sala («Descargar e instalar»); conservan `datos/`, `motor/src/mios/` y `motor/src/piezas/`. Los estilos originales se actualizan; las copias de la persona no cambian.
