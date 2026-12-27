# Ventana del instalador de la Sala de Edición.
# La abre «Instalar Sala de Edicion.bat». El trabajo lo hace instalar.ps1 en segundo plano, que anota
# su avance en un archivo (paso|…, ok|…, detalle|…, error|…, fin|…); esta ventana lo lee y lo muestra.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase

$TEMPORAL = Join-Path $env:TEMP 'sala-instalador'
New-Item -ItemType Directory -Force $TEMPORAL | Out-Null
$AVANCE = Join-Path $TEMPORAL 'avance.txt'
$DETALLE = Join-Path $TEMPORAL 'detalle.txt'
$MOTOR = Join-Path $PSScriptRoot 'instalar.ps1'

# Pasos que ve la persona. «motor»: nombres de los pasos de instalar.ps1 que abarca. «peso»: parte de la barra.
$PASOS = @(
  @{ titulo = 'Programas que necesita la Sala'; nota = 'Si Windows pide permiso, aceptá.'; peso = 25; motor = @('Programas necesarios') }
  @{ titulo = 'Claude'; nota = 'Es quien va a editar tus videos.'; peso = 10; motor = @('Claude Code') }
  @{ titulo = 'La Sala'; nota = 'Preparando la app.'; peso = 10; motor = @('Carpeta de la Sala', 'Dependencias de la app') }
  @{ titulo = 'Motor de video'; nota = 'Puede tardar varios minutos.'; peso = 25; motor = @('Motor de video (Remotion)') }
  @{ titulo = 'Transcripción y recortes'; nota = 'Puede tardar varios minutos.'; peso = 25; motor = @('Herramientas de Python (transcripción y recortes)') }
  @{ titulo = 'Últimos detalles'; nota = 'Ya casi está.'; peso = 5; motor = @('Armando la pantalla', 'Skills para tu Claude', 'Acceso directo') }
)

[xml]$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
  Title="Instalar la Sala de Edición" Width="560" Height="680" ResizeMode="CanMinimize" WindowStartupLocation="CenterScreen"
  Background="#08080A" FontFamily="Segoe UI" Foreground="#F4F4F6" UseLayoutRounding="True">
  <Window.Resources>
    <Style TargetType="Button">
      <Setter Property="Foreground" Value="#F4F4F6"/><Setter Property="Background" Value="#1B1B1F"/>
      <Setter Property="FontSize" Value="15"/><Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Padding" Value="22,11"/><Setter Property="Margin" Value="0,0,10,0"/><Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template"><Setter.Value>
        <ControlTemplate TargetType="Button">
          <Border x:Name="b" Background="{TemplateBinding Background}" CornerRadius="10" Padding="{TemplateBinding Padding}" BorderThickness="2" BorderBrush="Transparent">
            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
          </Border>
          <ControlTemplate.Triggers>
            <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="b" Property="Opacity" Value="0.88"/></Trigger>
            <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="b" Property="BorderBrush" Value="#F4F4F6"/></Trigger>
          </ControlTemplate.Triggers>
        </ControlTemplate>
      </Setter.Value></Setter>
    </Style>
  </Window.Resources>
  <Grid Margin="36,30,36,30">
    <Grid.RowDefinitions>
      <RowDefinition Height="Auto"/><RowDefinition Height="Auto"/><RowDefinition Height="*"/><RowDefinition Height="Auto"/><RowDefinition Height="Auto"/>
    </Grid.RowDefinitions>
    <StackPanel Orientation="Horizontal">
      <Border Width="52" Height="52" CornerRadius="13" Background="#141417" BorderBrush="#2A2A30" BorderThickness="1">
        <Path Data="M 8,36 C 20,36 19,13 26,13 C 33,13 32,36 44,36" Stroke="#549EFF" StrokeThickness="3.5" StrokeStartLineCap="Round" StrokeEndLineCap="Round"/>
      </Border>
      <StackPanel Margin="16,0,0,0" VerticalAlignment="Center">
        <TextBlock Text="Sala de Edición" FontSize="23" FontWeight="SemiBold"/>
        <TextBlock Text="Editá tus videos con Claude" FontSize="14" Foreground="#9A9AA3"/>
      </StackPanel>
    </StackPanel>
    <TextBlock x:Name="mensaje" Grid.Row="1" Margin="0,24,0,18" FontSize="15" LineHeight="22" TextWrapping="Wrap" Foreground="#C9C9D1"/>
    <Border Grid.Row="2" Background="#141417" CornerRadius="16" Padding="22,8">
      <Grid>
        <StackPanel x:Name="lista" VerticalAlignment="Center"/>
        <ScrollViewer x:Name="errorCaja" Visibility="Collapsed" VerticalScrollBarVisibility="Auto" Margin="0,10">
          <TextBlock x:Name="errorTexto" TextWrapping="Wrap" FontSize="15" LineHeight="23"/>
        </ScrollViewer>
      </Grid>
    </Border>
    <StackPanel x:Name="zonaBarra" Grid.Row="3" Margin="0,20,0,0" Visibility="Hidden">
      <Border Height="8" CornerRadius="4" Background="#1B1B1F" HorizontalAlignment="Stretch">
        <Border x:Name="barra" Height="8" Width="0" CornerRadius="4" Background="#549EFF" HorizontalAlignment="Left"/>
      </Border>
      <TextBlock x:Name="detalle" Margin="0,9,0,0" FontSize="13" Foreground="#9A9AA3" TextTrimming="CharacterEllipsis"/>
    </StackPanel>
    <StackPanel Grid.Row="4" Orientation="Horizontal" Margin="0,18,0,0" MinHeight="48">
      <Button x:Name="principal" Background="#549EFF" Foreground="#08080A"/>
      <Button x:Name="secundario" Visibility="Collapsed"/>
    </StackPanel>
  </Grid>
