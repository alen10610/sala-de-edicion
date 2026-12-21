# Motion editorial sin persona



**SIN persona:** solo la voz (de un avatar o de Alen) y motion graphics.

**Se adapta a la marca:** acentos en `principal`, letras de la marca.

## Cómo es
Alterna escenas **oscuras** (objetos con luz de costado y grano) con escenas **claras** (interfaces limpias de app sobre gris claro). Escenas disponibles:
- **Pila:** tarjetas o capturas apiladas que giran en 3D, con un título grande.
- **Nota:** app de notas que se escribe sola, con cursor del color de la marca; la cámara se acerca.
- **Lista:** tarjeta blanca con filas que se arman, cada una con su círculo numerado.
- **Muro:** la frase clave repetida en gris en muchas filas que se deslizan, con una fila resaltada en el color de la marca; acercamiento fuerte.
- **Final:** la frase final sobre blanco con destellos (estrellas de 4 puntas) del color de la marca.

## Tiempos medidos
- Cambio de escena cada 2,4 a 10 s (4,9 → 7,3 → 11,3 → 13,2 → 23,7…).
- Dentro de cada escena siempre hay movimiento (acercamiento, escritura, giro).
- **Mínimo 2,5 s por escena.** Las escenas seguidas se funden entre sí sin pasar por negro.

## Código
`src/lote/m.tsx` (`sinCamara: true`: usa solo el audio de `base.mp4`). Muestras `MuestraM-Alen` y `MuestraM-Ave`.

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Escenas oscuras con objetos:** el objeto del tema de cada frase. Prompt base: «objeto [X] sobre fondo negro, luz dura de costado, sombra marcada, sin texto».
- **Escenas claras de interfaz:** pantallas con los datos y palabras del guion (no los de la muestra).

## Zona segura de anuncios (14/12/2026, aprobado por Alen)
Todo el texto entre y=270 e y=1250 (regla general): el título «5 anuncios» sube a y≈1080–1230.
