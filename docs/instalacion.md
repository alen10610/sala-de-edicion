# Instalar la Sala de Edición (Windows)

Lleva unos 30 minutos la primera vez. Todo es gratis salvo las cuentas de Claude y de las herramientas de IA que quieras usar.

## 1. Programas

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

## 2. Bajar la Sala

Elegí una carpeta (por ejemplo `D:\`) y en PowerShell:

```powershell
cd D:\
git clone <link del repositorio que te pasaron> "Sala de Edicion"
cd "Sala de Edicion"
npm install
cd motor
npm install
cd ..
pip install -r motor/scripts/requisitos.txt
```

## 3. Abrirla

Doble clic en **`Abrir Sala de Edicion.bat`**. Se abre el navegador en http://localhost:4321.

La primera vez aparece la **bienvenida**:
- revisa que estén Claude Code, FFmpeg, Python y la transcripción, y te dice qué hacer si falta algo;
- te pide la **carpeta de trabajo**: ahí van a vivir tus marcas, los crudos y las entregas (adentro se crean CLIENTES y MUSICA).

## 4. Conectar tus herramientas

Voz, avatar e imágenes se conectan dentro de tu Claude, con tus cuentas: ver [conectores.md](conectores.md).

## 5. Tus sonidos y tu música

El paquete no trae música ni efectos (los originales tienen licencias que no se pueden compartir):
- **Música:** poné tus temas con licencia en la carpeta MUSICA de tu carpeta de trabajo.
- **Efectos:** poné `swoosh.wav`, `pop.wav` y `musica.wav` en `motor/public/anuncios/comun/sfx/` (detalle en el LEEME de esa carpeta).

## 6. Primer uso

1. **Marcas** → «Nueva marca»: elegí la carpeta del cliente (o la tuya) dentro de CLIENTES y armá el brand book.
2. **Editar**: pegá un guion, elegí estilo y marca, y mandalo a la cola.
3. **Cola del editor** → «Procesar cola»: se abre Claude Code y edita. Los permisos los aprobás vos en esa ventana.
4. **Revisar**: mirá la versión, comentá en el tiempo y aprobá (o pedí que la rehaga).

## Actualizar

Cuando haya estilos nuevos o arreglos:

```powershell
cd "D:\Sala de Edicion"
git pull
npm install
cd motor
npm install
```

Después cerrá la ventana del servidor y abrí de nuevo `Abrir Sala de Edicion.bat`. Tus marcas, tu cola y tu configuración (carpeta `datos/`) no se tocan.