</Window>
'@
$ventana = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xaml))
$ui = @{}
foreach ($n in 'mensaje', 'lista', 'errorCaja', 'errorTexto', 'zonaBarra', 'barra', 'detalle', 'principal', 'secundario') { $ui[$n] = $ventana.FindName($n) }
$icono = Join-Path $PSScriptRoot 'sala.ico'
if (Test-Path $icono) { $ventana.Icon = [Windows.Media.Imaging.BitmapFrame]::Create([Uri]$icono) }
$pincel = { param($c) (New-Object Windows.Media.BrushConverter).ConvertFromString($c) }

# Filas de la lista de pasos.
$filas = foreach ($p in $PASOS) {
  $fila = New-Object Windows.Controls.StackPanel; $fila.Orientation = 'Horizontal'; $fila.Margin = '0,8'
  $marca = New-Object Windows.Controls.TextBlock; $marca.Width = 32; $marca.FontSize = 17; $marca.FontFamily = 'Segoe UI Symbol'; $marca.VerticalAlignment = 'Center'
  $textos = New-Object Windows.Controls.StackPanel
  $titulo = New-Object Windows.Controls.TextBlock; $titulo.Text = $p.titulo; $titulo.FontSize = 15
  $nota = New-Object Windows.Controls.TextBlock; $nota.Text = $p.nota; $nota.FontSize = 13; $nota.Foreground = & $pincel '#9A9AA3'; $nota.Visibility = 'Collapsed'
  [void]$textos.Children.Add($titulo); [void]$textos.Children.Add($nota)
  [void]$fila.Children.Add($marca); [void]$fila.Children.Add($textos); [void]$ui.lista.Children.Add($fila)
  @{ marca = $marca; titulo = $titulo; nota = $nota }
}

$S = @{ modo = 'inicio'; actual = -1; proceso = $null; leidas = 0; desde = $null; error = ''; sala = $PSScriptRoot }

function Pintar-Pasos {
  for ($i = 0; $i -lt $filas.Count; $i++) {
    $f = $filas[$i]
    if ($S.modo -eq 'listo' -or $i -lt $S.actual) { $signo = [string][char]0x2714; $color = '#2FBF86'; $texto = '#F4F4F6' }
    elseif ($i -eq $S.actual) { $signo = [string][char]0x25CF; $color = '#549EFF'; $texto = '#F4F4F6' }
    else { $signo = [string][char]0x25CB; $color = '#5C5C66'; $texto = '#9A9AA3' }
    $f.marca.Text = $signo; $f.marca.Foreground = & $pincel $color; $f.titulo.Foreground = & $pincel $texto
    $f.nota.Visibility = if ($i -eq $S.actual -and $S.modo -eq 'instalando') { 'Visible' } else { 'Collapsed' }
  }
  $hecho = 0
  for ($i = 0; $i -lt $S.actual; $i++) { $hecho += $PASOS[$i].peso }
  if ($S.modo -eq 'listo') { $hecho = 100 }
  $ui.barra.Width = [math]::Max(8, $ui.zonaBarra.ActualWidth * $hecho / 100)
}

function Mostrar($modo) {
  $S.modo = $modo
  $ui.lista.Visibility = if ($modo -eq 'error') { 'Collapsed' } else { 'Visible' }
  $ui.errorCaja.Visibility = if ($modo -eq 'error') { 'Visible' } else { 'Collapsed' }
  $ui.zonaBarra.Visibility = if ($modo -in 'instalando', 'listo') { 'Visible' } else { 'Hidden' }
  $ui.principal.Visibility = if ($modo -eq 'instalando') { 'Collapsed' } else { 'Visible' }
  $ui.secundario.Visibility = if ($modo -in 'error', 'listo') { 'Visible' } else { 'Collapsed' }
  switch ($modo) {
    'inicio' {
      $ui.mensaje.Text = "Vamos a dejar todo listo en tu PC. Puede tardar entre 10 y 20 minutos, según tu internet.`nLa Sala queda en: $PSScriptRoot"
      $ui.principal.Content = 'Instalar'
    }
    'instalando' { $ui.mensaje.Text = 'Instalando. Podés seguir usando la PC: dejá esta ventana abierta y mirá si Windows te pide algún permiso.' }
    'error' {
      $ui.mensaje.Text = 'La instalación se frenó. Lo que ya se instaló queda guardado: al reintentar, sigue desde ahí.'
      $ui.errorTexto.Text = $S.error
      $ui.principal.Content = 'Reintentar'; $ui.secundario.Content = 'Copiar detalle para pedir ayuda'
    }
    'listo' {
      $ui.mensaje.Text = 'La Sala ya está instalada. Primero iniciá sesión con tu cuenta de Claude; después abrí la Sala. Más adelante la encontrás en tu escritorio.'
      $ui.detalle.Text = 'Instalación terminada'
      $ui.principal.Content = 'Iniciar sesión en Claude'; $ui.secundario.Content = 'Abrir la Sala'
    }
  }
  Pintar-Pasos
}

