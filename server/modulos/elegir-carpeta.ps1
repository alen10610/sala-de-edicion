# Abre la ventana de Windows para elegir una carpeta (o archivos, con -Archivos) y escribe lo elegido, una ruta por línea (nada si se cancela).
param([string]$Titulo = 'Elegí una carpeta', [string]$Inicio = '', [switch]$Archivos)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
Add-Type -AssemblyName System.Windows.Forms
[Windows.Forms.Application]::EnableVisualStyles()

# Ventana invisible que hace de dueña, para que el selector aparezca delante del navegador.
$duena = New-Object Windows.Forms.Form
$duena.TopMost = $true; $duena.ShowInTaskbar = $false; $duena.Opacity = 0
$duena.FormBorderStyle = 'None'; $duena.StartPosition = 'CenterScreen'; $duena.Size = New-Object Drawing.Size 1, 1
$duena.Show(); $duena.Activate()

function Elegir-Moderna {
  # La misma ventana del Explorador (con «Nueva carpeta»): .NET la usa por dentro, en modo carpetas.
  $d = New-Object Windows.Forms.OpenFileDialog
  $d.Title = $Titulo
  if ($Inicio) { $d.InitialDirectory = $Inicio }
  $priv = [Reflection.BindingFlags]'Instance,NonPublic,Public'
  $tipo = [Windows.Forms.FileDialog]
  $nativo = $tipo.Assembly.GetType('System.Windows.Forms.FileDialogNative+IFileDialog')
  $v = $d.GetType().GetMethod('CreateVistaDialog', $priv).Invoke($d, @())
  [void]$tipo.GetMethod('OnBeforeVistaDialog', $priv).Invoke($d, @($v))
  $op = [uint32]$tipo.GetMethod('GetOptions', $priv).Invoke($d, @())
  [void]$nativo.GetMethod('SetOptions').Invoke($v, @([uint32]($op -bor 0x20)))  # 0x20 = elegir carpetas
  if ($nativo.GetMethod('Show').Invoke($v, @($duena.Handle)) -ne 0) { return '' }
  $r = @($null)
  [void]$nativo.GetMethod('GetResult').Invoke($v, $r)
  $item = $tipo.Assembly.GetType('System.Windows.Forms.FileDialogNative+IShellItem')
  $sigdn = $tipo.Assembly.GetType('System.Windows.Forms.FileDialogNative+SIGDN')
  $n = @([Enum]::ToObject($sigdn, [uint32]2147844096), $null)                   # ruta completa en el disco
  [void]$item.GetMethod('GetDisplayName').Invoke($r[0], $n)
  return [string]$n[1]
}
function Elegir-Clasica {
  $d = New-Object Windows.Forms.FolderBrowserDialog
  $d.Description = $Titulo; $d.ShowNewFolderButton = $true
  if ($Inicio) { $d.SelectedPath = $Inicio }
  if ($d.ShowDialog($duena) -eq 'OK') { return $d.SelectedPath }
  return ''
}

function Elegir-Archivos {
  $d = New-Object Windows.Forms.OpenFileDialog
  $d.Title = $Titulo; $d.Multiselect = $true
  $d.Filter = 'Videos e imágenes|*.mp4;*.mov;*.m4v;*.webm;*.jpg;*.jpeg;*.png;*.webp'
  if ($Inicio) { $d.InitialDirectory = $Inicio }
  if ($d.ShowDialog($duena) -eq 'OK') { return $d.FileNames -join "`n" }
  return ''
}

if ($Archivos) { $ruta = Elegir-Archivos }
else { try { $ruta = Elegir-Moderna } catch { $ruta = Elegir-Clasica } }
$duena.Close()
[Console]::Out.Write($ruta)
