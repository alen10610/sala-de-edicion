# Vocero con tarjetas flotantes


Una persona habla a cámara en su empresa y **todo lo que se agrega ilustra la palabra que dice en ese momento**. Nada es decorativo.

No confundir con el estilo D «sobrio»: son estilos distintos.

**Se adapta a la marca** (roles de `pedido.tema`):
- `principal` → número de la lista y resaltado de la pantalla completa;
- `fuenteSubtitulo` → subtítulo;
- `fuenteTitulo` → texto de la lista;
- `fondo` → fondo detrás de la persona cuando baja.

## Qué tiene
1. **Subtítulo en dos niveles.** Va de a una a cuatro palabras, blanco, sin caja y con sombra suave.
   - Arriba, el conector en letra fina y chica.
   - Debajo, la palabra clave en negrita y grande (`clave`).
   - Cada palabra entra con fundido, desenfoque y una leve subida.
   - Va a la altura del pecho, debajo del mentón con el zoom máximo, y siempre dentro de la zona segura de anuncios (su borde de abajo en y=1235).
2. **Tarjetas de foto flotantes DETRÁS de la persona** (corrección de Alen, 12/12). Son fotos o videos chicos (220×352, bordes redondeados y borde blanco) arriba de la cabeza, con la persona recortada por delante: nunca le tapan la cara.
   - Aparecen cuando se nombra a alguien o algo.
   - En una enumeración se suman una al lado de la otra: familia, después arquitecto, después constructora.
3. **Toma de apoyo arriba, DETRÁS de la persona** (corrección de Alen, 12/12). La toma baja como una cortina en la mitad de arriba, se funde con degradé hacia abajo y la persona recortada queda por delante: la cara nunca queda tapada.
   - Puede ser foto (con movimiento lento) o video.
   - Recorte de la persona: cortar cada tramo del video (`vocero_a.mp4`…) y pasarlo por `scripts/recortar_persona.py` → `persona_a.webm` (WebM con alfa). En los datos: `tramos[{desde, hasta, base, persona}]`.
4. **Pantalla completa con resaltado.** Para el producto o la pantalla que se nombra (CRM, web).
   - Entra con un fundido corto y se asienta (escala 1,06 → 1).
   - Lleva un rectángulo del color de la marca, translúcido y con brillo, sobre la parte exacta que se nombra, como el vidrio verde de la referencia.
   - Abajo, una franja oscura suave para que se lea el subtítulo.
5. **Lista numerada.** Un número grande en el color de la marca y el texto en dos renglones («1 Segmentación creativa»). Mientras se ve, reemplaza al subtítulo.
6. **Íconos solo para marcar algo que se ve en el video** (corrección de Alen, 12/12): un marco, un error, una ubicación (`check`, `error`, `pin`, `flecha`), ubicados en x/y sobre esa cosa. **Nunca en el subtítulo.**

## Reglas
1. **Cada agregado ilustra la palabra que se dice en ese momento.** Nada suelto.
2. **Lo que se dice se escribe una vez.**
   - Las palabras de una lista no van además en el subtítulo.
   - Las tarjetas no llevan texto.
   - Si un recurso trae subtítulos quemados (reels de clientes), no se usa.
3. **Un solo agregado a la vez sobre la persona**, y nunca le tapan la cara.
4. **Franjas fijas para que nada se pise:**
   - tarjetas en el tercio de arriba (y 130–442);
   - subtítulo, lista e íconos a la altura del pecho;
   - todo el texto dentro de la **zona segura de anuncios (y 270–1250)**: es regla general para todas las ediciones, porque el 90 % del contenido va a anuncios.
5. **Zoom continuo y suave.** La referencia corta de golpe a un plano más cerrado; acá no.
   - Cada frase tiene su objetivo de zoom (entre 1 y 1,08, así el mentón nunca baja hasta el subtítulo) y se llega con curva desde donde quedó.
   - Si hay un corte entre tramos del video, se tapa con una pantalla completa o una toma.
6. **El resaltado** va solo sobre algo que se ve en cuadro y se nombra. Se ubica a mano y se revisa con fotogramas que no se salga.
7. **Una toma de apoyo como mínimo cada 6–8 s**, arriba o a pantalla completa.
8. **Sin corrección de color** en las tomas.
9. **Sonido:**
   - voz a -14 LUFS (`loudnorm` al final);
   - música de la carpeta MUSICA «(ADS)» muy abajo y con los medios recortados (EQ -7 dB en 1,6 kHz);
   - sonidos premium y suaves (corrección de Alen, 12/12): **obturador de cámara** cuando entra una tarjeta o un ícono, **glitch corto** cuando entra la lista y swoosh cuando entra una toma. **Nada de pops.**

## Receta de recursos (regla «Recursos visuales por guion»)
- **Primero el material real de la marca:** grabaciones de pantalla, fotos de obras, stock propio.
- **Tarjetas:** una por cada cosa o persona que se nombra en la enumeración, en video corto o foto vertical. Si falta, se genera.
  - Prompt base: «fotografía realista vertical de [persona o cosa del guion] en [lugar del rubro], luz natural suave, sin texto, sin carteles, sin logos».
- **Toma arriba:** horizontal, con aire arriba y lo importante en el centro (la parte de abajo se funde).
  - Prompt base: «fotografía realista horizontal: [escena de la frase], luz natural suave. Sin ningún texto visible, sin carteles, sin letras, sin logos».
- **Pantalla completa:** grabación real (CRM, web, producto). Se anotan las coordenadas del resaltado.
- Todo queda en `public/anuncios/<pieza>/recursos/recursos.json`.

## Código
- Motor: `motor/src/sobrio/ReelSobrio.tsx` (todo con datos: `AnuncioSobrio`).
- Muestra: `src/sobrio/muestraAlen.ts`, composición `SobrioPremium`.
- Parámetros:
  - `palabras`: transcripción con Whisper del video del vocero; los índices de los eventos son de esta lista.
  - `tramos`: partes del video que se usan, en segundos.
  - `cara`: centro de la cara, origen del zoom.
  - `clave`: palabras en negrita.
  - `eventos`, cada uno con `w` (palabra donde arranca) y `hasta` (palabra donde termina):
    - `tarjetas`: `items[{w, src}]`;
    - `arriba`: `src`, `foto`, `desde`;
    - `completa`: `src`, `desde`, `resaltes[{w, hasta, x, y, ancho, alto}]`;
    - `lista`: `n`, `lineas`;
    - `icono`: `icono`, `x`, `y`.
- Render: `npx remotion render SobrioPremium <salida> --concurrency=4`. Después, `ffmpeg -c:v copy -af loudnorm=I=-14:TP=-1.5` para dejarlo en -14 LUFS.

## Muestra
`exportados/estilo Q Sobrio premium - muestra Alen SIMS.mp4`
- Base: avatar de Alen de la VSL de SIMS (toma v2), tramo de segmentación creativa, filtro y CRM. Es otro tramo que el de la muestra del estilo P.
- Recursos: 7 de material de la marca y 1 generado con Magnific (la pareja en su obra).