function Empezar {
  Remove-Item $AVANCE, $DETALLE -ErrorAction SilentlyContinue
  $S.actual = 0; $S.leidas = 0; $S.error = ''; $S.ultimo = 'Empezando…'; $S.termino = $false; $S.desde = Get-Date
  # Comparte la ventana de consola de este programa (minimizada), así se puede mirar qué está haciendo.
  $info = New-Object Diagnostics.ProcessStartInfo 'cmd.exe', "/d /c `"powershell -NoProfile -ExecutionPolicy Bypass -File `"$MOTOR`" -Avance `"$AVANCE`" > `"$DETALLE`" 2>&1`""
  $info.UseShellExecute = $false; $info.WorkingDirectory = $PSScriptRoot
  $S.proceso = [Diagnostics.Process]::Start($info)
  Mostrar 'instalando'
}

function Leer-Avance {
  if (-not (Test-Path $AVANCE)) { return }
  $lineas = @(Get-Content $AVANCE -Encoding UTF8 -ErrorAction SilentlyContinue)
  while ($S.leidas -lt $lineas.Count) {
    $tipo, $texto = $lineas[$S.leidas] -split '\|', 2
    $S.leidas++
    switch ($tipo) {
      'paso' { for ($i = 0; $i -lt $PASOS.Count; $i++) { if ($PASOS[$i].motor -contains $texto) { $S.actual = $i } }; $S.ultimo = 'Trabajando…' }
      'error' { $S.error = $texto -creplace 'volvé a correr (el|este) instalador', 'tocá «Reintentar»' -creplace 'Volvé a correr (el|este) instalador', 'Tocá «Reintentar»' }
      'fin' { $S.sala = $texto; $S.termino = $true }
      default { $S.ultimo = $texto }
    }
  }
}

$reloj = New-Object Windows.Threading.DispatcherTimer
$reloj.Interval = [TimeSpan]::FromMilliseconds(400)
$reloj.Add_Tick({
  if ($S.modo -ne 'instalando') { return }
  $cerro = $S.proceso.HasExited
  Leer-Avance
  Pintar-Pasos
  $min = [math]::Floor(((Get-Date) - $S.desde).TotalMinutes)
  $ui.detalle.Text = "$($S.ultimo)" + $(if ($min -ge 1) { "  ·  van $min min" })
  if (-not $cerro) { return }
  if ($S.termino) { Mostrar 'listo' }
  else {
    if (-not $S.error) { $S.error = 'El instalador se cerró antes de terminar. Tocá «Reintentar».' }
    Mostrar 'error'
  }
})

$ui.principal.Add_Click({
  if ($S.modo -in 'inicio', 'error') { Empezar }
  elseif ($S.modo -eq 'listo') {
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
    $claude = (Get-Command claude -ErrorAction SilentlyContinue | Select-Object -First 1).Source
    if (-not $claude) { $claude = Join-Path $env:USERPROFILE '.local\bin\claude.exe' }
    Start-Process $claude -WorkingDirectory $S.sala
  }
})
$ui.secundario.Add_Click({
  if ($S.modo -eq 'error') {
    $log = if (Test-Path $DETALLE) { [IO.File]::ReadAllText($DETALLE, [Text.Encoding]::GetEncoding([Globalization.CultureInfo]::CurrentCulture.TextInfo.OEMCodePage)) } else { '' }
    [Windows.Clipboard]::SetText("$($S.error)`r`n`r`n$log")
    $ui.secundario.Content = 'Copiado: pegalo en un mensaje'
  }
  elseif ($S.modo -eq 'listo') {
    Start-Process (Join-Path $S.sala 'Abrir Sala de Edicion.bat') -WorkingDirectory $S.sala -WindowStyle Minimized; $ventana.Close()
  }
})
$ventana.Add_Closing({
  param($origen, $e)
  if ($S.modo -ne 'instalando') { return }
  $r = [Windows.MessageBox]::Show($ventana, 'La instalación no terminó. ¿Querés cerrarla igual? Podés retomarla después.', 'Sala de Edición', 'YesNo', 'Question')
  if ($r -ne 'Yes') { $e.Cancel = $true; return }
  if (-not $S.proceso.HasExited) { taskkill.exe /PID $S.proceso.Id /T /F | Out-Null }
})
$ventana.Add_ContentRendered({ Pintar-Pasos })

Mostrar 'inicio'
$reloj.Start()
[void]$ventana.ShowDialog()
$reloj.Stop()
