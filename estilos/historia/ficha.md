# Documental en blanco y negro



**SIN persona:** relato documental con la voz.

**Se adapta a la marca:** el único color de cada escena, los rayos de luz, los pines, el brillo de las cifras y el cierre digital van en `principal`. El cierre lleva el logo de la marca, o su nombre si no hay logo.

## Reglas del estilo
1. **Escenas armadas en capas (dioramas), no fotos sueltas.** Recortes sin fondo (casa en obra tipo maqueta, nubes, ventana, mano con celular, hojas, reloj) sobre fondo negro con cuadrícula fina. Cada capa se mueve a su ritmo según su profundidad (`usarCapa`): el fondo lento y el frente más rápido.
   - Los recortes se generan con IA sin texto, sobre fondo blanco, y se recortan con rembg `isnet-general-use`.
   - Las nubes se generan sobre fondo negro y su transparencia sale del brillo.
2. **Transición «zoom a través»** (`entradaPlaca: "atraves"` en la base): la escena que sale se acerca fuerte y se desenfoca, como si la cámara se metiera en ella, y la que entra llega grande y desenfocada y se asienta. Las escenas seguidas no pasan por negro.
3. **Color selectivo:** todo en blanco y negro salvo **un elemento por escena en el color de la marca**:
   - el pin;
   - la ventana;
   - el reloj;
   - una de las hojas que caen;
   - la diana del cierre;
   - el borde de los retratos.

   Los recortes se pintan con una capa `mix-blend-mode: color` enmascarada con la misma imagen.
4. **Ambiente:**
   - **rayos de luz** desde arriba, apenas teñidos;
   - **partículas que caen** (hojas, anuncios), que giran al caer;
   - **destellos** que titilan alrededor del objeto principal.
5. **Retrato con nombre:**
   - foto en blanco y negro que se acerca;
   - nombre en dos renglones al costado, sin cortes;
   - leve separación de color en los bordes, con dos copias roja y celeste corridas.
6. **Manos que interactúan:** una mano en blanco y negro sostiene un celular, y en la pantalla pasan los anuncios en color.
7. **Vista aérea de apertura:** el barrio en blanco y negro con la cámara bajando entre nubes que se abren, y un pin del color de la marca que cae con rebote sobre una casa.
8. **Cifra grande:**
   - arriba, línea chica en mayúsculas;
   - en el medio, el número enorme, que siempre entra en una línea;
   - abajo, una línea en cursiva del color de la marca.

   Detrás caen anuncios y abajo hay un diorama.
9. **Cierre digital:** lluvia de datos del color de la marca, el objeto 3D del rubro brillando y el logo, que nunca queda debajo de la pastilla del subtítulo.
10. **Subtítulo:** pastilla blanca chica con 1 o 2 palabras en mayúsculas, siempre en el centro (y = 1200), también sobre las escenas.
11. **Sonido** (`public/anuncios/n/sfx/`, mezclado por debajo de la voz):
    - whoosh en cada escena;
    - subida en la apertura;
    - campanita cuando cae el pin o aparece un público;
    - papel cuando caen las hojas;
    - golpe en la cifra;
    - barrido digital en el cierre.
12. **Ritmo:** una escena cada 2,5 a 3,5 s (mínimo 2,5 s), siempre en movimiento.

## Código
- Estilo: `motor/src/lote/n.tsx`, sobre la base común `src/lote/base.tsx`.
- Recortes: `public/anuncios/n/obj/`.
- Fondo aéreo: `public/anuncios/n/barrio.jpg`.
- Retratos: reutiliza las imágenes del K (`public/anuncios/k/*_gris.jpg`).
- Muestras: `MuestraN-Alen` (con el logo de Alen) y `MuestraN-Ave`.

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Recortes de los dioramas:** del tema de cada frase (vidrio → láminas, ventanas, caballetes; obra → la etapa de obra que se nombra; papeles → la planilla o el presupuesto del guion).
  - Prompt base: «objeto [X] en miniatura tipo maqueta, fotografía de estudio, vista de tres cuartos levemente desde arriba, luz suave de costado, fondo blanco liso, sin texto, sin logos».
  - Recorte con `scripts/recortar_objeto.py`. El blanco y negro y el color de la marca los pone el código (`Recorte`, `marca`).
- **Vista aérea de apertura:** el lugar del guion (barrio, planta, obra, ciudad), foto aérea vertical 9:16 sin texto.
- **Mano que interactúa:** una mano con el objeto de la frase (celular con material del cliente, una lámina, una planilla). Sobre fondo blanco y recortada; si lleva pantalla, máscara exacta de la pantalla (regla de mockups).
- **Lluvia:** elementos chicos del tema que caen (fragmentos de vidrio, hojas de presupuesto, íconos del rubro), generados igual que los recortes.
- **Retratos:** personas del rubro de la marca (fotos IA o reales), nunca los de la muestra.
- **Cierre digital:** el objeto 3D del rubro de la marca.
- Las nubes se generan sobre negro (sin recortar).

## Zona segura de anuncios (14/12/2026, aprobado por Alen)
Todo el texto entre y=270 e y=1250 (regla general): el subtítulo sube a y≈1180.
