# Efectos de sonido y música base

Los estilos buscan acá estos archivos por defecto (cada pieza puede usar otros):

| Archivo | Para qué |
|---|---|
| `swoosh.wav` | Entrada de placas, tomas y transiciones |
| `pop.wav` | Palabras gigantes y elementos que aparecen |
| `musica.wav` | Música de fondo si la pieza no trae la suya |
| `ambiente.wav` | Ambiente de sala (opcional) |

El paquete **no trae sonidos**: los de la versión original son de una librería con licencia que no se puede compartir.
Poné los tuyos (de una librería con licencia o libres de derechos) con estos nombres.
Antes de usarlos, Claude los prepara con `python motor/scripts/mezcla_sfx.py` para que no tapen la voz.
