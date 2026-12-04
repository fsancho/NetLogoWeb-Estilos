# Maneja ventanas (de NetLogo) para hacer capturas. Coordenadas en pixels físicos, relativas a la esquina de la ventana.
#   gui.ps1 list [filtro]                       ventanas visibles con título (handle, posición, tamaño, título)
#   gui.ps1 shot  <título> <fichero.png>        captura la ventana (PrintWindow)
#   gui.ps1 screen <título> <fichero.png> [x y w h]  captura de pantalla de la zona de la ventana (incluye menús emergentes)
#   gui.ps1 click <título> x y [right|double]   pulsa en (x, y) de la ventana (la pone delante)
#   gui.ps1 drag  <título> x1 y1 x2 y2          arrastra con el botón izquierdo
#   gui.ps1 keys  <título> <teclas SendKeys>    pone delante la ventana y envía las teclas
#   gui.ps1 front <título>                      pone delante la ventana
#   gui.ps1 move  <título> x y w h              mueve y redimensiona la ventana
#   gui.ps1 close <título>                      cierra la ventana (WM_CLOSE)
param([string]$Orden, [string]$Titulo = "", [string[]]$Resto)
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text; using System.Collections.Generic;
public class Gui {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int hh, bool r);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l);
  public struct RECT { public int Left, Top, Right, Bottom; }
  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT { public int dx, dy; public uint data, flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Sequential)] public struct INPUT { public uint type; public MOUSEINPUT mi; }
  [DllImport("user32.dll", SetLastError = true)] public static extern uint SendInput(uint n, INPUT[] i, int size);
  public static uint Raton(uint flags) {
    var i = new INPUT[1]; i[0].type = 0; i[0].mi.flags = flags;
    return SendInput(1, i, Marshal.SizeOf(typeof(INPUT))); }
  public static uint Robot(int x, int y, uint abajo, uint arriba) {
    var i = new INPUT[3]; int dx = (int)((x * 65535.0) / 2559), dy = (int)((y * 65535.0) / 1439);
    for (int k = 0; k < 3; k++) { i[k].type = 0; i[k].mi.dx = dx; i[k].mi.dy = dy; }
    i[0].mi.flags = 0x8001; i[1].mi.flags = 0x8000 | abajo; i[2].mi.flags = 0x8000 | arriba;
    return SendInput(3, i, Marshal.SizeOf(typeof(INPUT))); }
  public static uint Mover(int x, int y, int ancho, int alto) {
    var i = new INPUT[1]; i[0].type = 0; i[0].mi.flags = 0x8001;
    i[0].mi.dx = (int)((x * 65535.0) / (ancho - 1)); i[0].mi.dy = (int)((y * 65535.0) / (alto - 1));
    return SendInput(1, i, Marshal.SizeOf(typeof(INPUT))); }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool f);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
  public static bool Traer(IntPtr h) {
    IntPtr fg = GetForegroundWindow(); uint p;
    uint hilo = GetWindowThreadProcessId(fg, out p), mio = GetCurrentThreadId();
    AttachThreadInput(mio, hilo, true);
    BringWindowToTop(h); SetForegroundWindow(h);
    AttachThreadInput(mio, hilo, false);
    return GetForegroundWindow() == h; }
  [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f);
  public static void Colocar(IntPtr h, int x, int y, int w, int hh) {
    SetThreadDpiAwarenessContext((IntPtr)(-4)); ShowWindow(h, 9); System.Threading.Thread.Sleep(300);
    SetWindowPos(h, IntPtr.Zero, x, y, w, hh, 0x0014); }
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool ScreenToClient(IntPtr h, ref POINT p);
  public struct POINT { public int X, Y; }
  public static void Mensaje(IntPtr h, int x, int y, uint abajo, uint arriba, int boton) {
    var p = new POINT(); p.X = x; p.Y = y; ScreenToClient(h, ref p);
    var l = (IntPtr)((p.Y << 16) | (p.X & 0xFFFF));
    PostMessage(h, 0x0200, IntPtr.Zero, l); System.Threading.Thread.Sleep(60);
    PostMessage(h, abajo, (IntPtr)boton, l); System.Threading.Thread.Sleep(80);
    PostMessage(h, arriba, IntPtr.Zero, l); }
  public static List<IntPtr> Visibles() {
    var l = new List<IntPtr>();
    EnumWindows((h, x) => { if (IsWindowVisible(h) && Texto(h) != "") l.Add(h); return true; }, IntPtr.Zero);
    return l; }
  public static string Texto(IntPtr h) { var s = new StringBuilder(512); GetWindowText(h, s, 512); return s.ToString(); }
  public static uint Proceso(IntPtr h) { uint p; GetWindowThreadProcessId(h, out p); return p; }
}
"@
[void][Gui]::SetProcessDPIAware()
function Rect($h) { $r = New-Object Gui+RECT; [void][Gui]::GetWindowRect($h, [ref]$r); $r }
function Ventana($t) {
  if ($t.StartsWith('#')) { return [IntPtr][long]$t.Substring(1) }
  # la primera (en orden Z, la de más arriba) cuyo título contiene $t, entre las de procesos NetLogo
  $nl = @(Get-Process | Where-Object { $_.ProcessName -match 'NetLogo|java' } | ForEach-Object { [uint32]$_.Id })
  $v = [Gui]::Visibles() | Where-Object { $nl -contains [Gui]::Proceso($_) -and ([Gui]::Texto($_)) -like "*$t*" } | Select-Object -First 1
  if (-not $v) { Write-Output "sin ventana: $t"; exit 1 }
  $v
}
function Mayor($t) {
  $nl = @(Get-Process | Where-Object { $_.ProcessName -match 'NetLogo|java' } | ForEach-Object { [uint32]$_.Id })
  $v = [Gui]::Visibles() | Where-Object { $nl -contains [Gui]::Proceso($_) -and ([Gui]::Texto($_)) -like "*$t*" } |
       Sort-Object { $r = Rect $_; - (($r.Right - $r.Left) * ($r.Bottom - $r.Top)) } | Select-Object -First 1
  if (-not $v) { Write-Output "sin ventana: $t"; exit 1 }
  $v
}
function Delante($h) {
  if ([Gui]::GetForegroundWindow() -eq $h) { return }
  for ($k = 0; $k -lt 4; $k++) {
    if ([Gui]::Traer($h)) { Start-Sleep -Milliseconds 300; return }
    Start-Sleep -Milliseconds 300
  }
  Write-Output "NO SE PUDO PONER DELANTE: no se envía nada"; exit 2
}
function Pulsar($x, $y, $tipo) {
  [void][Gui]::SetThreadDpiAwarenessContext([IntPtr](-4))
  [void][Gui]::SetCursorPos($x - 3, $y - 3); Start-Sleep -Milliseconds 60
  [void][Gui]::Mover($x, $y, 2560, 1440); Start-Sleep -Milliseconds 120
  if ($tipo -eq 'right') { [Gui]::Raton(0x08); Start-Sleep -Milliseconds 80; [Gui]::Raton(0x10) }
  else {
    $a = [Gui]::Raton(0x02); Start-Sleep -Milliseconds 80; $b = [Gui]::Raton(0x04); if ($a -ne 1) { "SendInput falló: $a" }
    if ($tipo -eq 'double') { Start-Sleep -Milliseconds 80; [Gui]::Raton(0x02); [Gui]::Raton(0x04) }
  }
  Start-Sleep -Milliseconds 400
}
switch ($Orden) {
  'list' {
    $nl = @(Get-Process | Where-Object { $_.ProcessName -match 'NetLogo|java' } | ForEach-Object { [uint32]$_.Id })
    foreach ($h in [Gui]::Visibles()) {
      if (-not ($nl -contains [Gui]::Proceso($h))) { continue }
      $t = [Gui]::Texto($h); if ($Titulo -and $t -notlike "*$Titulo*") { continue }
      $r = Rect $h; "{0}  ({1},{2}) {3}x{4}  '{5}'" -f $h, $r.Left, $r.Top, ($r.Right - $r.Left), ($r.Bottom - $r.Top), $t
    }
  }
  'shot' {
    $h = Ventana $Titulo; $r = Rect $h; $w = $r.Right - $r.Left; $hh = $r.Bottom - $r.Top
    $bmp = New-Object System.Drawing.Bitmap $w, $hh; $g = [System.Drawing.Graphics]::FromImage($bmp); $dc = $g.GetHdc()
    [void][Gui]::PrintWindow($h, $dc, 2); $g.ReleaseHdc($dc); $g.Dispose()
    $bmp.Save($Resto[0], [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose(); "captura: $w x $hh"
  }
  'screen' {
    $h = Ventana $Titulo; $r = Rect $h
    if ($Resto.Count -ge 5) { $x = $r.Left + [int]$Resto[1]; $y = $r.Top + [int]$Resto[2]; $w = [int]$Resto[3]; $hh = [int]$Resto[4] }
    else { $x = $r.Left; $y = $r.Top; $w = $r.Right - $r.Left; $hh = $r.Bottom - $r.Top }
    $bmp = New-Object System.Drawing.Bitmap $w, $hh; $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.CopyFromScreen($x, $y, 0, 0, (New-Object System.Drawing.Size $w, $hh)); $g.Dispose()
    $bmp.Save($Resto[0], [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose(); "pantalla: $w x $hh"
  }
  'pclick' {
    $h = Ventana $Titulo; $r = Rect $h; $x = $r.Left + [int]$Resto[0]; $y = $r.Top + [int]$Resto[1]
    if ($Resto[2] -eq 'right') { [Gui]::Mensaje($h, $x, $y, 0x0204, 0x0205, 2) } else { [Gui]::Mensaje($h, $x, $y, 0x0201, 0x0202, 1) }
    Start-Sleep -Milliseconds 400; "mensaje"
  }
  'rclick' { $h = Ventana $Titulo; Delante $h; $r = Rect $h; $x = $r.Left + [int]$Resto[0]; $y = $r.Top + [int]$Resto[1]
    if ($Resto[2] -eq 'right') { $n = [Gui]::Robot($x, $y, 8, 16) } else { $n = [Gui]::Robot($x, $y, 2, 4) }; Start-Sleep -Milliseconds 400; "robot $n" }
  'sclick' { $h = Ventana $Titulo; $r = Rect $h; Pulsar ($r.Left + [int]$Resto[0]) ($r.Top + [int]$Resto[1]) $Resto[2]; "pulsado sin Alt" }
  'click' { $h = Ventana $Titulo; Delante $h; $r = Rect $h; Pulsar ($r.Left + [int]$Resto[0]) ($r.Top + [int]$Resto[1]) $Resto[2]; "pulsado" }
  'drag' {
    $h = Ventana $Titulo; Delante $h; $r = Rect $h
    [void][Gui]::SetCursorPos($r.Left + [int]$Resto[0], $r.Top + [int]$Resto[1]); Start-Sleep -Milliseconds 150
    [Gui]::Raton(0x02); Start-Sleep -Milliseconds 150
    for ($k = 1; $k -le 10; $k++) {
      $x = $r.Left + [int]$Resto[0] + ([int]$Resto[2] - [int]$Resto[0]) * $k / 10; $y = $r.Top + [int]$Resto[1] + ([int]$Resto[3] - [int]$Resto[1]) * $k / 10
      [void][Gui]::SetCursorPos([int]$x, [int]$y); Start-Sleep -Milliseconds 40 }
    [Gui]::Raton(0x04); Start-Sleep -Milliseconds 300; "arrastrado"
  }
  'keys' { $h = Ventana $Titulo; Delante $h; [System.Windows.Forms.SendKeys]::SendWait($Resto[0]); Start-Sleep -Milliseconds 400; "teclas" }
  'front' { $h = Ventana $Titulo; Delante $h; "delante" }
  'principal' { $h = Mayor $Titulo; [Gui]::Colocar($h, [int]$Resto[0], [int]$Resto[1], [int]$Resto[2], [int]$Resto[3]); Delante $h; "principal movida y delante" }
  'pshot' {
    $h = Mayor $Titulo; $r = Rect $h; $w = $r.Right - $r.Left; $hh = $r.Bottom - $r.Top
    $bmp = New-Object System.Drawing.Bitmap $w, $hh; $g = [System.Drawing.Graphics]::FromImage($bmp); $dc = $g.GetHdc()
    [void][Gui]::PrintWindow($h, $dc, 2); $g.ReleaseHdc($dc); $g.Dispose()
    $bmp.Save($Resto[0], [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose(); "captura principal: $w x $hh"
  }
  'pkeys' { $h = Mayor $Titulo; Delante $h; [System.Windows.Forms.SendKeys]::SendWait($Resto[0]); Start-Sleep -Milliseconds 400; "teclas" }
  'move' { $h = Ventana $Titulo; [Gui]::Colocar($h, [int]$Resto[0], [int]$Resto[1], [int]$Resto[2], [int]$Resto[3]); "movida" }
  'close' { $h = Ventana $Titulo; [void][Gui]::SendMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero); "cerrada" }
  default { "orden desconocida: $Orden" }
}
