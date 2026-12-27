# Abre la Sala de Edición sin dejar una ventana negra: queda un ícono al lado del reloj
# (doble clic = abrir; clic derecho = «Abrir la Sala» / «Cerrar la Sala»).
# Si la Sala pide reiniciarse (código 3, cambio de versión), la vuelve a arrancar sola.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()

$PUERTO = if ($env:SALA_PUERTO) { $env:SALA_PUERTO } else { '4321' }
$URL = "http://localhost:$PUERTO"
$REGISTRO = Join-Path $env:TEMP "sala-servidor-$PUERTO.log"
$env:SALA_REINICIABLE = '1'
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

function Responde {
  $c = New-Object Net.Sockets.TcpClient
  try { return $c.ConnectAsync('127.0.0.1', [int]$PUERTO).Wait(300) } catch { return $false } finally { $c.Close() }
}
if (Responde) { Start-Process $URL; exit }  # ya estaba abierta

function Arrancar($comando) {
  $info = New-Object Diagnostics.ProcessStartInfo 'cmd.exe', "/d /c `"($comando) > `"$REGISTRO`" 2>&1`""
  $info.UseShellExecute = $false; $info.CreateNoWindow = $true; $info.WorkingDirectory = $PSScriptRoot
  return [Diagnostics.Process]::Start($info)
}

$archivoIcono = Join-Path $PSScriptRoot 'sala.ico'
$icono = if (Test-Path $archivoIcono) { New-Object Drawing.Icon $archivoIcono } else { [Drawing.SystemIcons]::Application }

# Cartel mientras arranca.
$cartel = New-Object Windows.Forms.Form
$cartel.Text = 'Sala de Edición'; $cartel.FormBorderStyle = 'None'; $cartel.StartPosition = 'CenterScreen'
$cartel.ClientSize = New-Object Drawing.Size 340, 96; $cartel.BackColor = [Drawing.Color]::FromArgb(20, 20, 23); $cartel.TopMost = $true; $cartel.Icon = $icono
$texto = New-Object Windows.Forms.Label
$texto.Text = 'Abriendo la Sala de Edición…'; $texto.Dock = 'Fill'; $texto.TextAlign = 'MiddleCenter'
$texto.ForeColor = [Drawing.Color]::FromArgb(244, 244, 246); $texto.Font = New-Object Drawing.Font 'Segoe UI', 12
$cartel.Controls.Add($texto)

$S = @{ proceso = (Arrancar 'npm.cmd run build & node server/index.js'); lista = $false; cerrando = $false }

$bandeja = New-Object Windows.Forms.NotifyIcon
$bandeja.Icon = $icono; $bandeja.Text = 'Sala de Edición'; $bandeja.Visible = $true
$menu = New-Object Windows.Forms.ContextMenuStrip
$abrir = $menu.Items.Add('Abrir la Sala'); $cerrar = $menu.Items.Add('Cerrar la Sala')
$bandeja.ContextMenuStrip = $menu

function Terminar {
  $S.cerrando = $true
  if (-not $S.proceso.HasExited) { taskkill.exe /PID $S.proceso.Id /T /F | Out-Null }
  $bandeja.Visible = $false; $bandeja.Dispose()
  [Windows.Forms.Application]::Exit()
}
$abrir.Add_Click({ Start-Process $URL })
$bandeja.Add_DoubleClick({ Start-Process $URL })
$cerrar.Add_Click({ Terminar })

$reloj = New-Object Windows.Forms.Timer
$reloj.Interval = 500
$reloj.Add_Tick({
  if ($S.cerrando) { return }
  if ($S.proceso.HasExited) {
    if ($S.proceso.ExitCode -eq 3) { $S.proceso = Arrancar 'node server/index.js'; return }
    $S.cerrando = $true; $cartel.Hide()
    $fin = if (Test-Path $REGISTRO) { (Get-Content $REGISTRO -Tail 6) -join "`n" } else { '' }
    [void][Windows.Forms.MessageBox]::Show("La Sala se cerró por un error. Volvé a abrirla; si se repite, sacale una captura a este aviso.`n`n$fin", 'Sala de Edición', 'OK', 'Error')
    Terminar; return
  }
  if (-not $S.lista -and (Responde)) {
    $S.lista = $true; $cartel.Hide(); Start-Process $URL
    $bandeja.ShowBalloonTip(5000, 'La Sala está abierta', 'Para cerrarla: clic derecho en este ícono, al lado del reloj.', 'None')
  }
})
$reloj.Start()
$cartel.Show()
[Windows.Forms.Application]::Run()
