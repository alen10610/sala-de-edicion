---
name: sala-de-edicion
description: Trabajar con la Sala de Edición instalada en esta PC (app para editar videos con estilos, marcas y guiones). Usar cuando la persona mencione «la Sala», «Sala de Edición», «procesá la cola», pida editar un video con un estilo o una marca de la Sala, revisar pedidos, actualizar avatares y voces, o crear y modificar estilos de edición.
---

# Sala de Edición

La Sala está instalada en `{SALA}` y corre en http://localhost:4321. Si no responde, pedile a la persona que la abra con el acceso directo «Sala de Edición» del escritorio.

1. Antes de trabajar, leé `{SALA}\CLAUDE.md`: explica las reglas, la cola, el motor de video y las herramientas externas. Las rutas que menciona son relativas a esa carpeta.
2. Según lo que pida la persona:
   - **Editar los videos pendientes** («procesá la cola»): sección «Cola» de ese archivo.
   - **Crear o modificar un estilo:** skill `crear-estilo`.
   - **«Actualizá avatares y voces»:** sección «Catálogos de avatares y voces».
3. **En la Sala solo se modifican los estilos propios** (`motor/src/mios/`; los originales se duplican antes, ver `crear-estilo`), las piezas de cada video (`motor/src/piezas/`, `motor/public/`) y los datos de la persona (`datos/`). No cambies el programa (`server/`, `web/`, instaladores, estilos del paquete), tampoco con comandos: las actualizaciones lo reemplazan. Si piden otro cambio en la app, explicá esto y ofrecé resolverlo con un estilo propio.
