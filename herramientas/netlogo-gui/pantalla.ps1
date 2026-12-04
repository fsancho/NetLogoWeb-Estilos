# Captura la pantalla entera (pixels físicos) en un PNG; con -Mitad, reducida a la mitad.
#   pantalla.ps1 <fichero.png> [-Mitad] [-Zona x,y,w,h]
param([string]$Salida, [switch]$Mitad, [int[]]$Zona)
Add-Type -AssemblyName System.Drawing
Add-Type 'using System.Runtime.InteropServices; public class DpiP { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); }'
[void][DpiP]::SetProcessDPIAware()
if ($Zona) { $x, $y, $w, $h = $Zona } else { $x = 0; $y = 0; $w = 2560; $h = 1440 }
$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($x, $y, 0, 0, (New-Object System.Drawing.Size $w, $h)); $g.Dispose()
if ($Mitad) { $red = New-Object System.Drawing.Bitmap $bmp, ([int]($w / 2)), ([int]($h / 2)); $bmp.Dispose(); $bmp = $red }
$bmp.Save($Salida, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
"pantalla: $Salida"
