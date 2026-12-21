# Cámara con motions intercalados


**Los motions no se cambian**: se usan tal como quedaron aprobados.

**Se adapta a la marca** (roles de `pedido.tema`):
- `fondo` → fondo de las placas;
- `brillo` → superficie de las tarjetas de vidrio;
- `principal` → color principal (anillos, bordes, barras);
- `claro` → segundo color del degradé de las palabras clave;
- `fuenteTitulo` → letra de todos los motions y del subtítulo.

Con Inter y la paleta de Alen, los motions se ven exactamente como en sus pruebas.

## Regla del estilo (Alen, 09/12)
Los motions se **intercalan** entre:
1. **el avatar de IA** (HeyGen, sincronizado con la voz);
2. **la grabación real de la persona**: hablando sincronizada con la voz, o tomas de ella sin hablar (caminando, en el campo, en su trabajo);
3. **imágenes o videos de stock**: de la empresa, generados con IA o de bancos;
4. **o una combinación**:
   - *tarjeta*: la toma dentro de una tarjeta de vidrio sobre la placa, con titular arriba (como la toma del mar de la referencia 0:58);
   - *dividido*: el avatar arriba y la toma abajo, unidos por una línea con el degradé de la marca.

Además:
- **Nunca dos tramos seguidos de la misma fuente.** Nunca dos motions pegados.
- **Motions, stock y combinaciones duran al menos 2,5 s.**
- La pieza usa al menos dos fuentes además de los motions.

`revisarIntercalado()` controla todo esto y avisa en la consola al abrir Remotion.

## Motions incluidos (todos los aprobados de la referencia)
| Motion | Cuándo |
|---|---|
| Titular cinético | Encabeza cada placa. Reemplaza al subtítulo: el texto va una sola vez. |
| Anillo contador | Un número que se cuenta: costo, tiempo, plata. |
| Ventana de instalación | Algo que se instala o se supera; en rojo si es algo malo. |
| Notificaciones reales | Llegan pedidos, ventas, mensajes (una tarjeta por palabra). |
| Muro de tarjetas en perspectiva | Todo lo que incluye algo; volumen o cantidad. |
| Barras 3D (calidad alta) | Números que crecen, se estancan o se marcan como problema; contador abajo. |
| Partículas que forman una figura | Cabeza, IA, un sistema que se instala (va con la ventana de instalación debajo). |
| Marco que pasa a la cámara | Volver de un motion a la cámara sin corte (`entrada: "marco"` en el tramo de cámara). |

Por construir (no entran todavía): «Archivo que entra a la IA» y «Línea de tiempo 3D».

## Cómo es
- **Cámara** (avatar, persona o stock) a pantalla completa, con un zoom lento y continuo para todo el video. El zoom nunca vuelve de golpe entre tomas.
- **Subtítulo** de 1 a 3 palabras con la letra de la marca, debajo del mentón (y=1230). Las palabras clave van en el degradé de la marca.
  - En la pantalla dividida va abajo de la mitad del avatar, debajo del mentón y antes de la línea.
  - En motions y tarjetas con titular no va subtítulo.
- **Cambios de tramo:** entran con fundido, desenfoque y escala (~0,4 s), sin pasar por negro.
- **Sonido:**
  - la voz sale del avatar (o de `voz`);
  - música muy baja;
  - un whoosh suave en cada cambio;
  - los efectos de cada motion (pop, logro, golpe, subida, click) a volumen moderado.
  - Archivos en `public/e/sfx/`.

## Cómo se arma una pieza
Motor: `motor/src/p/ReelP.tsx`. Una pieza es un `AnuncioP`, todo en datos:
- `palabras` (Whisper);
- `avatar` y `avatarDesde`;
- `tema`;
- `clave`: palabras resaltadas;
- `tramos`: cada uno con `desde` (índice de palabra) y `fuente`, más:
  - `src` (y `foto` si es imagen) para persona, stock y combinación;
  - `motion: {tipo, titular, …}` para los motions;
  - `combo: {forma}` para las combinaciones;
  - `entrada: "marco"` para la vuelta a cámara.

En los motions, todos los tiempos se dan como **índice de palabra** (`i`) y el motor los pasa a segundos.

- `EstiloP`: marca de Alen, azul, Inter;


## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Muro:** tarjetas con material de la marca o IA del tema de la frase (obras, productos, anuncios), nunca las portadas de la muestra.
- **Notificaciones, ventanas y contadores:** textos y números del guion.
- **Partículas que forman una figura:** la figura del tema (hoy solo hay cerebro; sumar figuras nuevas en `ParticulasForma` cuando el guion lo pida: ventana, casa, logo).
- **Stock y combinaciones:** material de la marca primero; si falta, IA del tema (vertical, sin texto).
