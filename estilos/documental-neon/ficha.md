# Relato con palabras de neón


Es un relato de negocios: la historia de McDonald's.

**Se adapta a la marca:**
- el verde neón del original pasa a ser `principal`;
- el cierre usa el logo de la marca (Sala → Marcas → logo, en su versión blanca), o el nombre de la marca si no hay logo.

## Reglas del estilo
1. **Imágenes de apoyo del tema, no de stock genérico.**
   - Se generan con IA para cada frase del guion: escenas concretas de lo que se dice.
   - Llevan texto en español real o ninguno, y se revisan antes de usarlas.
   - Antes de usarlas se pasan por `scripts/imagen_impresa.py`, que las deja en 1080x1920 y las convierte a blanco y negro con contraste (`<nombre>_gris.jpg`).
2. **Tratamiento impreso:**
   - blanco y negro con contraste;
   - trama de puntos (semitono);
   - textura de papel (grano);
   - viñeta;
   - **una luz del color de la marca** que entra desde un costado (en el original, el único color fuerte de cada imagen).
   - Solo sobre las imágenes de apoyo: **nunca sobre la cámara de Alen**.
3. **Movimiento de cámara en cada imagen:** acercamiento (1,04 → 1,16), leve giro y desplazamiento lateral, alternando el sentido.
4. **Textos sobre las imágenes**, una de dos opciones:
   - **Bloque de neón en dos pesos:** palabras chicas finas (60 px) y palabras clave grandes (128 px), del color principal con brillo. Aparecen palabra por palabra cuando se dicen, encendiéndose como un tubo de neón. Mientras está, no va subtítulo.
   - **Rótulo de nombre anclado al sujeto:** comilla y nombre en neón, y un descriptor en cursiva debajo («“Ray Kroc / empresario»). **No repite lo que se dice**, y el subtítulo sigue debajo.
5. **Subtítulo sobre la cámara en dos registros:** las palabras clave en MAYÚSCULA condensada y negrita (80 px), el resto normal (52 px), debajo del mentón.
6. **Dato de neón al costado del cuerpo** cuando se nombra un número o un año («1956»), con su zumbido.
7. **Transiciones:**
   - **entre dos imágenes:** destello del color de la marca que se abre sobre la imagen que sale (~0,4 s) y whoosh;
   - **al volver a cámara:** la transición favorita de Alen, la persona recortada que sube y después aparece su fondo (`vueltaPersona`).
8. **Cierre:** degradé del color de la marca con líneas diagonales que se deslizan, y el logo que aparece con glitch de separación de color (~0,6 s). Debajo, «▶ Ver el video».
9. **Sonido** (mezclado con `mezcla_sfx.py`, ~-22 dB y medios recortados):
   - subida al entrar cada imagen;
   - zumbido de tubo de neón en cada texto de neón;
   - whoosh en los destellos;
   - golpe suave en el cierre.

   Los archivos están en `public/anuncios/k/sfx/` (sacados de Mister Horse).
10. **Ritmo:** una imagen de apoyo cada 3 a 8 s, de 2,5 a 4 s cada una (mínimo 2,5 s). Puede haber 2 o 3 imágenes seguidas, unidas con destello.

## Lo que no se copia del original
- La frase con la persona en blanco y negro es corrección de color sobre la cámara. Esa frase va sobre una imagen de apoyo.
- Las luces verdes del set son parte del estudio, no de la edición.

## Código
- Estilo: `motor/src/lote/k.tsx`, sobre la base común `src/lote/base.tsx`.
- Imágenes de la muestra: `public/anuncios/k/` (pareja, mujer, obra, presupuestos y arquitecto, generadas con IA).
- Muestras: `MuestraK-Alen` (con el logo de Alen) y `MuestraK-Ave`.

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- Ya funciona así: una imagen IA por frase con escenas concretas de lo que se dice, pasada por `scripts/imagen_impresa.py`. Los objetos de neón y las cifras salen del guion.
- Prompt base: «fotografía documental de [escena de la frase], encuadre vertical, luz natural con contraste, sin texto». La luz del color de la marca la pone el código.

## Zona segura de anuncios (14/12/2026, aprobado por Alen)
Todo el texto entre y=270 e y=1250 (regla general): el bloque de neón y los rótulos de nombre quedan entre y 270 y 1250.
