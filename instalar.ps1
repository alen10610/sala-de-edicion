# Instalador de la Sala de Edición para Windows.
# Lo ejecuta «Instalar Sala de Edicion.bat» (doble clic). Se puede correr de nuevo: lo que ya está instalado lo saltea.
#
# Qué hace:
#   1. Instala lo que falte con winget: Git, Node.js, Python y FFmpeg.
#   2. Instala Claude Code (el instalador oficial de Anthropic) si no está.
#   3. Deja la Sala conectada al repositorio oficial (para tener versiones y actualizaciones).
#   4. Instala las dependencias (npm y Python) y arma la pantalla.
#   5. Crea el acceso directo «Sala de Edición» en el escritorio y la abre.
# No toca datos/ (tus marcas, cola y guiones) si ya existían.

$ErrorActionPreference = 'Stop'
$REPO = 'https://github.com/alen10610/sala-de-edicion.git'
$Host.UI.RawUI.WindowTitle = 'Instalando la Sala de Edición'

function Paso($t) { Write-Host ''; Write-Host "==> $t" -ForegroundColor Cyan }
function Ok($t) { Write-Host "    $t" -ForegroundColor Green }
function Aviso($t) { Write-Host "    $t" -ForegroundColor Yellow }
function Refrescar-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Existe($cmd) {
  $c = Get-Command $cmd -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $c) { return $false }
  # El «python» de WindowsApps es un atajo a Microsoft Store, no Python de verdad.
  if ($c.Source -like '*\WindowsApps\*') { return $false }
  return $true
}
function Instalar-Winget($id, $nombre, $cmd) {
  if (Existe $cmd) { Ok "$nombre ya está instalado."; return }
  if (-not (Existe 'winget')) {
    throw "Falta winget para instalar $nombre. Instalá «Instalador de aplicación» desde Microsoft Store (o $nombre a mano) y volvé a correr el instalador."
  }
  Write-Host "    Instalando $nombre…"
  winget install --id $id -e --silent --accept-source-agreements --accept-package-agreements | Out-Null
  Refrescar-Path
  if (Existe $cmd) { Ok "$nombre instalado." } else { Aviso "$nombre se instaló pero esta ventana todavía no lo ve. Si algo falla abajo, cerrá y volvé a abrir el instalador." }
}

try {
  Write-Host 'Sala de Edición · instalador' -ForegroundColor White
  Write-Host 'Puede tardar 10-20 minutos la primera vez. Si Windows pregunta si permitís instalar algo, aceptá.'

  Paso 'Programas necesarios'
  Instalar-Winget 'Git.Git' 'Git' 'git'
  Instalar-Winget 'OpenJS.NodeJS.LTS' 'Node.js' 'node'
  Instalar-Winget 'Python.Python.3.12' 'Python' 'python'
  Instalar-Winget 'Gyan.FFmpeg' 'FFmpeg' 'ffmpeg'

  Paso 'Claude Code'
  Refrescar-Path
  $claudeLocal = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
  if ((Existe 'claude') -or (Test-Path $claudeLocal)) { Ok 'Claude Code ya está instalado.' }
  else {
    Write-Host '    Instalando Claude Code (instalador oficial de claude.ai)…'
    Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression
    Refrescar-Path
    Ok 'Claude Code instalado. Al final te explico cómo iniciar sesión.'
  }

  Paso 'Carpeta de la Sala'
  if (Test-Path (Join-Path $PSScriptRoot 'package.json')) {
    $SALA = $PSScriptRoot  # se descomprimió el ZIP: se instala acá mismo
  } else {
    $SALA = Join-Path $env:USERPROFILE 'Sala de Edicion'
    if (-not (Test-Path (Join-Path $SALA 'package.json'))) {
      Write-Host "    Descargando la Sala en $SALA…"
      git clone -q $REPO $SALA
    }
  }
  Set-Location $SALA
  Ok "La Sala queda en: $SALA"

  # Conectar con el repositorio oficial (versiones, «volver a la original» y actualizaciones).
  if (-not (Test-Path (Join-Path $SALA '.git'))) {
    git init -q
    git remote add origin $REPO
    git fetch -q origin
    git reset -q origin/main          # deja tus archivos como están y toma el historial oficial
    git branch -q -M main
    git branch -q --set-upstream-to=origin/main main
  }
  git config user.name 'Sala de Edición'
  git config user.email 'sala@local'
  git config core.autocrlf true
  Ok 'Conectada al repositorio oficial (versiones y actualizaciones).'

  Paso 'Dependencias de la app'
  npm install --no-fund --no-audit --loglevel=error
  Ok 'App lista.'
  Paso 'Motor de video (Remotion)'
  Push-Location motor; npm install --no-fund --no-audit --loglevel=error; Pop-Location
  Ok 'Motor listo.'
  Paso 'Herramientas de Python (transcripción y recortes)'
  python -m pip install --quiet --disable-pip-version-check -r motor/scripts/requisitos.txt
  Ok 'Herramientas listas.'

  Paso 'Armando la pantalla'
  npm run build --silent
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
  $acceso.TargetPath = Join-Path $SALA 'Abrir Sala de Edicion.bat'
  $acceso.WorkingDirectory = $SALA
  $acceso.Save()
  Ok 'En tu escritorio quedó «Sala de Edición».'

  Write-Host ''
  Write-Host '¡Listo!' -ForegroundColor Green
  Write-Host 'Antes de editar, una sola vez:'
  Write-Host '  1. Abrí una terminal, escribí  claude  y tocá Enter. Iniciá sesión con tu cuenta de Claude.'
  Write-Host '  2. En claude.ai → Configuración → Conectores, conectá tus cuentas (ElevenLabs, HeyGen, Magnific…).'
  Write-Host '     Guía: docs/conectores.md'
  Write-Host ''
  Write-Host 'Ahora se abre la Sala. La próxima vez, abrila desde el acceso directo del escritorio.'
  Start-Process (Join-Path $SALA 'Abrir Sala de Edicion.bat') -WorkingDirectory $SALA
}
catch {
  Write-Host ''
  Write-Host "No se pudo terminar: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host 'Podés volver a correr el instalador: lo que ya quedó instalado lo saltea.'
}
Write-Host ''
Read-Host 'Tocá Enter para cerrar'
