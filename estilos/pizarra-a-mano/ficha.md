# Pizarra dibujada a mano


Duran entre 55 y 70 s.

**Se adapta a la marca**, igual que el G. El estilo pone la forma y la marca pone los colores y las letras (Sala → Marcas → Preferencias → «Colores y letras para los estilos»), que llegan en `pedido.tema`. Usa los mismos roles que el G (`src/g/tema.ts`).

La única letra fija es la «a mano» de la pizarra (Gochi Hand), porque imita un esquema dibujado con marcador.

## Cómo es
- **Base:** la persona a cámara, de cintura o pecho para arriba, a pantalla completa. En los originales hay una mesa con plancha de corte, tablet y objetos.
- **Ritmo:** algo cambia cada 2 a 4 s. Se alterna la cámara con una palabra enorme y con placas a pantalla completa de 3 a 8 s (la pizarra o el árbol), que acompañan la explicación.
- **Subtítulo** (`SubtituloH`): 1 a 3 palabras en mayúsculas, letra de subtítulos en extra negrita, blanco con sombra, a la altura del pecho. Cada grupo entra con un rebote mínimo.
  - Variante `pastilla`, del anuncio de las 5 lecciones: minúscula sobre una pastilla oscura translúcida.
- **Palabra gigante** (`Gigante`): un número o un concepto enorme arriba de la cabeza («800 A 1000», «LOW TICKET / ADS», «4 AÑOS»). La línea de acento lleva un degradé `claro` → `principal`. Mientras está, no va subtítulo.
- **Pizarra** (`Pizarra`): una tablet blanca sobre la plancha de corte, con un esquema «A → B» que se dibuja a mano a medida que se nombra cada paso (en el original, ADS → página → lead → secuencia → ?).
  - Puede llevar título.
  - `tacharEn` cruza todo con una X del color principal («el modelo viejo»).
- **Árbol de íconos** (`Arbol`): un ícono grande arriba (Meta, el anuncio) y ramas que bajan a otros íconos con rótulo cuando se nombran (leads / prospectos / compradores).
  - El fondo es la plancha de corte en el color principal oscurecido, con cuadrícula blanca.
  - Íconos disponibles: meta, personas, edificio, dinero, correo, anuncio, casa, chat.
- **Placa degradé** (`PlacaDegrade`): manchas de color de la marca muy difuminadas que se mueven despacio. Encima va una frase o una lista (`lista: true` → «– Resultado personal / – Testimonio de cliente») que entra ítem por ítem, con estrellitas a mano.
- **Garabatos** (`Garabatos`): rayos blancos dibujados a mano alrededor de la persona (el «LOW TICKET ADS» con rayos). Tiemblan cuadro a cuadro, no tapan la cara y dejan el subtítulo.
- **Flechas CTA** (`FlechasCTA`): tres flechas a mano hacia abajo, una tras otra, debajo del «DALE CLIC».
- **Destello**: un fogonazo de ~0,4 s con los colores de la marca, solo para tapar la entrada y la salida de las placas a pantalla completa.
- **Sonido:** pop en la palabra gigante, swoosh en las demás piezas y música baja.
- **Guion típico:**
  1. Hook con un resultado en números («800 a 1000 clientes por mes»).
  2. Nombre del método.
  3. «La mayoría hace esto» (pizarra del modelo viejo).
  4. «Nosotros hacemos esto» (pizarra del modelo nuevo).
  5. Por qué funciona (árbol).
  6. CTA con flechas.
  - Variante: «5 lecciones», con un número de lección por bloque.

## Cambios respecto de los originales (reglas de Alen)
- **Zooms:** en los originales hay cortes de encuadre (toma cenital de la mesa, cambio de plano). Con avatar va un solo plano con zoom suave y continuo.
- **Texto una sola vez:** sobre la palabra gigante, la pizarra, el árbol y la placa degradé no va subtítulo.
- **Sin color sobre la cámara:** en los originales hay lavados de color naranja sobre la persona. Acá el destello solo aparece en la entrada y la salida de las placas, nunca como filtro del video.
- **Audio:** se normaliza a −14 LUFS (`scripts/normalizar.sh`).

## Código
- Piezas: `motor/src/h/piezas.tsx`.
- Motor: `src/h/ReelH.tsx`. Las escenas usan índices de palabra con `buscadorH`, y `en` marca cuándo aparece cada ítem.
- Muestras: composiciones `MuestraH-Alen` y `MuestraH-Ave` (`src/h/muestra.tsx`), con los primeros 24 s de «Cinco anuncios».

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Pizarra:** el esquema se dibuja según el guion (los pasos que se nombran), no el de la muestra.
- **Árbol de íconos:** íconos del tema de cada rama; si falta uno, se dibuja en el mismo trazo.
- **Objetos de la mesa y fotos de la placa:** del rubro de la marca (recortados o material real).
