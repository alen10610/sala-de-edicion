# Instalador de la Sala de Edición para Windows.
# Lo ejecuta instalador-visual.ps1 (la ventana que abre «Instalar Sala de Edicion.bat»); también anda solo, en una consola. Se puede correr de nuevo: lo que ya está instalado lo saltea.
#
# Qué hace:
#   1. Instala lo que falte con winget: Git, Node.js, Python y FFmpeg.
#   2. Instala Claude Code (paquete oficial de Anthropic en winget) si no está.
#      Si la PC no tiene winget, abre la página oficial del programa que falta.
#   3. Deja la Sala conectada al repositorio oficial (para tener versiones y actualizaciones).
#   4. Instala las dependencias (npm y Python) y arma la pantalla.
#   5. Crea el acceso directo «Sala de Edición» en el escritorio y la abre.
# No toca datos/ (tus marcas, cola y guiones) si ya existían.

# Con -Avance <archivo> (lo usa instalador-visual.ps1) anota ahí cada paso, no pregunta nada y no abre programas al final.
param([string]$Avance)

$ErrorActionPreference = 'Stop'
function Anotar($tipo, $t) { if ($Avance) { [IO.File]::AppendAllText($Avance, "$tipo|$t`r`n", (New-Object Text.UTF8Encoding $false)) } }
$REPO = 'https://github.com/alen10610/sala-de-edicion.git'
$Host.UI.RawUI.WindowTitle = 'Instalando la Sala de Edición'

function Paso($t) { Anotar paso $t; Write-Host ''; Write-Host "==> $t" -ForegroundColor Cyan }
function Ok($t) { Anotar ok $t; Write-Host "    $t" -ForegroundColor Green }
function Aviso($t) { Write-Host "    $t" -ForegroundColor Yellow }
function Refrescar-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Existe($cmd) {
  $c = Get-Command $cmd -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $c) { return $false }
  # El «python» de WindowsApps es un atajo a Microsoft Store, no Python de verdad (winget sí vive ahí).
  if ($cmd -eq 'python' -and $c.Source -like '*\WindowsApps\python*') { return $false }
  return $true
}
# Frena la instalación si el último programa terminó con error (PowerShell no lo hace solo).
function Exigir($que, $ayuda) {
  if ($LASTEXITCODE -ne 0) { throw "$que. $ayuda" }
}
$RED = 'Revisá tu conexión a internet y volvé a correr el instalador.'
function Instalar-Winget($id, $nombre, $cmd, $pagina) {
  if (Existe $cmd) { Ok "$nombre ya está instalado."; return }
  if (-not (Existe 'winget')) {
    Start-Process $pagina
    if ($cmd -eq 'python') { $nombre = 'Python (al instalarlo, tildá «Add python.exe to PATH»)' }
    throw "Falta $nombre y esta PC no tiene winget para instalarlo solo. Te abrí su página oficial: descargalo e instalalo con las opciones por defecto, y volvé a correr este instalador"
  }
  Anotar detalle "Instalando $nombre…"
  Write-Host "    Instalando $nombre…"
  winget install --id $id -e --silent --accept-source-agreements --accept-package-agreements | Out-Null
  Refrescar-Path
  if (Existe $cmd) { Ok "$nombre instalado."; return }
  throw "$nombre no quedó disponible. Cerrá esta ventana y volvé a correr el instalador; si pasa de nuevo, instalalo a mano (docs/instalacion.md)."
}

