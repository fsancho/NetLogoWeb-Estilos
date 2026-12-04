// Lo que CSS no alcanza en la gráfica: el TIPO de serie (área bajo la línea), la animación y el
// cuadro al pasar el ratón. Se aplica a las gráficas que ya existen y a las que NetLogo Web cree
// después.
(function () {
  if (!window.Highcharts) { return; }
  var opciones = {
    chart: { animation: false, style: { fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' } },
    plotOptions: { series: { animation: false, marker: { enabled: false } },
                   area: { fillOpacity: 0.18, lineWidth: 2.5 } },
    tooltip: { backgroundColor: '#fbf8f1', borderColor: '#b9c4d2', shadow: false,
               headerFormat: '', pointFormat: 't = {point.x}: <b>{point.y}</b>' },
    exporting: { enabled: false }
  };
  function arreglar(grafica) {
    if (!grafica || grafica.__estilo) { return; }
    grafica.__estilo = true;
    grafica.update(opciones, false);
    grafica.series.forEach(function (s) { if (s.type === 'line') { s.update({ type: 'area' }, false); } });
    grafica.redraw(false);
  }
  Highcharts.charts.forEach(arreglar);
  Highcharts.addEvent(Highcharts.Chart, 'load', function () { arreglar(this); });
  // una serie nueva (un lápiz que aparece después) también
  Highcharts.addEvent(Highcharts.Series, 'afterInit', function () {
    var s = this;
    if (s.type === 'line' && s.chart.__estilo) { setTimeout(function () { s.update({ type: 'area' }); }); }
  });
})();
