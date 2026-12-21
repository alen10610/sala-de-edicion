# Tutorial por pasos con neón



**Se adapta a la marca** (roles de `pedido.tema`). El verde lima del original pasa a ser `principal`. Las pastillas y las insignias llevan el texto en el color principal muy oscurecido.

## Reglas del estilo (pedidas por Alen)
1. **Apertura con objetos 3D DETRÁS de la persona.** Son objetos bien terminados (PNG recortados) que:
   - entran desde los costados con desenfoque;
   - flotan con un vaivén lento;
   - tienen sombra y halo del color de la marca.

   Va también un arco de luz girando en una esquina. Todo eso va en una capa `detras`, que la persona tapa. Objetos disponibles en `public/anuncios/comun/objetos/`: megáfono, celular, diana, avión de papel, cohete y globos de chat. Son 3D en blanco y negro, sin texto, generados con IA y recortados con rembg. Para sumar otros: generarlos con fondo blanco liso, sin texto, y recortarlos igual.
2. **Iconografía cuidada** (las flechas SIEMPRE apuntan a algo):
   - **baldosas de ícono:** cuadrado oscuro con borde y brillo neón, ícono blanco, insignia numerada y rótulo;
   - **flechas curvas y chispitas dibujadas a mano** que se trazan al aparecer. Cada flecha se define por dónde nace y a qué objetivo señala (`desde` / `hacia`), con la punta orientada hacia ese objetivo;
   - **pastillas resaltadas:** fondo del color principal, texto oscuro y, si va, un ícono al costado.

   Todo está en `src/lote/iconos.tsx`.
3. **Vuelta a la persona** (el segundo 13 del 8-2), al terminar una placa y volver a cámara:
   - primero SUBE la persona recortada, sin fondo, desde abajo y por encima de la placa (~0,5 s);
   - después la placa se desvanece y se completa su fondo real (~0,4 s).

   **Solo para volver a la persona: nunca con objetos** (se probó con la diana y el celular y a Alen le quedó mal). Está en la base común (`vueltaPersona: true` en el anuncio, usa `persona.webm`), así que la puede usar cualquier estilo con persona.
4. **Placas de al menos 2,5 s.** Si van seguidas, la siguiente entra encima de la anterior sin pasar por negro.

## Cómo es
- **Persona abajo, encabezado arriba:**
  - progreso «1 — 2 — 3», donde el paso actual late con brillo;
  - número grande y título en dos tamaños (línea chica blanca y línea grande del color principal).
- **Paso con dos opciones:** una baldosa numerada a cada costado de la cabeza (detrás de la persona), con una flecha a mano desde el título y chispitas.
- **Lo que dicen todos:** pastilla con el texto entre comillas y una tachadura roja que se dibuja.
- **Placa de número:**
  - objeto 3D grande abajo a la izquierda;
  - «NO.» + número enorme con brillo arriba a la derecha;
  - pastilla abajo.
- **Placa de celular:**
  - celular inclinado con el anuncio;
  - arriba, «NO.x» y la pastilla del paso con su ícono, que cambian con cada uno;
  - flecha a mano hacia el celular;
  - baldosa numerada flotando en la esquina.
- **Cierre:** un avión de papel cruza detrás de la persona y abajo va la pastilla «▶ Ver el video» con dos flechas a mano que la señalan.
- **Sin subtítulo corrido:** el texto vive en el encabezado, las pastillas y las placas.

## Tiempos medidos en los originales
- Tomas a cámara de 2 a 5 s entre placas.
- Placas de celular de 5 a 9 s.
- Vuelta a la persona: persona sin fondo ~0,4 s → fondo real ~0,3 s.
- La mano con el número dura ~0,8 s en el original. **Acá la placa dura como mínimo 2,5 s.**

## Código
- Estilo: `motor/src/lote/j.tsx`.
- Base común: `src/lote/base.tsx`.
- Íconos y objetos: `src/lote/iconos.tsx`.
- Muestras: `MuestraJ-Alen` y `MuestraJ-Ave`.

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Objetos 3D detrás de la persona:** del tema del guion. Prompt base: «objeto 3D [X] estilo render, blanco y negro, de tres cuartos, luz de estudio, fondo blanco liso, sin texto». Recorte con `scripts/recortar_objeto.py`. Los de `public/anuncios/comun/objetos/` son de la muestra.
- **Baldosas de ícono:** el ícono de cada paso según lo que se dice. Si no está en `src/lote/iconos.tsx`, se dibuja uno nuevo ahí (mismo trazo).
- **Celular y fotos del paso:** material de la marca (anuncios, capturas, fotos de obra); si falta, IA del tema.

## Zona segura de anuncios (14/12/2026, aprobado por Alen)
Todo el texto entre y=270 e y=1250 (regla general): la persona baja 120 px (`bajar: 120`): título y puntos 1-2-3 arriba de la cabeza; pastillas y «Ver el video» en y≈1150.
