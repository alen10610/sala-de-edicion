# Placas con partículas


**Se adapta a la marca.** El estilo pone la forma y la marca pone los colores y las letras (Sala → Marcas → Preferencias → «Colores y letras para los estilos»). El pedido de Editar los trae en `pedido.tema`. Si falta un rol, se usa el tema de ejemplo azul (azul y negro). Hay otro de ejemplo: el dorado (dorado, negro, gris y crema).

## Roles del tema (`motor/src/g/tema.ts`)
| Rol | Para qué | Ejemplo dorado | Ejemplo azul |
|---|---|---|---|
| `fondo` | Bordes de la placa principal | #0B0805 | #04060B |
| `brillo` | Centro iluminado de la placa principal | #3B2A12 | #0E2A57 |
| `principal` | Números y promesas | #D7B46A (dorado) | #549EFF |
| `claro` | Degradé del texto y partículas | #F4E2B0 | #BFDCFF |
| `neutro` | Fondo de la placa de pausa | #7B7B7B (gris) | #2B3240 |
| `texto` | Letra sobre la placa de pausa | #F1E6D2 (crema) | #EAF2FF |
| `fuenteTitulo` / `fuenteTexto` / `fuenteSubtitulo` | Letras | Marcellus / Cormorant Garamond / Libre Baskerville | Inter |

Fuentes que carga el estilo: Inter, Montserrat, Barlow, Marcellus, Cormorant Garamond, Playfair Display, Libre Baskerville, Lora y Noto Serif. Cualquier otra cae a Inter.

## Cómo es
- **Base:** la persona a cámara, de pecho para arriba. 60 a 95 s; lo que mejor funciona es 60.
- **Ritmo:** cada 3 a 5 s, una placa o una tarjeta de 1 a 2 s, y vuelve a cámara.
- **Subtítulo** (`Subtitulo`): 1 a 3 palabras, letra de subtítulos en negrita, blanco con sombra, a la altura del pecho y debajo del mentón.
- **Placa principal** (`PlacaPrincipal`): fondo `fondo` → `brillo` con partículas que flotan y titilan. Lleva el número o la promesa en la letra de títulos, con degradé `claro` → `principal`. Entra con desenfoque y crece apenas (1 → 1,04).
  - Ejemplos: «De 20 a 40 consultas por mes», «En 2 semanas, todo listo», «La agenda con lugares vacíos».
- **Placa de pausa** (`PlacaNeutra`): color `neutro` con viñeta, frase fina en la letra de frases. Cada línea aparece desenfocada.
  - Se usa para objeciones entre comillas, frases de giro y fórmulas: «Hay demasiada competencia», «Eso antes funcionaba. Hoy ya no», «Anuncios + WhatsApp + Contenido».
- **Tarjetas** (`Tarjetas`): una o dos capturas, fotos o videos con bordes redondeados, flotando sobre el fondo principal. Pueden llevar un rótulo arriba («Antes / Después»).
  - Material típico: el formulario que califica, «Promocionar reel», el VSL, un anuncio con antes y después.
- **Hook:** puede ir con una foto o un video del rubro a pantalla completa.
- **Guion típico:**
  1. Hook con el dolor o la promesa en números.
  2. Tres errores o pasos.
  3. Prueba.
  4. Oferta con plazo («en 2 semanas»).
  5. CTA al VSL.

## Cambios respecto de los originales (reglas generales)
- **Zooms:** en los originales hay saltos de encuadre entre tomas; acá va zoom suave y continuo (regla absoluta de zooms).
- **Texto una sola vez:** sobre las placas y las tarjetas que repiten lo que se dice no va subtítulo.
- **Audio:** los originales están en −21 LUFS; acá se normaliza a −14 (`scripts/normalizar.sh`).

## Código
- Piezas: `motor/src/g/piezas.tsx`.
- Tema: `motor/src/g/tema.ts`.
- Muestra: `MuestraG`.

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Tarjetas:** capturas, fotos o videos del material de la marca que muestran lo que dice la frase (formulario, anuncio, antes y después). Si falta, IA del tema con texto en español legible.
- **Hook:** foto o video del rubro de la marca, del tema de la primera frase.
