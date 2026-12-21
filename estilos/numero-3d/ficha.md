# Números 3D detrás



**Se adapta a la marca:**
- números 3D, palabra clave, anillos, chips, proceso y burbujas de chat van en `principal`;
- las letras son las de la marca.

La única excepción es la fuente de los números 3D: hay que convertirla a malla y por ahora es Segoe UI Black (`scripts/fuente_3d.py` genera el JSON con solo los caracteres necesarios). Se puede generar desde la letra de la marca si se tiene el TTF.

## Reglas del estilo
1. **Números 3D reales detrás de la persona** («5», «1º», «3º»).
   - Se hacen con Three.js (`src/lote/numero3d.tsx`): texto extruido con bisel, material brillante del color de la marca, luz de entorno con reflejos y dos luces.
   - **Entran desde la cámara**, grandes, cerca y desenfocados, y se asientan en ~0,5 s. Después giran y flotan apenas.
   - Golpe grave al aparecer.
   - Se quedan mientras se explica ese punto (en el original, de 5 a 8 s).
2. **Subtítulo palabra por palabra:**
   - la palabra clave (o la más larga del grupo) va grande (104 px), negrita, del color de la marca y en su propio renglón;
   - las demás van chicas, blancas, arriba y abajo de ella;
   - **tachadura roja tipo marcador** que se dibuja sobre la palabra que se corrige o se niega (`subO(clave, tachar)`).
3. **Placa de chat en 3D:**
   - pantalla oscura inclinada en perspectiva que gira lento;
   - contacto arriba, con su foto y un anillo del color de la marca;
   - los globos crecen mientras se escriben, con tecleo.
4. **Sobre la cámara**, siempre en su franja (nunca encima del subtítulo):
   - **avatares** en círculos con anillo brillante que gira, de a uno con rebote y con su rótulo;
   - **tarjetas de comentarios** estilo red social que se apilan, con una barra roja (mal) o verde (bien);
   - **chips blancos de vidrio** con texto del color de la marca, y una insignia del número con contorno neón;
   - **proceso en pasos:** íconos en círculos del color de la marca unidos por una línea punteada que se dibuja, con rótulo debajo.
5. **Titular grande detrás de la cabeza:** blanco con degradé hacia el color de la marca y una línea chica arriba. Siempre entra en una sola línea.
6. **Anillo de foco alrededor de la cara:** círculo con halo que respira y un anillo punteado que gira. **No se toca el color de la imagen:** el original la pasa a blanco y negro, y eso no se copia.
7. **Pantalla partida:**
   - arriba, la persona en una tarjeta redondeada (la cámara real);
   - abajo, una grilla de capturas difuminadas;
   - en la costura, la palabra que se dice en una pastilla blanca.
8. **Silueta blanca de apertura** (`aperturaSilueta`).
9. **Transiciones:** fundidos suaves y la vuelta a la persona, como máximo en la mitad de las vueltas.
10. **Sonido:**
    - golpe grave en los números;
    - pop en avatares, chips, comentarios y pasos;
    - tecleo en el chat;
    - whoosh en las placas.
11. **Ritmo:** algo nuevo cada 2 a 4 s; los números se quedan mientras dura su punto.

## Lo que no se copia del original
- La escena con la persona en blanco y negro (es corrección de color).
- La toma con la persona sosteniendo el celular (es material propio).

## Código
- Estilo: `motor/src/lote/o.tsx`.
- Números 3D: `src/lote/numero3d.tsx` (con `public/anuncios/o/fuente3d.json`).
- Base común: `src/lote/base.tsx`.
- Muestras: `MuestraO-Alen` y `MuestraO-Ave`.

## Receta de recursos (regla «Recursos visuales por guion», 09/12/2026)
La línea del estilo no cambia. Los recursos visuales salen del guion de cada pieza y del rubro de la marca, nunca de la muestra del estilo. Proceso completo en `motor/CLAUDE.md`, sección «Recursos visuales por guion».
- **Números 3D:** las cifras del guion (ya es así).
- **Contactos, comentarios y chips:** con nombres, frases y fotos acordes al rubro de la marca (fotos IA de personas del rubro). Nada de los textos de la muestra.
- **Íconos del proceso:** los del paso que se nombra; si falta uno, se dibuja en `src/lote/iconos.tsx`.

## Zona segura de anuncios (14/12/2026, aprobado por Alen)
Todo el texto entre y=270 e y=1250 (regla general): la persona baja 40 px (`bajar: 40`): subtítulo más chico, avatares y chips arriba a los costados de la cabeza, comentarios y proceso suben.
