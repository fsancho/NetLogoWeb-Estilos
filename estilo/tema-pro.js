// Tema «profesional»: la paleta del mundo y las opciones de la gráfica. Va ANTES de graficas.js y
// mundo.js (que lo leen) y junto a pro.css:
//   --css estilo/pro.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/mundo.js
// El mundo, como un visor oscuro (el negro de NetLogo es el fondo pizarra) con colores actuales; los
// matices de cada color se funden hacia ese fondo (más oscuros) o hacia el blanco (más claros).
window.PALETA_MUNDO = {
  0:   [17, 24, 39],     // black     → fondo del visor (pizarra)
  5:   [100, 116, 139],  // gray
  9.9: [226, 232, 240],  // white     → casi blanco, sin deslumbrar
  15:  [239, 68, 68],    // red
  25:  [249, 115, 22],   // orange
  35:  [161, 110, 62],   // brown
  45:  [234, 179, 8],    // yellow
  55:  [34, 160, 90],    // green
  65:  [132, 204, 22],   // lime
  75:  [20, 184, 166],   // turquoise
  85:  [6, 182, 212],    // cyan
  95:  [14, 165, 233],   // sky
  105: [59, 130, 246],   // blue
  115: [139, 92, 246],   // violet
  125: [217, 70, 239],   // magenta
  135: [236, 72, 153]    // pink
};

window.ESTILO_GRAFICAS = {
  area: false,           // líneas finas: con varios lápices, las áreas se tapan
  opciones: {
    chart: { style: { fontFamily: '"Segoe UI", Inter, system-ui, -apple-system, sans-serif' },
             spacing: [12, 12, 10, 8] },
    title: { align: 'left', x: 4 },
    plotOptions: { series: { lineWidth: 2, states: { hover: { lineWidthPlus: 0 } } } },
    legend: { align: 'left', itemDistance: 14, symbolWidth: 14, symbolHeight: 3, symbolRadius: 2, squareSymbol: false },
    xAxis: { tickLength: 0 },
    tooltip: { backgroundColor: '#111827', borderColor: '#111827', borderRadius: 6, shadow: false,
               style: { color: '#f9fafb', fontSize: '11px' },
               shared: true, headerFormat: '<span style="opacity:.7">t = {point.x}</span><br>',
               pointFormat: '<span style="color:{series.color}">●</span> {series.name}: <b>{point.y:.2f}</b><br>' }
  }
};
