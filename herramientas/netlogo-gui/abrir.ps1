# Abre un modelo en NetLogo con el teclado (Ctrl+O y la ruta) y coloca la ventana principal.
#   abrir.ps1 <ruta del modelo> <título de la ventana actual> [-Ancho 1400 -Alto 1050]
param([string]$Modelo, [string]$Actual, [int]$Ancho = 1400, [int]$Alto = 1050)
$G = Join-Path $PSScriptRoot 'gui.ps1'
function Esperar($t, $seg = 30) {
  for ($i = 0; $i -lt $seg * 2; $i++) { $l = & $G list $t; if ($l -and "$l" -notmatch 'sin ventana') { return $true }; Start-Sleep -Milliseconds 500 }
  "no aparece: $t"; exit 1
}
$escapada = ($Modelo -replace '([+^%~(){}\[\]])', '{$1}')
if ($Actual.StartsWith('#')) { & $G keys $Actual '^o' | Out-Null } else { & $G pkeys $Actual '^o' | Out-Null }
for ($i = 0; $i -lt 40; $i++) {
  $l = @(& $G list)
  $pregunta = $l | Where-Object { $_ -match "'NetLogo'$" } | Select-Object -First 1
  if ($pregunta) {                     # «¿Guardar los cambios?»: Discard (el modelo abierto es de la biblioteca o de prueba)
    $h = ($pregunta -split '\s+')[0]; & $G keys "#$h" '{TAB}' | Out-Null; & $G keys "#$h" ' ' | Out-Null; Start-Sleep 2
  }
  if ("$l" -match "'Open'") { break }
  Start-Sleep -Milliseconds 500
}
Esperar 'Open' | Out-Null; Start-Sleep 1
& $G keys 'Open' ('{END}+{HOME}{DEL}' + $escapada) | Out-Null
& $G keys 'Open' '{ENTER}' | Out-Null
$nombre = [IO.Path]::GetFileNameWithoutExtension($Modelo)
Start-Sleep 2
for ($i = 0; $i -lt 60; $i++) {
  $l = & $G list
  if ("$l" -match [regex]::Escape("'$nombre - NetLogo")) { break }
  Start-Sleep -Milliseconds 500
}
Start-Sleep 2
# la ventana principal es la mayor de las que llevan el nombre del modelo
& $G list "$nombre - NetLogo"