try {
  Write-Host 'Sala de Edición · instalador' -ForegroundColor White
  Write-Host 'Puede tardar 10-20 minutos la primera vez. Si Windows pregunta si permitís instalar algo, aceptá.'

  Paso 'Programas necesarios'
  Instalar-Winget 'Git.Git' 'Git' 'git' 'https://git-scm.com/download/win'
  Instalar-Winget 'OpenJS.NodeJS.LTS' 'Node.js' 'node' 'https://nodejs.org/es/download'
  $v = [version]((node --version) -replace '^v', '')
  if ($v -lt [version]'20.11.0') { throw "Tenés Node.js $v y la Sala necesita 20.11 o más nuevo. Actualizalo desde https://nodejs.org (versión LTS) y volvé a correr el instalador." }
  Instalar-Winget 'Python.Python.3.12' 'Python' 'python' 'https://www.python.org/downloads/release/python-31210/'
  Instalar-Winget 'Gyan.FFmpeg' 'FFmpeg' 'ffmpeg' 'https://www.gyan.dev/ffmpeg/builds/'

  Paso 'Claude Code'
  Refrescar-Path
  $claudeLocal = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
  $claudeNuevo = $false
  if ((Existe 'claude') -or (Test-Path $claudeLocal)) { Ok 'Claude Code ya está instalado.' }
  else {
    Instalar-Winget 'Anthropic.ClaudeCode' 'Claude Code' 'claude' 'https://code.claude.com/docs/es/setup'
    $claudeNuevo = $true
    Ok 'Claude Code instalado. Al final se abre para que inicies sesión.'
  }

  Paso 'Carpeta de la Sala'
  if (Test-Path (Join-Path $PSScriptRoot 'package.json')) {
    $SALA = $PSScriptRoot  # se descomprimió el ZIP: se instala acá mismo
  } else {
    $SALA = Join-Path $env:USERPROFILE 'Sala de Edicion'
    if (-not (Test-Path (Join-Path $SALA 'package.json'))) {
      Write-Host "    Descargando la Sala en $SALA…"
      git clone -q $REPO $SALA
      Exigir 'No se pudo descargar la Sala' $RED
    }
  }
  Set-Location $SALA
  Ok "La Sala queda en: $SALA"

  # Conectar con el repositorio oficial (versiones, «volver a la original» y actualizaciones).
  # Si una instalación anterior se cortó a la mitad, retoma desde acá.
  if (-not (Test-Path (Join-Path $SALA '.git'))) { git init -q; Exigir 'No se pudo preparar el historial de versiones' '' }
  git config core.autocrlf true
  git show-ref --verify --quiet refs/heads/main
  if ($LASTEXITCODE -ne 0) {
    if (-not (git remote)) { git remote add origin $REPO }
    git fetch -q origin
    Exigir 'No se pudo conectar con el repositorio de la Sala' $RED
    git symbolic-ref HEAD refs/heads/main
    git reset -q origin/main          # deja tus archivos como están y toma el historial oficial
    Exigir 'No se pudo tomar el historial oficial' ''
    git branch -q --set-upstream-to=origin/main main
  }
  git config user.name 'Sala de Edición'
  git config user.email 'sala@local'
  Ok 'Conectada al repositorio oficial (versiones y actualizaciones).'

  Paso 'Dependencias de la app'
  npm.cmd install --no-fund --no-audit --loglevel=error
  Exigir 'No se pudieron instalar las dependencias de la app' $RED
  Ok 'App lista.'
  Paso 'Motor de video (Remotion)'
  Push-Location motor
  npm.cmd install --no-fund --no-audit --loglevel=error
  Pop-Location
  Exigir 'No se pudo instalar el motor de video' $RED
  Ok 'Motor listo.'
  Paso 'Herramientas de Python (transcripción y recortes)'
  python -m pip install --quiet --disable-pip-version-check -r motor/scripts/requisitos.txt
  Exigir 'No se pudieron instalar las herramientas de Python' $RED
  Ok 'Herramientas listas.'

  Paso 'Armando la pantalla'
  npm.cmd run build --silent
  Exigir 'No se pudo armar la pantalla' 'Volvé a correr el instalador.'
  Ok 'Pantalla lista.'

  Paso 'Skills para tu Claude'
  $skills = Join-Path $SALA '.claude\skills'
  if (Test-Path $skills) {
    foreach ($d in Get-ChildItem $skills -Directory) {
      $destino = Join-Path $env:USERPROFILE ".claude\skills\$($d.Name)"
      New-Item -ItemType Directory -Force $destino | Out-Null
      $texto = (Get-Content (Join-Path $d.FullName 'SKILL.md') -Raw -Encoding UTF8).Replace('{SALA}', $SALA)
      [IO.File]::WriteAllText((Join-Path $destino 'SKILL.md'), $texto, (New-Object Text.UTF8Encoding $false))
    }
    Ok 'Tu Claude ya sabe crear estilos nuevos para la Sala (skill «crear-estilo»).'
  }

  Paso 'Acceso directo'
  $escritorio = [Environment]::GetFolderPath('Desktop')
  $ws = New-Object -ComObject WScript.Shell
  $acceso = $ws.CreateShortcut((Join-Path $escritorio 'Sala de Edición.lnk'))
  $acceso.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
  $acceso.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $SALA 'abrir-sala.ps1')`""
  $acceso.WindowStyle = 7
  $acceso.IconLocation = Join-Path $SALA 'sala.ico'
  $acceso.WorkingDirectory = $SALA
  $acceso.Save()
  Ok 'En tu escritorio quedó «Sala de Edición».'

  Anotar fin $SALA
  if ($Avance) { exit 0 }
  Write-Host ''
  Write-Host '¡Listo!' -ForegroundColor Green
  Write-Host 'Antes de editar, una sola vez:'
  Write-Host '  1. Iniciá sesión con tu cuenta de Claude en Claude Code (si lo instalamos ahora, se abre en otra ventana).'
  Write-Host '  2. En claude.ai → Configuración → Conectores, conectá tus cuentas (ElevenLabs, HeyGen, Magnific…).'
  Write-Host '     Guía: docs/conectores.md'
  Write-Host ''
  Write-Host 'Ahora se abre la Sala. La próxima vez, abrila desde el acceso directo del escritorio.'
  if ($claudeNuevo) { Start-Process (Get-Command claude).Source -WorkingDirectory $SALA }
  Start-Process (Join-Path $SALA 'Abrir Sala de Edicion.bat') -WorkingDirectory $SALA
}
catch {
  Anotar error "$($_.Exception.Message)"
  Write-Host ''
  Write-Host "No se pudo terminar: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host 'La Sala todavía NO quedó instalada. Podés volver a correr el instalador: lo que ya está lo saltea.'
  Write-Host 'Si se repite, sacale una captura a esta ventana para pedir ayuda.'
}
if ($Avance) { exit 1 }
Write-Host ''
Read-Host 'Tocá Enter para cerrar'
