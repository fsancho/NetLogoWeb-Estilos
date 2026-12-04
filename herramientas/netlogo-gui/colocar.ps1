# Coloca la ventana MAYOR (o la de handle dado con #número) de NetLogo cuyo título contiene el texto dado (sin SetProcessDPIAware: con DPI por monitor).
#   colocar.ps1 <título> x y w h
param([string]$Titulo, [int]$X, [int]$Y, [int]$W, [int]$H)
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text; using System.Collections.Generic;
public class Col {
  [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l);
  public struct RECT { public int Left, Top, Right, Bottom; }
  public static string Hacer(string t, uint[] pids, int x, int y, int w, int hh) {
    SetThreadDpiAwarenessContext((IntPtr)(-4));
    IntPtr mejor = IntPtr.Zero; long area = -1;
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (!IsWindowVisible(h) || Array.IndexOf(pids, p) < 0) return true;
      var s = new StringBuilder(512); GetWindowText(h, s, 512);
      if (!s.ToString().Contains(t)) return true;
      RECT r; GetWindowRect(h, out r); long a = (long)(r.Right - r.Left) * (r.Bottom - r.Top);
      if (a > area) { area = a; mejor = h; }
      return true; }, IntPtr.Zero);
    if (t.StartsWith("#")) mejor = (IntPtr)long.Parse(t.Substring(1));
    if (mejor == IntPtr.Zero) return "sin ventana";
    if (IsZoomed(mejor)) { ShowWindow(mejor, 9); System.Threading.Thread.Sleep(400); }
    SetWindowPos(mejor, IntPtr.Zero, x, y, w, hh, 0x0014); System.Threading.Thread.Sleep(400);
    RECT q; GetWindowRect(mejor, out q);
    return String.Format("colocada: ({0},{1}) {2}x{3}", q.Left, q.Top, q.Right - q.Left, q.Bottom - q.Top);
  }
}
"@
$pids = [uint32[]]@(Get-Process | Where-Object { $_.ProcessName -match 'NetLogo|java' } | ForEach-Object { [uint32]$_.Id })
[Col]::Hacer($Titulo, $pids, $X, $Y, $W, $H)
