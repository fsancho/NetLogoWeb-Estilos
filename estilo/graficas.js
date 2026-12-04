// Lo que CSS no alcanza en la gráfica: el TIPO de serie (área bajo la línea), la animación y el
// cuadro al pasar el ratón. Se aplica a las gráficas que ya existen y a las que NetLogo Web cree
// después.
// Un tema puede cambiarlo ANTES de este script con window.ESTILO_GRAFICAS = { area: false,
// opciones: {…opciones de Highcharts, que se mezclan con las de aquí…} } (p. ej. tema-pro.js).
(function () {
  if (!window.Highcharts) { return; }
  var tema = window.ESTILO_GRAFICAS || {};
  var AREA = tema.area !== false;     // las líneas, como áreas (lo del códice)
  var opciones = Highcharts.merge({
    chart: { animation: false, style: { fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' } },
    plotOptions: { series: { animation: false, marker: { enabled: false } },
                   area: { fillOpacity: 0.18, lineWidth: 2.5 } },
    tooltip: { backgroundColor: '#fbf8f1', borderColor: '#b9c4d2', shadow: false,
               headerFormat: '', pointFormat: 't = {point.x}: <b>{point.y}</b>' },
    exporting: { enabled: false }
  }, tema.opciones || {});
  // Los lápices con la paleta del mundo (window.PALETA_MUNDO, de mundo.js; sin ella, como siempre).
  // NetLogo Web da a Highcharts el color como 'rgb(r, g, b)', a veces algo distinto del color base
  // (un lápiz guardado como ARGB): se cambia por el de la paleta si está cerca de un color base.
  // El negro y el blanco no: en la gráfica el fondo sigue siendo claro, no se invierte como el mundo.
  var CERCA = 12, bases = null;
  function colorPaleta(c) {
    var P = window.PALETA_MUNDO, m = typeof c === 'string' && c.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!P || !m || !window.tortoise_require) { return c; }
    if (!bases) {
      var modelo = tortoise_require('engine/core/colormodel');
      bases = Object.keys(P).filter(function (k) { return +k !== 0 && +k !== 9.9; })
        .map(function (k) { return { rgb: modelo.colorToRGB(+k), nuevo: P[k] }; });
    }
    for (var i = 0; i < bases.length; i++) {
      var b = bases[i].rgb, d = Math.abs(b[0] - m[1]) + Math.abs(b[1] - m[2]) + Math.abs(b[2] - m[3]);
      if (d <= CERCA) { return 'rgb(' + bases[i].nuevo.join(', ') + ')'; }
    }
    return c;
  }
  // el color que dio NetLogo se guarda en colorNetLogo, para poder cambiar de paleta después
  function conColor(opc) {
    if (!opc || typeof opc !== 'object' || !opc.color) { return opc; }
    return Object.assign({}, opc, { color: colorPaleta(opc.color), colorNetLogo: opc.color });
  }
  // lápices nuevos (addSeries) y cambios de color (set-plot-pen-color → series.update)
  var añadir = Highcharts.Chart.prototype.addSeries;
  Highcharts.Chart.prototype.addSeries = function (opc) {
    var args = Array.prototype.slice.call(arguments); args[0] = conColor(opc);
    return añadir.apply(this, args);
  };
  var actualizar = Highcharts.Series.prototype.update;
  Highcharts.Series.prototype.update = function (opc) {
    var args = Array.prototype.slice.call(arguments); args[0] = conColor(opc);
    return actualizar.apply(this, args);
  };

  function arreglar(grafica) {
    if (!grafica || grafica.__estilo) { return; }
    grafica.__estilo = true;
    grafica.update(opciones, false);
    grafica.series.forEach(function (s) {
      if (AREA && s.type === 'line') { s.update({ type: 'area' }, false); }
      if (!s.userOptions.colorNetLogo) { s.update({ color: s.color }, false); }   // pasa por conColor
    });
    grafica.redraw(false);
  }
  Highcharts.charts.forEach(arreglar);
  // con otra paleta (estiloMundo.paleta, de mundo.js): los lápices, otra vez desde su color de NetLogo
  window.estiloGraficas = {
    // líneas (false) o áreas bajo la línea (true), en las gráficas que ya hay y en las que vengan
    area: function (si) {
      if (AREA === !!si) { return; }
      AREA = !!si;
      Highcharts.charts.forEach(function (g) {
        if (!g) { return; }
        g.series.forEach(function (s) {
          if (AREA && s.type === 'line') { s.update({ type: 'area' }, false); }
          else if (!AREA && s.type === 'area') { s.update({ type: 'line' }, false); }
        });
        g.redraw(false);
      });
      if (window.nlwGraficas) { nlwGraficas.aplicar(); }   // las que tienen opciones propias (graficas-mas.js)
    },
    esArea: function () { return AREA; },
    recolorear: function () {
      bases = null;
      Highcharts.charts.forEach(function (g) {
        if (!g) { return; }
        g.series.forEach(function (s) {
          var o = s.userOptions.colorNetLogo;
          if (o) { actualizar.call(s, { color: colorPaleta(o) }, false); }
        });
        g.redraw(false);
      });
    }
  };
  Highcharts.addEvent(Highcharts.Chart, 'load', function () { arreglar(this); });
  // una serie nueva (un lápiz que aparece después) también
  Highcharts.addEvent(Highcharts.Series, 'afterInit', function () {
    var s = this;
    if (AREA && s.type === 'line' && s.chart.__estilo) { setTimeout(function () { s.update({ type: 'area' }); }); }
  });
})();
