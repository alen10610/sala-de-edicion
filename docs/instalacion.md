# Instalar la Sala de Edición (Windows)

La Sala es gratis. Las cuentas de Claude y de las herramientas de IA que quieras usar las pagás vos, cada una con su plan.

## Qué necesitás

- Una PC con **Windows 10 u 11** (en Mac todavía no funciona), con internet y varios GB libres.
- Una cuenta de **Claude con un plan que incluya Claude Code**.
- Para voces, avatares e imágenes: tus cuentas de ElevenLabs, HeyGen, Magnific o Higgsfield. Cada generación usa tus créditos.
- Los videos se arman con **Remotion**, gratis para personas y equipos chicos. Si tu empresa es más grande, revisá su licencia: https://www.remotion.dev/license

## 1. Descargar y descomprimir

1. Descargá el ZIP: https://github.com/alen10610/sala-de-edicion/archive/refs/heads/main.zip
2. Clic derecho en el archivo → **Extraer todo**. Elegí una carpeta donde la vayas a dejar (por ejemplo `D:\`), porque la Sala queda instalada ahí.

No abras el instalador desde adentro del ZIP: primero hay que extraerlo.

## 2. Instalar

Doble clic en **`Instalar Sala de Edicion.bat`**. Se abre una ventana: tocá **Instalar** y seguí el avance ahí. (Queda otra ventana minimizada, que es la que trabaja: no la cierres.)

**Si aparece «Windows protegió su PC»:** Windows muestra ese aviso con programas descargados que no tienen firma digital, como este. Si lo bajaste del link de arriba, tocá **Más información** → **Ejecutar de todas formas**. El código del instalador se puede leer en `instalar.ps1`.

Instala lo que falte (Git, Node.js, Python, FFmpeg y Claude Code), prepara la Sala y deja el acceso directo **«Sala de Edición»** en el escritorio. Puede tardar 10-20 minutos o más, según tu internet. Si Windows pide permiso para instalar algo, aceptá.

**Si se frena:** la ventana te dice qué pasó. Tocá **Reintentar**: lo que ya está instalado lo saltea. Si se repite, tocá **Copiar detalle para pedir ayuda**.

## 3. Iniciar sesión en Claude

Al terminar, tocá **Iniciar sesión en Claude** y seguí los pasos con **tu** cuenta. Se abre una ventana de texto: es normal, Claude Code funciona así. Después, **Abrir la Sala**.

## 4. Abrir la Sala

Doble clic en **«Sala de Edición»**, en el escritorio. Mientras está abierta hay un ícono al lado del reloj: con clic derecho la abrís de nuevo o la cerrás. Se abre el navegador en http://localhost:4321.

La primera vez aparece la **bienvenida**:
- revisa que estén Claude Code, FFmpeg, Python y la transcripción, y te dice qué hacer si falta algo;
- te pide la **carpeta de trabajo**: ahí van a vivir tus marcas, los crudos y las entregas (adentro se crean CLIENTES y MUSICA).

## 5. Conectar tus herramientas

En **Conexiones**, tocá **Conectar Claude** para que tu Claude reconozca la Sala, también en la app de escritorio. Ahí mismo ves qué herramientas tenés conectadas y cuáles faltan.

Voz, avatar e imágenes se conectan dentro de tu Claude, con tus cuentas: ver [conectores.md](conectores.md).

## 6. Tus sonidos y tu música

El paquete no trae música ni efectos (los originales tienen licencias que no se pueden compartir):
- **Música:** poné tus temas con licencia en la carpeta MUSICA de tu carpeta de trabajo.
- **Efectos:** poné `swoosh.wav`, `pop.wav` y `musica.wav` en `motor/public/anuncios/comun/sfx/` (detalle en el LEEME de esa carpeta).

## 7. Primer uso

1. **Marcas** → «Nueva marca»: elegí la carpeta del cliente (o la tuya) dentro de CLIENTES y armá el brand book.
2. **Editar**: pegá un guion, elegí estilo y marca, y mandalo a la cola.
3. Claude empieza solo, sin abrir ventanas. El avance se ve en **Cola del editor**, abajo a la izquierda; si tiene una duda, te la pregunta ahí. Dejá la PC prendida hasta que termine.
4. **Revisar**: mirá la versión, comentá en el tiempo y aprobá (o pedí que la rehaga).

## Actualizar

Cuando hay estilos nuevos o mejoras, en el menú de la Sala aparece **Hay una actualización**. Tocalo, mirá qué trae y elegí **Descargar e instalar**: la Sala se reinicia sola. Tus marcas, videos, guiones y los estilos que creaste o modificaste no cambian.

Los estilos que vienen con la Sala no se modifican: abrí uno en **Estilos**, tocá **Duplicar estilo** y cambiá tu copia. También podés crear los tuyos desde cero. El resto de la Sala llega igual para todos con las actualizaciones. En **Versiones** podés guardar un punto antes de cambiar un estilo y volver atrás.

## Instalación manual

Solo si el instalador no te funciona.

### 1. Programas

Instalalos en este orden. Después de cada uno, cerrá y abrí de nuevo la terminal (PowerShell).

1. **Node.js** (versión LTS): https://nodejs.org → descargar e instalar con las opciones por defecto.
2. **Git**: https://git-scm.com/download/win → opciones por defecto.
3. **FFmpeg**: en PowerShell:
   ```powershell
   winget install Gyan.FFmpeg
   ```
4. **Python 3.12**: https://www.python.org/downloads/ → en la primera pantalla tildá **«Add python.exe to PATH»**.
5. **Claude Code**: en PowerShell:
   ```powershell
   irm https://claude.ai/install.ps1 | iex
   ```
   Después escribí `claude` y seguí los pasos para iniciar sesión con **tu** cuenta de Claude.

### 2. Bajar la Sala

Elegí una carpeta (por ejemplo `D:\`) y en PowerShell:

```powershell
cd D:\
git clone https://github.com/alen10610/sala-de-edicion.git "Sala de Edicion"
cd "Sala de Edicion"
npm install
cd motor
npm install
cd ..
pip install -r motor/scripts/requisitos.txt
```

Después abrila con `Abrir Sala de Edicion.bat`.
