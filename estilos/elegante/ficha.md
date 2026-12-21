# Tipografía cinética elegante


Es una entrevista sentada, con luz cálida y un plano cinematográfico.

**Se adapta a la marca**, igual que el G y el H, con los mismos roles de `pedido.tema` (`src/g/tema.ts`):
- frases: letra de texto (`fuenteTexto`);
- palabra clave: letra de títulos (`fuenteTitulo`);
- placas oscuras: color `fondo`;
- placas claras: color `texto`.

Con Alen sale Inter, con negro azulado y celeste muy claro. Con Ave sale Cormorant y Marcellus, con negro y crema.

## Cómo es
- **Base:** la persona a cámara a pantalla completa, con un acercamiento lento y continuo de 1,00 a 1,06 a lo largo de todo el video. No hay más movimientos de cámara.
- **Tipografía cinética** (es el corazón del estilo):
  - Cada frase (hasta 6 palabras, corta en signos y pausas) aparece **palabra por palabra** mientras se dice: cada palabra entra en gris desenfocado y se pone blanca y nítida.
  - Las palabras normales van en letra fina (400), chica (56 px), con interlineado apretado.
  - La **palabra clave** va en su propio renglón, más grande (86 px) y en negrita. Es el final de cada oración (lo que termina en `.`, `?` o `!`) y lo que se marque en `enfasis`.
  - La frase sale con un fundido y un desenfoque cortos.
- **Ubicación:**
  - Al pecho, debajo del micrófono (`subY + 120`).
  - Una de cada tres frases cortas va al costado de la cabeza, alineada a la izquierda desde `ladoX` (760 por defecto), si entra sin tapar la cara.
- **Placas de una palabra:** corte seco a un fondo liso, oscuro o claro, con una sola palabra chica y fina en el centro. Se usan de a dos seguidas, oscura y después clara, para partir una frase clave («problemas / maiores.» en el original). Mientras están, no va frase.
  - **Cada placa dura como mínimo 2,5 s** (`PLACA_MIN_SEG`; Alen, 08/12: «tienen que durar al menos 2 a 3 segundos, en 1 queda mal»). Si la frase se dice más rápido, la placa igual se queda. Si hay dos seguidas, la segunda arranca cuando termina la primera. Se puede cambiar por placa con `minSeg`.
  - La palabra entra con un fundido y un desenfoque suaves (~0,5 s), se acerca apenas mientras dura y se desvanece justo antes del corte.
- **Apertura:** una cortina negra en dos paños que se corren hacia los costados (~0,7 s).
- **Cierre:** fundido a negro.
- **Sonido:** sin efectos, solo música baja. Es un estilo sobrio.

## Cambios respecto del original (reglas de Alen)
- **Sin oscurecer la imagen:** el original oscurece la cámara (una viñeta) cuando aparece la frase clave. Acá no, porque es corrección de color. Para que se lea sobre ropa clara, el texto lleva una sombra doble.
- **Texto una sola vez:** las placas reemplazan a la frase. Nunca van las dos a la vez.
- **Audio:** se normaliza a −14 LUFS.

## Código
- Motor: `motor/src/i/ReelI.tsx`.
  - `AnuncioI` recibe: palabras, tema, `caraY`, `subY`, `enfasis` y `placas` (`{desde, hasta, texto, clara}`, con índices de palabra que da `buscadorI`).
- Muestras: `MuestraI-Alen` y `MuestraI-Ave` (`src/i/muestra.tsx`), con los primeros 24 s de «Cinco anuncios».

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Placas de una palabra:** la palabra sale del guion. Si una placa lleva imagen de fondo, es del tema de la frase (material de la marca o IA), en el mismo tratamiento de la placa.
