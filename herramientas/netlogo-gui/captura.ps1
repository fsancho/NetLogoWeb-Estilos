# Captura la ventana principal de un proceso (por su id o nombre) en un PNG, con PrintWindow (no hace falta que esté delante).
param([int]$ProcId, [string]$Salida, [string]$Titulo = "")
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text; using System.Collections.Generic;
public class Ventanas {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public static List<IntPtr> DeProceso(uint pid) {
    var l = new List<IntPtr>();
    EnumWindows((h, x) => { uint p; GetWindowThreadProcessId(h, out p); if (p == pid && IsWindowVisible(h)) l.Add(h); return true; }, IntPtr.Zero);
    return l; }
  public static string Texto(IntPtr h) { var s = new StringBuilder(512); GetWindowText(h, s, 512); return s.ToString(); }
}
"@
[void][Ventanas]::SetProcessDPIAware()
$vs = [Ventanas]::DeProceso([uint32]$ProcId)
foreach ($h in $vs) {
  $t = [Ventanas]::Texto($h)
  $r = New-Object Ventanas+RECT; [void][Ventanas]::GetWindowRect($h, [ref]$r)
  "{0} [{1}x{2}] '{3}'" -f $h, ($r.Right - $r.Left), ($r.Bottom - $r.Top), $t
}
$area = { param($x) $q = New-Object Ventanas+RECT; [void][Ventanas]::GetWindowRect($x, [ref]$q); ($q.Right - $q.Left) * ($q.Bottom - $q.Top) }
$h = $vs | Where-Object { ([Ventanas]::Texto($_)) -like "*$Titulo*" -and ([Ventanas]::Texto($_)) -ne "" } | Sort-Object { - (& $area $_) } | Select-Object -First 1
if (-not $h) { "sin ventana"; exit 1 }
$r = New-Object Ventanas+RECT; [void][Ventanas]::GetWindowRect($h, [ref]$r)
$w = $r.Right - $r.Left; $hh = $r.Bottom - $r.Top
$bmp = New-Object System.Drawing.Bitmap $w, $hh
$g = [System.Drawing.Graphics]::FromImage($bmp); $dc = $g.GetHdc()
[void][Ventanas]::PrintWindow($h, $dc, 2)
$g.ReleaseHdc($dc); $g.Dispose()
$bmp.Save($Salida, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
"guardada: $Salida ($w x $hh)"
