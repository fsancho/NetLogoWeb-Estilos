# Escribe una orden en el Centro de Comandos de NetLogo (escapando lo que SendKeys trata como especial) y la ejecuta.
#   orden.ps1 <ventana (#handle o título)> <orden> [-SinIntro]
param([string]$Ventana, [string]$Orden, [switch]$SinIntro)
$G = Join-Path $PSScriptRoot 'gui.ps1'
$esc = ($Orden -replace '([+^%~(){}\[\]])', '{$1}')
& $G keys $Ventana '^+c' | Out-Null
$fin = if ($SinIntro) { '' } else { '{ENTER}' }
& $G keys $Ventana ('{END}+{HOME}{DEL}' + $esc + $fin)
