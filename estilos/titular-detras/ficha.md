# Titular gigante detrás


Tutorial de portadas para reels.

**Se adapta a la marca:** el amarillo del original pasa a ser `principal`. Los titulares usan la letra de títulos de la marca, condensada (`scaleX .82`), en mayúsculas y con textura de marcador.

## Reglas del estilo
1. **Titular detrás de la cabeza que se escribe letra por letra.**
   - Primero se tipea la línea chica (una letra por frame) y después la palabra grande (una letra cada 2 frames). Cada letra salta al entrar (escala 1,5 → 1, con un leve giro).
   - **Textura de marcador:** filtro SVG de desplazamiento que «hierve» cada 3 frames, para dar bordes irregulares como de letra pintada.
   - **Sale borrado por bloques blancos:** un rectángulo blanco cubre cada renglón de izquierda a derecha, el texto desaparece y el bloque se retira. Arriba se trazan guías finas de diseño, que después se desvanecen.
   - Con dos renglones, el titular va más chico (160 px) y más arriba, para que la cabeza tape solo una parte.
   - **Sonido:** tecleo mecánico cada dos letras.
2. **Apertura con la silueta:** el video arranca con la persona como silueta blanca (su recorte lleno de blanco), que se desvanece en ~0,5 s mientras se escribe el titular (`aperturaSilueta`).
3. **Palabra en neón detrás de la cabeza** (el «Canva» del original):
   - cursiva grande con degradé de dos tonos de la marca y brillo fuerte;
   - se enciende de izquierda a derecha con titileo y zumbido;
   - arriba caen con rebote tarjetas de interfaz (perfiles).
4. **Lienzo blanco:**
   - cuadrícula suave, guías finas con cruces en las esquinas y acercamiento lento;
   - entran las capturas reales (los anuncios del cliente);
   - un **cursor** viaja y hace **clic** en cada una cuando se nombra: se resalta con borde del color de la marca y suena un clic.
5. **Pantalla partida:**
   - arriba, el anuncio que se está nombrando (cambia con cada uno);
   - abajo, la persona (la cámara real);
   - en la costura, la palabra que se dice en una **pastilla blanca** con borde del color de la marca. Reemplaza al subtítulo.
6. **Abanico de miniaturas detrás de la cabeza:** borde blanco grueso y sombra. Entran una por una con rebote y la que se nombra se adelanta.
7. **Celular sobre cuadrícula:** gira en 3D mientras un barrido de luz cruza la pantalla. Cada globo de chat va precedido por «escribiendo…» (tres puntos que rebotan) y entra con rebote.
8. **Subtítulo:** UNA palabra en mayúsculas, translúcida (80 %), en el pecho.
9. **Transiciones:**
   - **entrada a las placas:** acercamiento (1,3 → 1) con desenfoque de movimiento en ~0,4 s (`entradaPlaca: "zoom"`), con whoosh;
   - **vuelta a la persona:** la favorita de Alen (`vueltaPersona`).
10. **Ritmo:** titulares de 3 a 6 s, placas de 2,6 a 6 s (mínimo 2,5 s) y pantalla partida larga (hasta 11 s en el original).

## Lo que no se copia del original
- La toma de la persona de espaldas en su escritorio: es material propio. Si la frase lo pide, se reemplaza por una imagen de apoyo generada con IA.

## Código
- Estilo: `motor/src/lote/l.tsx`, sobre la base común `src/lote/base.tsx`.
- Sonidos: `public/anuncios/l/sfx/` (tecleo, clic, whoosh y neón, mezclados por debajo de la voz).
- Muestras: `MuestraL-Alen` y `MuestraL-Ave`.

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Abanico de miniaturas y anuncio que se nombra:** material real de la marca (portadas, anuncios, capturas). Si falta, IA del tema con el formato de una miniatura real, en español legible.
- **Elementos detrás de la cabeza:** del tema de la frase, recortados (`scripts/recortar_objeto.py`).

## Zona segura de anuncios (14/12/2026, aprobado por Alen)
Todo el texto entre y=270 e y=1250 (regla general): la persona baja 80 px (`bajar: 80`): el titular de atrás arranca en y≈290 y los rótulos de las tarjetas suben.
