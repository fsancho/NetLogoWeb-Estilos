// GRÁFICAS ENRIQUECIDAS, cada una con sus opciones. Van en los ajustes del control (editor.js: cfg.controles[clave].graf),
// así que viajan en la nota @interfaz del .nlogox y nuevos.js las renombra con el control. Va detrás de graficas.js.
//
// Todo sobre el Highcharts 10 que ya trae NetLogo Web: se escucha lo que le manda (addPoint, setData, setExtremes de
// los ejes, redraw) y se añade lo de encima. NO se añaden series: NetLogo Web busca la de cada lápiz por su POSICIÓN en
// chart.series (_penNameToSeriesNum), así que la media móvil, la banda y el último valor se dibujan con el renderer,
// en una capa propia (g.nlw-capa) que se rehace en cada 'render'.
//
// Opciones (g): tipo (linea | area | apilada | apilada100 | columnas; sin él, como la página), cruz (etiqueta compartida
// y línea vertical), ultimo (el último valor de cada lápiz), media (N: media móvil de los últimos N puntos), banda
// (mínimo y máximo de los últimos N), ventana (N: solo las últimas N unidades de x), log (escala logarítmica en y),
// zoom (x | no; sin él, el de NetLogo Web: xy), histo (las barras cambian animadas: histograma en vivo), descargas
// (botones PNG y CSV sobre la gráfica, fuera del modo edición), acum (la suma acumulada de cada lápiz, con su escala a
// la derecha: un segundo eje, que no cambia la posición de las series), dif (lo que cambia cada lápiz de un punto al
// siguiente, en punteada, también con su eje a la derecha y el 0 marcado; difMedia: N, suavizadas con la media de las
// últimas N) y notas ([{x, t}]: anotaciones, una línea vertical
// con su texto en un tick). Tipos: además de líneas, áreas, apiladas y columnas, filas (columnas en horizontal: la
// gráfica girada) y VISTAS de resumen (tarta, burbujas, indicador, radar, cajas), que van en una gráfica propia encima
// (ver «Vistas»). Anotaciones desde el MODELO: un lápiz cuyo nombre empieza por @ (create-temporary-plot-pen
// "@sequía" y plotxy ticks 0): cada punto suyo es una anotación con el nombre y el color del lápiz, que no se dibuja.
// bandaN: los puntos de la banda. De las vistas: burbN (puntos), ejeX, ejeY, tam (nombres de lápiz; tam '-': todas
// iguales), etiquetas (valor | ambos | no), hueco (lleno), indMin, indMax (cualquier número), radarMedia y cajaAhora (no), bigotes (ric).
(function () {
  if (!window.Highcharts) { return; }
  var H = Highcharts;
  var nativo = {
    addPoint: H.Series.prototype.addPoint, setData: H.Series.prototype.setData,
    update: H.Series.prototype.update,      // el de graficas.js (colores de la paleta), que llama al de Highcharts
    redraw: H.Chart.prototype.redraw, setExtremes: H.Axis.prototype.setExtremes
  };
  var propio = false;     // las llamadas de este script no pasan por los filtros
  // lo de cada serie, FUERA de ella: Series.update de Highcharts la destruye y la rehace (el mismo objeto), y destroy()
  // borra todas sus propiedades propias. NetLogo Web cambia el modo del lápiz en cada histograma.
  var estado = new WeakMap();
  var ejes = new WeakMap();   // lo mismo con los ejes (Axis.update también los destruye): {ext, ventana}
  function eje(a) { var e = ejes.get(a); if (!e) { e = { ext: null, ventana: null }; ejes.set(a, e); } return e; }
  function est(s) { var e = estado.get(s); if (!e) { e = { modo: null, buf: null }; estado.set(s, e); } return e; }
  var NUM = { media: 1, ventana: 1, difMedia: 1, bandaN: 1, burbN: 1 };     // números > 0 (0 o vacío: lo de siempre)
  var REAL = { indMin: 1, indMax: 1 };                                       // cualquier número (vacío: lo de siempre)
  var TXT = { ejeX: 1, ejeY: 1, tam: 1, etiquetas: 1, hueco: 1, radarMedia: 1, cajaAhora: 1, bigotes: 1 };   // texto ('': lo de siempre)
  function real(v) { return v === '' || v == null || !isFinite(+v) ? null : +v; }

  // --- La gráfica, su control y sus opciones ------------------------------------
  function widgetDe(c) {
    var el = c && c.renderTo && c.renderTo.closest && c.renderTo.closest('[id^="netlogo-plot-"]');
    if (!el || !window.session || !session.widgetController) { return null; }
    var id = +el.id.slice(13);
    return session.widgetController.widgets().find(function (w) { return w.id === id && w.type === 'plot'; }) || null;
  }
  // las de una gráfica: las de todas (estilo.grafs: van en los temas) y, encima, las suyas (su ajuste graf)
  function propias(w) {
    var E = window.nlwEditor;
    return (w && E && E.ajustes && E.ajustes(w).graf) || {};
  }
  function pagina() {
    var E = window.nlwEditor, g = E && E.estilo && E.estilo().grafs;
    return g && typeof g === 'object' ? g : {};
  }
  function opcionesDe(w) { return Object.assign({}, pagina(), propias(w)); }
  function graficaDe(w) {
    return H.charts.find(function (c) { var x = c && !esVista(c) && widgetDe(c); return x === w; }) || null;
  }
  function esArea() { return !!(window.estiloGraficas && estiloGraficas.esArea && estiloGraficas.esArea()); }
  // el modo del lápiz en NetLogo (lo dice seriesTypeOptions: column = barras; scatter con marcador = puntos)
  function esNota(s) { return /^@/.test(String(s.name || (s.options && s.options.name) || '')); }
  function modoDe(s) {
    if (esNota(s)) { return 'nota'; }
    var e = estado.get(s);
    if (e && e.modo) { return e.modo; }
    var o = s.options || {};
    return s.type === 'column' ? 'barra' : (o.marker && o.marker.enabled) ? 'punto' : 'linea';
  }
  var TIPOS = { linea: 'line', area: 'area', apilada: 'area', apilada100: 'area', columnas: 'column', filas: 'bar' };
  // opciones de una serie según las de su gráfica
  function opcSerie(c, s) {
    var g = c.nlwG, m = modoDe(s);
    if (m === 'nota') {   // un lápiz @: ni se dibuja ni sale en la leyenda (sus puntos son anotaciones)
      return { type: 'scatter', lineWidth: 0, marker: { enabled: false }, showInLegend: false, enableMouseTracking: false,
               stacking: null, states: { hover: { enabled: false }, inactive: { opacity: 1 } } };
    }
    if (m === 'barra') {
      var tb = g && g.tipo === 'filas' ? 'bar' : 'column';   // filas: también los histogramas, en horizontal
      return g && g.histo ? { type: tb, borderRadius: 3, borderWidth: 0, pointPadding: 0.04, groupPadding: 0 }
                          : { type: tb, borderRadius: 0, borderWidth: 1, pointPadding: 0.1, groupPadding: 0.2 };
    }
    if (m !== 'linea') { return {}; }
    if (!g) { return esArea() ? { type: 'area', stacking: null } : { type: 'scatter', lineWidth: 2, stacking: null }; }
    var t = TIPOS[g.tipo] ? g.tipo : (esArea() ? 'area' : 'linea'), fo = ((c.options.plotOptions || {}).area || {}).fillOpacity;
    return { type: TIPOS[t], lineWidth: 2, stacking: t === 'apilada' ? 'normal' : t === 'apilada100' ? 'percent' : null,
             fillOpacity: apilada(g) ? 0.5 : (fo != null ? fo : 0.18),     // apiladas: con más cuerpo, que se lean las franjas
             pointPadding: TIPOS[t] === 'column' || TIPOS[t] === 'bar' ? 0.08 : undefined,
             groupPadding: TIPOS[t] === 'column' || TIPOS[t] === 'bar' ? 0.06 : undefined };
  }
  function apilada(g) { return g && (g.tipo === 'apilada' || g.tipo === 'apilada100'); }

  // --- Lo que manda NetLogo Web ---------------------------------------------------
  H.Series.prototype.update = function (opc) {
    var s = this, c = s.chart, args = Array.prototype.slice.call(arguments);
    if (esVista(c)) { return nativo.update.apply(this, args); }
    if (!propio && opc && opc.type) {
      if ('boostThreshold' in opc) {        // NetLogo Web: el modo del lápiz (alta del lápiz o set-plot-pen-mode)
        est(s).modo = opc.type === 'column' ? 'barra' : (opc.marker && opc.marker.enabled) ? 'punto' : 'linea';
        if (c && (c.nlwG || modoDe(s) === 'nota')) { args[0] = Object.assign({}, opc, opcSerie(c, s)); }
      } else if (modoDe(s) === 'nota') {
        args[0] = Object.assign({}, opc, opcSerie(c, s));          // graficas.js no lo pasa a área
      } else if (modoDe(s) === 'barra' || modoDe(s) === 'punto') {
        args[0] = Object.assign({}, opc); delete args[0].type;     // graficas.js: barras y puntos no pasan a áreas
      } else if (c && c.nlwG) {
        args[0] = Object.assign({}, opc, opcSerie(c, s));          // graficas.js (líneas o áreas): manda la gráfica
      }
    }
    return nativo.update.apply(this, args);
  };
  // histograma en vivo: NetLogo Web vacía el lápiz (setData([])) y manda las barras una a una; aquí se guardan y, al
  // dibujar, se ponen de una vez sobre las de antes (setData con updatePoints): Highcharts las anima
  H.Series.prototype.setData = function (datos) {
    var c = this.chart;
    if (!propio && c && c.nlwG && c.nlwG.histo && modoDe(this) === 'barra' && Array.isArray(datos) && !datos.length) {
      est(this).buf = [];
      return;
    }
    if (!propio) { est(this).buf = null; }
    return nativo.setData.apply(this, arguments);
  };
  H.Series.prototype.addPoint = function (p) {
    var e = estado.get(this);
    if (e && e.buf) { e.buf.push(p); return; }
    return nativo.addPoint.apply(this, arguments);
  };
  H.Chart.prototype.redraw = function (anim) {
    var c = this, animar = false;
    if (c.nlwG && !propio) {
      propio = true;
      try {
        c.series.forEach(function (s) {
          var e = estado.get(s);
          if (!e || !e.buf) { return; }
          var b = e.buf; e.buf = null;
          nativo.setData.call(s, b, false, undefined, true);
          animar = true;
        });
        if (c.nlwG.ventana > 0 && !c.resetZoomButton) { ponerLimites(c); }
        if (c.nlwG.acum || c.nlwG.dif) { ponerDerivadas(c); }
      } finally { propio = false; }
    }
    return nativo.redraw.call(c, animar && anim === undefined ? { duration: 280 } : anim);
  };
  // el rango que pide NetLogo Web (set-plot-x-range, autoplot) se guarda; lo que se ve lo decide limites(). Con zoom,
  // no se toca (antes, cada cambio de rango de NetLogo lo deshacía). El zoom de Highcharts llega con 5 argumentos.
  H.Axis.prototype.setExtremes = function (min, max, redibujar, anim, e) {
    if (propio || arguments.length > 3 || esVista(this.chart)) { return nativo.setExtremes.apply(this, arguments); }
    eje(this).ext = [min, max];
    var c = this.chart;
    if (c.resetZoomButton) { return; }
    var l = limites(this);
    return nativo.setExtremes.call(this, l[0], l[1], redibujar, anim, e);
  };
  // al quitar el zoom, otra vez el rango de NetLogo (Highcharts dejaría el automático)
  H.addEvent(H.Chart, 'selection', function (e) {
    var c = this;
    if (e.resetSelection) { setTimeout(function () { ponerLimites(c); c.redraw(); barra(c); }); }
    else { setTimeout(function () { barra(c); }); }
  });

  // --- Ejes ------------------------------------------------------------------------
  function ultimaX(c) {
    var u = null;
    c.series.forEach(function (s) {
      if (modoDe(s) === 'nota') { return; }
      var x = s.xData && s.xData.length ? s.xData[s.xData.length - 1] : null;
      if (x != null && (u == null || x > u)) { u = x; }
    });
    return u;
  }
  // y de lo que se ve en la ventana [x0, x1]
  function rangoY(c, x0, x1) {
    var lo = Infinity, hi = -Infinity;
    c.series.forEach(function (s) {
      if (!s.visible || !s.xData || modoDe(s) === 'nota') { return; }
      for (var i = 0; i < s.xData.length; i++) {
        var x = s.xData[i], y = s.yData[i];
        if (x >= x0 && x <= x1 && typeof y === 'number') { if (y < lo) { lo = y; } if (y > hi) { hi = y; } }
      }
    });
    if (lo === Infinity) { return null; }
    var m = (hi - lo) * 0.06 || Math.abs(hi) * 0.1 || 1;
    return [lo >= 0 && lo - m < 0 ? 0 : lo - m, hi + m];
  }
  function limites(a) {
    var c = a.chart, g = c.nlwG || {}, ext = eje(a).ext || [a.userMin, a.userMax];
    if (a.isXAxis) {
      if (g.ventana > 0) {
        var u = ultimaX(c);
        if (u != null) { var hi = Math.max(u, (ext[0] || 0) + g.ventana); return [hi - g.ventana, hi]; }
      }
      return ext;
    }
    if (g.log || apilada(g)) { return [null, null]; }
    if (g.ventana > 0) {
      var v = c.xAxis[0] && eje(c.xAxis[0]).ventana, r = v && rangoY(c, v[0], v[1]);
      return r || ext;
    }
    return ext;
  }
  function ponerLimites(c) {
    var x = c.xAxis[0], y = c.yAxis[0];
    if (!x || !y) { return; }
    propio = true;
    try {
      var lx = limites(x);
      eje(x).ventana = c.nlwG && c.nlwG.ventana > 0 ? lx : null;
      nativo.setExtremes.call(x, lx[0], lx[1], false);
      var ly = limites(y);
      nativo.setExtremes.call(y, ly[0], ly[1], false);
    } finally { propio = false; }
  }

  // --- Series derivadas: la acumulada (la suma de cada lápiz) y la de diferencias (lo que cambia de un punto al
  // siguiente). Cada una con su escala en un eje propio a la derecha; se dibujan en la capa, no son series.
  var DERIVADAS = {
    acum: { eje: 'nlw-acum', titulo: 'acumulado', trazo: 'LongDash', desde0: true },
    dif: { eje: 'nlw-dif', titulo: 'diferencia', trazo: 'Dot', desde0: false }
  };
  function derivada(c, k) {
    return c.series.filter(function (s) { return s.visible && modoDe(s) === 'linea' && s.xData && s.xData.length; }).map(function (s) {
      var ys = [], t = 0, ant = null, N = k === 'dif' && c.nlwG && c.nlwG.difMedia > 1 ? c.nlwG.difMedia : 1, cola = [], suma = 0;
      for (var i = 0; i < s.yData.length; i++) {
        var y = s.yData[i];
        if (k === 'acum') { if (typeof y === 'number') { t += y; } ys.push(t); continue; }
        var d = typeof y === 'number' && ant != null ? y - ant : null;
        if (typeof y === 'number') { ant = y; }
        if (d == null || N === 1) { ys.push(d); continue; }
        cola.push(d); suma += d;                  // suavizadas: la media de las últimas N diferencias
        if (cola.length > N) { suma -= cola.shift(); }
        ys.push(suma / cola.length);
      }
      return { s: s, xs: s.xData, ys: ys };
    });
  }
  // el rango del eje: lo que se ve (con ventana, solo la ventana); la acumulada desde 0 si todo es positivo, las
  // diferencias siempre con el 0 dentro
  function ponerDerivadas(c) {
    Object.keys(DERIVADAS).forEach(function (k) {
      var a = c.nlwG && c.nlwG[k] && c.get && c.get(DERIVADAS[k].eje);
      if (!a) { return; }
      var v = c.xAxis[0] && eje(c.xAxis[0]).ventana, lo = Infinity, hi = -Infinity;
      derivada(c, k).forEach(function (d) {
        for (var i = 0; i < d.xs.length; i++) {
          if (d.ys[i] == null || (v && (d.xs[i] < v[0] || d.xs[i] > v[1]))) { continue; }
          if (d.ys[i] < lo) { lo = d.ys[i]; } if (d.ys[i] > hi) { hi = d.ys[i]; }
        }
      });
      if (lo === Infinity) { lo = 0; hi = 1; }
      if (lo > 0) { lo = 0; }
      if (k === 'dif' && hi < 0) { hi = 0; }
      if (hi <= lo) { hi = lo + 1; }
      var m = (hi - lo) * 0.05;
      var antes = propio; propio = true;
      try { nativo.setExtremes.call(a, k === 'dif' && lo < 0 ? lo - m : lo, hi + m, false); } finally { propio = antes; }
    });
  }
  function ejeDerivada(c, k, si) {
    var D = DERIVADAS[k], a = c.get(D.eje);
    if (si && !a) {
      c.addAxis({ id: D.eje, opposite: true, showEmpty: true, gridLineWidth: 0, startOnTick: false, endOnTick: false,
                  title: { text: D.titulo }, min: 0, max: 1,
                  plotLines: D.desde0 ? [] : [{ value: 0, width: 1, color: 'rgba(100, 110, 125, 0.45)', dashStyle: 'Dot', zIndex: 2 }] },
                false, false, false);
    } else if (!si && a) { a.remove(false); }
  }

  // --- Aplicar las opciones a una gráfica -------------------------------------------
  function limpio(g) {
    var r = {};
    Object.keys(g || {}).forEach(function (k) {
      var v = g[k];
      if (NUM[k]) { v = +v; if (v > 0) { r[k] = v; } } else if (REAL[k]) { v = real(v); if (v != null) { r[k] = v; } } else if (Array.isArray(v)) { if (v.length) { r[k] = v; } } else if (v) { r[k] = v; }
    });
    return r;
  }
  function formatoNum(v) {
    if (typeof v !== 'number' || !isFinite(v)) { return String(v); }
    var a = Math.abs(v);
    return H.numberFormat(v, a >= 1000 || v === Math.round(v) ? 0 : a >= 10 ? 1 : 2, ',', ' ');
  }
  function etiquetaCompartida() {
    var p = this.points || [this.point];
    return '<span style="font-size:0.9em;opacity:.75">x = ' + formatoNum(this.x) + '</span><br>' + p.map(function (q) {
      return '<span style="color:' + q.series.color + '">●</span> ' + q.series.name + ': <b>' + formatoNum(q.y) + '</b>' +
        (q.percentage != null && q.series.options.stacking === 'percent' ? ' (' + formatoNum(q.percentage) + ' %)' : '');
    }).join('<br>');
  }
  function aplicar(c, forzar) {
    if (!c || !c.renderTo || !c.series || esVista(c)) { return; }
    var w = widgetDe(c);
    if (!w) { return; }
    var g = limpio(opcionesDe(w)), huella = JSON.stringify(g) + '|' + esArea();
    if (c.nlwHuella === huella && !forzar) { return; }
    var antes = c.nlwG || {}, habia = !!c.nlwG;
    c.nlwHuella = huella;
    c.nlwG = Object.keys(g).length ? g : null;
    if (!c.nlwBase) {
      c.nlwBase = { formatter: c.options.tooltip.formatter, zoom: (c.options.chart.zooming || {}).type || c.options.chart.zoomType || 'xy' };
    }
    c.axes.forEach(function (a) { if (!eje(a).ext) { eje(a).ext = [a.userMin != null ? a.userMin : a.options.min, a.userMax != null ? a.userMax : a.options.max]; } });
    propio = true;
    try {
      if (c.nlwG || habia) {
        c.series.forEach(function (s) {
          var e = estado.get(s);
          if (e && e.buf) { nativo.setData.call(s, e.buf, false); e.buf = null; }
          var o = opcSerie(c, s);
          if (Object.keys(o).length) { nativo.update.call(s, o, false); }
        });
      }
      if (!!g.cruz !== !!antes.cruz || forzar) {
        c.update({ tooltip: g.cruz ? { shared: true, formatter: etiquetaCompartida } : { shared: false, formatter: c.nlwBase.formatter } }, false);
        c.xAxis[0].update({ crosshair: g.cruz ? { width: 1, color: 'rgba(100, 110, 125, 0.55)', dashStyle: 'ShortDash', zIndex: 3 } : false }, false);
      }
      if (!!g.log !== !!antes.log) { c.yAxis[0].update({ type: g.log ? 'logarithmic' : 'linear' }, false); }
      var girada = g.tipo === 'filas';
      if (!!c.inverted !== girada) { c.update({ chart: { inverted: girada } }, false); }
      ejeDerivada(c, 'acum', !!g.acum);
      ejeDerivada(c, 'dif', !!g.dif);
      ponerDerivadas(c);
      var z = g.zoom === 'x' ? 'x' : g.zoom === 'no' ? '' : c.nlwBase.zoom;
      c.options.chart.zooming = Object.assign(c.options.chart.zooming || {}, { type: z });   // el ratón lo lee en cada arrastre
      c.options.chart.zoomType = z;
      if (c.pointer) { c.pointer.zoomX = /x/.test(z); c.pointer.zoomY = /y/.test(z); c.pointer.hasZoom = !!z; }
      if (!g.zoom && antes.zoom && c.resetZoomButton) { c.zoomOut(); }
    } finally { propio = false; }
    ponerLimites(c);
    c.redraw(false);
    if (VISTAS[g.tipo]) { ponerVista(c, g.tipo); } else { quitarVista(c); }
    barra(c);
  }
  function aplicarTodas(forzar) { H.charts.forEach(function (c) { if (c) { aplicar(c, forzar); } }); }
  H.addEvent(H.Chart, 'load', function () { var c = this; if (!esVista(c)) { setTimeout(function () { aplicar(c); }, 0); } });

  // --- La capa: media móvil, banda y último valor ------------------------------------
  function escala() {
    var e = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pro-escala'));
    return e > 0 ? e : 1;
  }
  function pintarCapa(c) {
    if (c.nlwCapa) { c.nlwCapa.destroy(); c.nlwCapa = null; }
    if (c.inverted || vistas.get(c)) { return; }     // filas (girada) o una vista encima: sin capa
    var g = c.nlwG || {}, notas = notasDe(c);
    if (!(g.media > 1 || g.banda || g.ultimo || g.acum || g.dif || notas.length) || !c.xAxis[0] || !c.yAxis[0]) { return; }
    var R = c.renderer, X = c.xAxis[0], Y = c.yAxis[0];
    if (!c.nlwClip) { c.nlwClip = R.clipRect(0, 0, 0, 0); }
    c.nlwClip.attr({ x: c.plotLeft, y: c.plotTop, width: c.plotWidth, height: c.plotHeight });
    var capa = c.nlwCapa = R.g('nlw-capa').attr({ zIndex: 4 }).add();
    var dentro = R.g().clip(c.nlwClip).add(capa);
    var lineas = c.series.filter(function (s) { return s.visible && modoDe(s) === 'linea' && s.xData && s.xData.length; });
    var N = g.media > 1 ? g.media : 20, NB = g.bandaN > 1 ? g.bandaN : N, x0 = X.min, x1 = X.max;
    if (!apilada(g)) {
      lineas.forEach(function (s) {
        var xs = s.xData, ys = s.yData, ini = 0;
        while (ini < xs.length && xs[ini] < x0) { ini++; }
        ini = Math.max(0, ini - Math.max(N, NB));
        var med = [], arriba = [], abajo = [], suma = 0, cola = [], colaB = [];
        for (var i = ini; i < xs.length && (i === ini || xs[i - 1] <= x1); i++) {
          var y = ys[i];
          if (typeof y !== 'number') { continue; }
          cola.push(y); suma += y; colaB.push(y);
          if (cola.length > N) { suma -= cola.shift(); }
          if (colaB.length > NB) { colaB.shift(); }
          var px = X.toPixels(xs[i]);
          if (g.media > 1 && cola.length >= Math.min(N, 2)) { var v = suma / cola.length; if (!g.log || v > 0) { med.push(px, Y.toPixels(v)); } }
          if (g.banda && colaB.length >= Math.min(NB, 2)) {
            var lo = Math.min.apply(null, colaB), hi = Math.max.apply(null, colaB);
            if (!g.log || lo > 0) { arriba.push(px, Y.toPixels(hi)); abajo.unshift(px, Y.toPixels(lo)); }
          }
        }
        var trazo = function (p) {
          var d = [];
          for (var k = 0; k < p.length; k += 2) { d.push([k ? 'L' : 'M', p[k], p[k + 1]]); }
          return d;
        };
        if (arriba.length > 2) {
          var pares = [];
          for (var k = 0; k < abajo.length; k += 2) { pares.push(abajo[k], abajo[k + 1]); }
          R.path(trazo(arriba).concat(trazo(pares).map(function (t, j) { return j ? t : ['L', t[1], t[2]]; })).concat([['Z']]))
            .attr({ fill: s.color, 'fill-opacity': 0.14, 'stroke-width': 0 }).addClass('nlw-banda').add(dentro);
        }
        if (med.length > 2) {
          R.path(trazo(med)).attr({ stroke: s.color, 'stroke-width': 2, dashstyle: 'ShortDash', fill: 'none', opacity: 0.9 })
            .addClass('nlw-media').add(dentro);
        }
      });
    }
    Object.keys(DERIVADAS).forEach(function (k) {     // acumulada (discontinua larga) y diferencias (punteada)
      var Y2 = g[k] && c.get(DERIVADAS[k].eje);
      if (!Y2) { return; }
      derivada(c, k).forEach(function (d) {
        var p = [];
        for (var i = 0; i < d.xs.length; i++) {
          if (d.ys[i] == null) { continue; }
          if (d.xs[i] < x0 && i + 1 < d.xs.length && d.xs[i + 1] < x0) { continue; }
          p.push([p.length ? 'L' : 'M', X.toPixels(d.xs[i]), Y2.toPixels(d.ys[i])]);
          if (d.xs[i] > x1) { break; }
        }
        if (p.length > 1) {
          R.path(p).attr({ stroke: d.s.color, 'stroke-width': k === 'dif' && !(g.difMedia > 1) ? 1.3 : 1.6, dashstyle: DERIVADAS[k].trazo,
                           fill: 'none', 'stroke-linecap': 'round', opacity: k === 'dif' && !(g.difMedia > 1) ? 0.5 : 0.8 }).addClass('nlw-' + k).add(dentro);
        }
      });
    });
    if (notas.length) { pintarNotas(c, notas, capa, dentro); }
    if (g.ultimo) {
      var tam = Math.round(10 * escala()), etiquetas = [];
      c.series.forEach(function (s) {
        if (!s.visible || modoDe(s) !== 'linea' || !s.points || !s.points.length) { return; }
        var p = s.points[s.points.length - 1];
        if (p.plotY == null || isNaN(p.plotY) || p.plotX == null) { return; }
        var px = c.plotLeft + p.plotX, py = c.plotTop + p.plotY;
        if (px < c.plotLeft - 1 || px > c.plotLeft + c.plotWidth + 1 || py < c.plotTop - 1 || py > c.plotTop + c.plotHeight + 1) { return; }
        R.circle(px, py, 3.2).attr({ fill: s.color, stroke: '#fff', 'stroke-width': 1.2 }).add(capa);
        // texto y caja propios: la medida de R.label (con la caché de Highcharts) salía más estrecha que el texto
        var tx = R.text(formatoNum(p.y), 0, 0).attr({ zIndex: 6 })
          .css({ color: '#fff', fill: '#fff', fontSize: tam + 'px', fontWeight: '600' }).addClass('nlw-ultimo').add(capa);
        var bb = tx.element.getBBox(), bw = Math.ceil(bb.width) + 8, bh = Math.ceil(bb.height) + 2;
        var caja = R.rect(0, 0, bw, bh, 3).attr({ fill: s.color, zIndex: 5 }).addClass('nlw-ultimo-caja').add(capa);
        etiquetas.push({ tx: tx, caja: caja, bb: bb, x: Math.min(px + 6, c.plotLeft + c.plotWidth - bw), y: py - bh / 2, h: bh });
      });
      etiquetas.sort(function (a, b) { return a.y - b.y; });     // que no se monten
      for (var i = 1; i < etiquetas.length; i++) {
        var a = etiquetas[i - 1], b = etiquetas[i];
        if (b.y < a.y + a.h + 1) { b.y = a.y + a.h + 1; }
      }
      etiquetas.forEach(function (t) {     // la línea base del texto: arriba de la caja + 1 + lo que sube la letra (−bb.y)
        t.caja.attr({ x: t.x, y: t.y });
        t.tx.attr({ x: t.x + 4, y: t.y + 1 - t.bb.y });
      });
    }
  }
  // --- Anotaciones: las de las opciones (notas) y los puntos de los lápices @ del modelo ------
  function notasDe(c) {
    var r = [], vistas = {};
    var poner = function (x, t, color) {
      var k = x + '|' + t;
      if (typeof x !== 'number' || !isFinite(x) || vistas[k]) { return; }
      vistas[k] = 1; r.push({ x: x, t: t, color: color });
    };
    ((c.nlwG && c.nlwG.notas) || []).forEach(function (n) { poner(+n.x, String(n.t || ''), null); });
    c.series.forEach(function (s) {
      if (modoDe(s) !== 'nota' || !s.xData) { return; }
      var t = String(s.name).slice(1).trim();
      for (var i = 0; i < s.xData.length; i++) { poner(s.xData[i], t, s.color); }
    });
    return r.sort(function (a, b) { return a.x - b.x; });
  }
  function pintarNotas(c, notas, capa, dentro) {
    var R = c.renderer, X = c.xAxis[0], cs = getComputedStyle(c.renderTo);
    var gris = (cs.getPropertyValue('--pro-texto-2') || '').trim() || '#64748b';
    var fondo = (cs.getPropertyValue('--pro-panel') || '').trim() || '#ffffff';
    var tam = Math.round(9.5 * escala()), filas = [], izq = c.plotLeft, der = c.plotLeft + c.plotWidth;
    notas.forEach(function (n) {
      if (n.x < X.min || n.x > X.max) { return; }
      var px = Math.round(X.toPixels(n.x)) + 0.5, color = n.color || gris;
      R.path([['M', px, c.plotTop], ['L', px, c.plotTop + c.plotHeight]])
        .attr({ stroke: color, 'stroke-width': 1.2, dashstyle: 'Dash', opacity: 0.85 }).addClass('nlw-nota').add(dentro);
      if (!n.t) { return; }
      var tx = R.text(n.t, 0, 0).attr({ zIndex: 6 }).css({ color: color, fill: color, fontSize: tam + 'px', fontWeight: '600' })
        .addClass('nlw-nota-texto').add(capa);
      var bb = tx.element.getBBox(), bw = Math.ceil(bb.width) + 6, bh = Math.ceil(bb.height) + 1;
      var x = px + 3 + bw > der ? px - 3 - bw : px + 3;
      x = Math.max(izq, x);
      var fila = 0;     // que no se monten: la primera fila libre (hasta 4)
      while (fila < 3 && filas[fila] != null && x < filas[fila] + 4) { fila++; }
      filas[fila] = Math.max(filas[fila] || -Infinity, x + bw);
      var y = c.plotTop + 2 + fila * (bh + 2);
      R.rect(x, y, bw, bh, 2).attr({ fill: fondo, 'fill-opacity': 0.88, zIndex: 5 }).addClass('nlw-nota-caja').add(capa);
      tx.attr({ x: x + 3, y: y + 0.5 - bb.y });
    });
  }
  H.addEvent(H.Chart, 'render', function () {
    if (esVista(this)) { return; }
    if (vistas.get(this)) { programar(this); }
    if (this.nlwG || this.nlwCapa || this.series.some(function (s) { return modoDe(s) === 'nota'; })) { pintarCapa(this); }
    barra(this);
    if (this.nlwG && this.nlwG.cruz) { seguirRaton(this); }
  });
  // con el modelo en marcha, cada redraw de NetLogo Web deja a Highcharts sin su índice de puntos (kd-tree, que rehace
  // con un setTimeout) y la etiqueta se va: se vuelve a pedir donde esté el ratón, un poco después de cada dibujo
  var ratones = new WeakMap();
  function seguirRaton(c) {
    var r = ratones.get(c);
    if (!r) {
      r = { ev: null, t: 0 };
      ratones.set(c, r);
      c.container.addEventListener('mousemove', function (e) { r.ev = e; });
      c.container.addEventListener('mouseleave', function () { r.ev = null; });
    }
    if (!r.ev || r.t) { return; }
    r.t = setTimeout(function () {
      r.t = 0;
      if (!r.ev || !c.pointer || !c.series) { return; }
      try { c.pointer.runPointActions(c.pointer.normalize(r.ev)); } catch (e) { }
    }, 40);
  }

  // --- Descargas: PNG y CSV -------------------------------------------------------------
  var ICONO = {
    png: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 9"/>',
    csv: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>',
    zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M7.5 10.5h6M15.5 15.5L20 20"/>'
  };
  // la barrita de la esquina del control: «quitar el zoom» (siempre visible mientras hay zoom; el botón de Highcharts,
  // grande y encima de la gráfica, se oculta) y las descargas (al pasar el ratón). Se rehace si cambia lo que lleva.
  function barra(c) {
    if (esVista(c)) { return; }
    var g = c.nlwG, el = c.renderTo && c.renderTo.closest && c.renderTo.closest('[id^="netlogo-plot-"]');
    if (!el) { return; }
    var b = el.querySelector(':scope > .nlw-gbar');
    var lleva = (c.resetZoomButton ? 'zoom ' : '') + (g && g.descargas ? 'png csv' : '');
    if (!lleva) { if (b) { b.remove(); } return; }
    if (b && b.dataset.lleva === lleva) { return; }
    if (b) { b.remove(); }
    b = document.createElement('div');
    b.className = 'nlw-gbar';
    b.dataset.lleva = lleva;
    b.innerHTML = [['png', 'Descargar la gráfica (PNG)'], ['csv', 'Descargar los datos (CSV)'], ['zoom', 'Quitar el zoom']]   // el zoom, en la esquina
      .filter(function (x) { return lleva.indexOf(x[0]) >= 0; }).map(function (x) {
        return '<button type="button" data-g="' + x[0] + '" class="' + (x[0] === 'zoom' ? 'nlw-gb-zoom' : 'nlw-gb-desc') + '" title="' + x[1] +
          '" aria-label="' + x[1] + '"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" ' +
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONO[x[0]] + '</svg></button>';
      }).join('');
    b.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
    b.addEventListener('click', function (ev) {
      var t = ev.target.closest('button');
      if (!t) { return; }
      ev.stopPropagation();
      var cc = H.charts.find(function (x) { return x && x.renderTo && el.contains(x.renderTo) && !esVista(x); });
      if (!cc) { return; }
      var vv = vistaDe(cc);     // con una vista, el PNG es el de la vista (los datos del CSV, los de los lápices)
      if (t.dataset.g === 'zoom') { cc.zoomOut(); } else if (t.dataset.g === 'png') { png(vv ? vv.ch : cc, nombreDe(cc)); } else { csv(cc, nombreDe(cc)); }
    });
    el.appendChild(b);
  }

  function nombreDe(c) {
    var w = widgetDe(c), n = (w && w.display) || (c.title && c.title.textStr) || 'grafica';
    return String(n).trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-') || 'grafica';
  }
  function bajar(blob, nombre) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  var PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap',
    'stroke-linejoin', 'opacity', 'visibility', 'display', 'font-family', 'font-size', 'font-weight', 'font-style', 'color'];
  // el SVG de la gráfica tal como se ve: el CSS de la página no va dentro de una imagen, así que cada elemento lleva
  // su estilo calculado; luego, a un <canvas> al doble de resolución
  function png(c, nombre) {
    var svg = c.container.querySelector('svg.highcharts-root') || c.container.querySelector('svg');
    if (!svg) { return; }
    var copia = svg.cloneNode(true), a = svg.querySelectorAll('*'), b = copia.querySelectorAll('*');
    for (var i = 0; i < a.length; i++) {
      var cs = getComputedStyle(a[i]);
      b[i].setAttribute('style', PROPS.map(function (p) { return p + ':' + cs.getPropertyValue(p); }).join(';'));
    }
    copia.querySelectorAll('.highcharts-tooltip, .highcharts-crosshair, .highcharts-reset-zoom').forEach(function (x) { x.remove(); });
    var W = svg.clientWidth || c.chartWidth, Hh = svg.clientHeight || c.chartHeight;
    copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copia.setAttribute('width', W); copia.setAttribute('height', Hh);
    var fondo = getComputedStyle(c.renderTo.closest('[id^="netlogo-plot-"]') || c.renderTo).backgroundColor;
    if (!fondo || /rgba\(0, 0, 0, 0\)|transparent/.test(fondo)) { fondo = '#fff'; }
    var img = new Image();
    img.onload = function () {
      var k = 2, cv = document.createElement('canvas');
      cv.width = W * k; cv.height = Hh * k;
      var x = cv.getContext('2d');
      x.fillStyle = fondo; x.fillRect(0, 0, cv.width, cv.height);
      x.scale(k, k); x.drawImage(img, 0, 0, W, Hh);
      cv.toBlob(function (bl) { if (bl) { bajar(bl, nombre + '.png'); } }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copia));
  }
  // los datos: una columna por lápiz, una fila por cada x (los lápices pueden tener x distintas)
  function csv(c, nombre) {
    var ss = c.series.filter(function (s) { return s.xData && s.xData.length && modoDe(s) !== 'nota'; }), xs = {}, filas = [];   // sin el «placeholder» vacío de NetLogo Web
    var mapas = ss.map(function (s) {
      var m = {};
      for (var i = 0; i < s.xData.length; i++) { m[s.xData[i]] = s.yData[i]; xs[s.xData[i]] = +s.xData[i]; }
      return m;
    });
    var q = function (t) { t = String(t); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    var tx = c.xAxis[0] && c.xAxis[0].axisTitle && c.xAxis[0].axisTitle.textStr;
    filas.push([q(tx || 'x')].concat(ss.map(function (s) { return q(s.name); })).join(','));
    Object.keys(xs).map(function (k) { return xs[k]; }).sort(function (a, b) { return a - b; }).forEach(function (x) {
      filas.push([x].concat(mapas.map(function (m) { var v = m[x]; return v == null ? '' : v; })).join(','));
    });
    bajar(new Blob([filas.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' }), nombre + '.csv');
  }
  var hoja = document.createElement('style');
  hoja.textContent = [
    '.nlw-gbar{position:absolute;top:5px;right:5px;z-index:5;display:flex;gap:3px}',
    '.nlw-gbar .nlw-gb-desc{opacity:0;transition:opacity .15s}',
    '.netlogo-widget:hover > .nlw-gbar .nlw-gb-desc,.nlw-gbar:focus-within .nlw-gb-desc{opacity:1}',
    '.nlw-gbar .nlw-gb-zoom{color:var(--pro-acento, #2563eb);border-color:color-mix(in srgb, var(--pro-acento, #2563eb) 45%, transparent)}',
    '.highcharts-reset-zoom{display:none !important}',
    '.nlw-vista{position:absolute;inset:0;z-index:2}',
    '.nlw-fila-vista > span{padding-left:12px;opacity:.85}',
    '.nlw-panel select[data-graf],.nlw-panel select[data-grafp]{min-width:0;max-width:62%;text-overflow:ellipsis}',
    'html.nlw-editando .nlw-gbar{display:none}',
    '.nlw-gbar button{display:grid;place-items:center;width:24px;height:22px;padding:0;margin:0;cursor:pointer;',
    ' border:1px solid var(--pro-borde, #d5d9e0);border-radius:5px;background:var(--pro-panel, #fff);color:var(--pro-texto-2, #555)}',
    '.nlw-gbar button:hover{color:var(--pro-acento, #2563eb);border-color:var(--pro-acento, #2563eb)}',
    '.nlw-nota-nueva{gap:6px}.nlw-nota-nueva input[type=text]{flex:1;min-width:0}.nlw-nota-nueva .nlw-accion{width:auto;margin:0;padding:4px 10px}',
    '.nlw-nota-fila span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
  ].join('\n');
  document.head.appendChild(hoja);

  // --- VISTAS de resumen: tarta, burbujas, indicador, radar y cajas -------------------------------
  // No caben en la gráfica de NetLogo Web (ni se pueden añadir series): una gráfica PROPIA encima (div.nlw-vista dentro
  // de su renderTo), que se alimenta de los lápices en cada render (como mucho cada 150 ms). La de NetLogo sigue ahí,
  // oculta (visibility), recibiendo sus puntos. Burbujas, indicador, radar y cajas necesitan highcharts-more.js.
  var MAS = !!(H.seriesTypes.gauge && H.seriesTypes.boxplot && H.seriesTypes.bubble);
  var VISTAS = { tarta: 1, burbujas: MAS, indicador: MAS, radar: MAS, caja: MAS };
  var vistas = new WeakMap();      // gráfica de NetLogo → {div, ch, tipo, t, huella, ro}
  function esVista(c) { return !!(c && c.renderTo && c.renderTo.classList && c.renderTo.classList.contains('nlw-vista')); }
  function vistaDe(c) { return vistas.get(c) || null; }
  function cssVar(el, k, d) { var v = getComputedStyle(el).getPropertyValue(k).trim(); return v || d; }
  function ultimoDe(s) { for (var i = s.yData.length - 1; i >= 0; i--) { if (typeof s.yData[i] === 'number') { return s.yData[i]; } } return null; }
  function fuentes(c) {
    var vale = function (s) { return s.visible !== false && s.xData && s.xData.length; };
    return { lineas: c.series.filter(function (s) { return modoDe(s) === 'linea' && vale(s); }),
             barras: c.series.filter(function (s) { return modoDe(s) === 'barra' && vale(s); }) };
  }
  // los valores de un lápiz que cuentan (con ventana, solo los de la ventana)
  function valoresDe(c, s) {
    var g = c.nlwG || {}, xs = s.xData, ys = s.yData, r = [], desde = g.ventana > 0 && xs.length ? xs[xs.length - 1] - g.ventana : -Infinity;
    for (var i = 0; i < ys.length; i++) { if (typeof ys[i] === 'number' && xs[i] >= desde) { r.push(ys[i]); } }
    return r;
  }
  // cuantiles de una lista de [valor, peso] (un histograma: x de cada barra y su altura)
  function cuantiles(pares) {
    pares = pares.filter(function (p) { return p[1] > 0 && isFinite(p[0]); }).sort(function (a, b) { return a[0] - b[0]; });
    var total = pares.reduce(function (t, p) { return t + p[1]; }, 0);
    if (!total) { return null; }
    var q = function (f) {
      var meta = f * total, a = 0;
      for (var i = 0; i < pares.length; i++) { a += pares[i][1]; if (a >= meta) { return pares[i][0]; } }
      return pares[pares.length - 1][0];
    };
    return [pares[0][0], q(0.25), q(0.5), q(0.75), pares[pares.length - 1][0]];
  }
  // la caja de una lista de [valor, peso]: con ric, los bigotes llegan al último valor dentro de 1,5 × RIC desde la caja
  // y lo de fuera son los atípicos (valores distintos; en un histograma, cada barra de fuera)
  function cajaDe(pares, ric) {
    var q = cuantiles(pares);
    if (!q) { return null; }
    var r = { low: q[0], q1: q[1], median: q[2], q3: q[3], high: q[4], fuera: [] };
    if (!ric) { return r; }
    var d = 1.5 * (q[3] - q[1]), lo = q[1] - d, hi = q[3] + d, vistos = {};
    r.low = q[1]; r.high = q[3];
    pares.forEach(function (p) {
      if (!(p[1] > 0) || !isFinite(p[0])) { return; }
      if (p[0] < lo || p[0] > hi) { if (!vistos[p[0]]) { vistos[p[0]] = 1; r.fuera.push(p[0]); } }
      else { if (p[0] < r.low) { r.low = p[0]; } if (p[0] > r.high) { r.high = p[0]; } }
    });
    return r;
  }
  function media(l) { return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : null; }
  function tonos(color, n) {
    return Array.apply(null, Array(n)).map(function (x, i) { return H.color(color).brighten(n > 1 ? -0.25 + 0.55 * i / (n - 1) : 0).get(); });
  }
  // la configuración de la vista, desde los lápices de la gráfica de NetLogo
  function datosVista(c, tipo) {
    var f = fuentes(c), L = f.lineas, B = f.barras, acento = cssVar(c.renderTo, '--pro-acento', '#2563eb'), o = c.nlwG || {};
    var titulo = (c.title && c.title.textStr) || '', aviso = function (t) {
      return { title: { text: titulo }, subtitle: { text: t }, series: [] };
    };
    var etqX = (c.xAxis[0] && c.xAxis[0].axisTitle && c.xAxis[0].axisTitle.textStr) || 'x';
    if (tipo === 'tarta') {
      var datos = L.length ? L.map(function (s) { return { name: s.name, y: Math.max(0, ultimoDe(s) || 0), color: s.color }; })
        : B.length ? (function (s) {
            var cs = tonos(s.color, s.xData.length);
            return s.xData.map(function (x, i) { return { name: formatoNum(x), y: Math.max(0, s.yData[i] || 0), color: cs[i] }; });
          })(B[0]) : [];
      if (!datos.length) { return aviso('Sin datos todavía'); }
      var et = o.etiquetas, fmt = function () {
        var p = this.point, pc = Math.round(p.percentage) + ' %';
        return p.name + ': ' + (et === 'valor' ? formatoNum(p.y) : et === 'ambos' ? formatoNum(p.y) + ' (' + pc + ')' : pc);
      };
      return { title: { text: titulo }, subtitle: { text: null },
        plotOptions: { pie: { innerSize: o.hueco === 'lleno' ? '0%' : '42%', dataLabels: { enabled: o.etiquetas !== 'no', formatter: fmt, et: et || '' } } },
        series: [{ type: 'pie', name: titulo, data: datos }] };
    }
    if (tipo === 'indicador') {
      var Y = c.yAxis[0], lo = Y && Y.min != null ? Y.min : 0, hi = Y && Y.max != null ? Y.max : 1;
      var agujas = L.map(function (s) { return { name: s.name, v: ultimoDe(s), color: s.color }; });
      if (!agujas.length && B.length) {   // un histograma: la media de su distribución, en el rango de x
        var s0 = B[0], t = 0, n = 0;
        s0.xData.forEach(function (x, i) { t += x * (s0.yData[i] || 0); n += s0.yData[i] || 0; });
        agujas = [{ name: 'media', v: n ? t / n : null, color: s0.color }];
        lo = c.xAxis[0].min; hi = c.xAxis[0].max;
      }
      agujas = agujas.filter(function (a) { return a.v != null; });
      if (!agujas.length) { return aviso('Sin datos todavía'); }
      if (o.indMin == null) { lo = Math.min(lo, Math.min.apply(null, agujas.map(function (a) { return a.v; }))); } else { lo = o.indMin; }
      if (o.indMax == null) { hi = Math.max(hi, Math.max.apply(null, agujas.map(function (a) { return a.v; }))); } else { hi = o.indMax; }
      if (!(hi > lo)) { hi = lo + 1; }
      return { title: { text: titulo }, subtitle: { text: null },
        yAxis: { min: lo, max: hi, plotBands: [{ from: lo, to: hi, color: cssVar(c.renderTo, '--pro-borde', '#e5e7eb'), thickness: 6, outerRadius: '100%' }] },
        series: agujas.map(function (a, i) {
          return { type: 'gauge', name: a.name, data: [a.v], color: a.color, overshoot: 4,
            dial: { backgroundColor: a.color, borderColor: a.color, radius: '88%', baseWidth: 5, topWidth: 1, rearLength: '0%' },
            pivot: { backgroundColor: cssVar(c.renderTo, '--pro-texto', '#111827'), radius: 4 },
            dataLabels: { enabled: true, y: 18 + i * 17, borderWidth: 0, useHTML: false, format: (agujas.length > 1 ? a.name + ': ' : '') + '{y:,.1f}',
              style: { color: a.color, fontSize: '12px', fontWeight: '600', textOutline: 'none' } } };
        }) };
    }
    if (tipo === 'radar') {
      var cats, ahora, med;
      if (L.length >= 3) {
        cats = L.map(function (s) { return s.name; });
        ahora = L.map(function (s) { return ultimoDe(s); });
        med = L.map(function (s) { return media(valoresDe(c, s)); });
      } else if (B.length) {
        cats = B[0].xData.map(formatoNum); ahora = B[0].yData.slice(); med = null;
        if (cats.length < 3) { return aviso('El radar necesita al menos tres barras'); }
      } else { return aviso('El radar necesita al menos tres lápices'); }
      var ser = [{ type: 'area', name: 'ahora', data: ahora, color: acento, fillOpacity: 0.28, lineWidth: 2, marker: { enabled: true, radius: 3 } }];
      if (med && o.radarMedia !== 'no') { ser.push({ type: 'area', name: 'media', data: med, color: cssVar(c.renderTo, '--pro-texto-2', '#64748b'), fillOpacity: 0, lineWidth: 1.5, dashStyle: 'ShortDash', marker: { enabled: false } }); }
      return { title: { text: titulo }, subtitle: { text: null }, xAxis: { categories: cats }, series: ser };
    }
    if (tipo === 'caja') {
      var filas = [], cajas = [], puntos = [], atipicos = [], ric = o.bigotes === 'ric';
      var meter = function (s, k) {
        if (!k) { return false; }
        filas.push(s.name);
        cajas.push({ low: k.low, q1: k.q1, median: k.median, q3: k.q3, high: k.high, color: s.color, fillColor: H.color(s.color).setOpacity(0.18).get() });
        k.fuera.forEach(function (v) { atipicos.push({ x: filas.length - 1, y: v, color: s.color, marker: { lineColor: s.color } }); });
        return true;
      };
      L.forEach(function (s) {
        if (meter(s, cajaDe(valoresDe(c, s).map(function (v) { return [v, 1]; }), ric))) { puntos.push({ x: filas.length - 1, y: ultimoDe(s), color: s.color }); }
      });
      B.forEach(function (s) { meter(s, cajaDe(s.xData.map(function (x, i) { return [x, s.yData[i]]; }), ric)); });
      if (!cajas.length) { return aviso('Sin datos todavía'); }
      return { title: { text: titulo }, subtitle: { text: null }, xAxis: { categories: filas },
        series: [{ type: 'boxplot', name: 'distribución', data: cajas }].concat(ric ? [{ type: 'scatter', name: 'atípico', data: atipicos,
                   lineWidth: 0, marker: { enabled: true, symbol: 'circle', radius: 2.5, lineWidth: 1, fillColor: cssVar(c.renderTo, '--pro-panel', '#fff') },
                   stickyTracking: false }] : []).concat(o.cajaAhora === 'no' ? [] : [
                 { type: 'scatter', name: 'ahora', data: puntos, lineWidth: 0, marker: { enabled: true, symbol: 'circle', radius: 4, lineWidth: 1.5, lineColor: '#fff' } }]) };
    }
    if (tipo === 'burbujas') {
      if (L.length < 2) { return aviso('Las burbujas necesitan al menos dos lápices: uno en cada eje'); }
      var porNombre = function (n) { return n ? L.find(function (s) { return s.name === n; }) : null; };
      var A = porNombre(o.ejeX) || L[0];
      var Bb = porNombre(o.ejeY) || L.find(function (s) { return s !== A; });
      var C = o.tam === '-' ? null : porNombre(o.tam) || L.find(function (s) { return s !== A && s !== Bb; });
      var N = o.burbN > 0 ? o.burbN : o.ventana > 0 ? o.ventana : 60;
      var porX = function (s) { var m = {}; s.xData.forEach(function (x, i) { m[x] = s.yData[i]; }); return m; };
      var mb = porX(Bb), mc = C ? porX(C) : null, xs = A.xData.filter(function (x) { return mb[x] != null; }).slice(-N), puntosB = [];
      xs.forEach(function (x, i) {
        var a = A.yData[A.xData.indexOf(x)], f = (i + 1) / xs.length;
        puntosB.push({ x: a, y: mb[x], z: mc ? Math.max(0, mc[x] || 0) : 1, t: x,
          color: H.color(acento).setOpacity(0.12 + 0.6 * f).get(), marker: i === xs.length - 1 ? { lineWidth: 2, lineColor: cssVar(c.renderTo, '--pro-texto', '#111') } : undefined });
      });
      if (!puntosB.length) { return aviso('Sin datos todavía'); }
      return { title: { text: titulo }, subtitle: { text: etqX + ': los últimos ' + xs.length + (C ? ' · tamaño: ' + C.name : '') },
        xAxis: { title: { text: A.name } }, yAxis: { title: { text: Bb.name } },
        series: [{ type: 'bubble', name: A.name + ' / ' + Bb.name, data: puntosB, colorByPoint: false,
                   minSize: 6, maxSize: C ? '16%' : 10, lineWidth: 0, marker: { enabled: true, symbol: 'circle', lineWidth: 0 } }],
        tooltip: { formatter: function () { return etqX + ' = ' + formatoNum(this.point.t) + '<br>' + A.name + ': <b>' + formatoNum(this.x) + '</b><br>' +
          Bb.name + ': <b>' + formatoNum(this.y) + '</b>' + (C ? '<br>' + C.name + ': <b>' + formatoNum(this.point.z) + '</b>' : ''); } } };
    }
    return aviso('');
  }
  // lo de cada tipo que no cambia
  function baseVista(c, tipo) {
    var texto = cssVar(c.renderTo, '--pro-texto-2', '#475569'), borde = cssVar(c.renderTo, '--pro-borde', '#e5e7eb');
    var panel = cssVar(c.renderTo, '--pro-panel', '#ffffff');
    var b = { chart: { animation: { duration: 250 }, backgroundColor: 'transparent', spacing: [10, 12, 10, 12], className: 'nlw-vista-grafica' },
      credits: { enabled: false }, exporting: { enabled: false }, accessibility: { enabled: false },
      title: { text: '', align: 'left' }, subtitle: { text: null, align: 'left' }, legend: { enabled: false },
      tooltip: { formatter: function () { return (this.point.name || this.series.name) + ': <b>' + formatoNum(this.y) + '</b>' +
        (this.percentage != null ? ' (' + formatoNum(this.percentage) + ' %)' : ''); } },
      plotOptions: { series: { animation: { duration: 250 } } } };
    if (tipo === 'tarta') {
      b.plotOptions.pie = { borderWidth: 2, borderColor: panel, dataLabels: { enabled: true, distance: 10,
        style: { fontSize: '10px', fontWeight: '500', color: texto, textOutline: 'none' } } };
    }
    if (tipo === 'indicador') {
      b.pane = { startAngle: -125, endAngle: 125, center: ['50%', '62%'], size: '100%',
        background: [{ backgroundColor: 'transparent', borderWidth: 0, innerRadius: '0%', outerRadius: '0%' }] };
      b.yAxis = { lineWidth: 0, tickPosition: 'inside', tickLength: 8, tickColor: borde, minorTickInterval: 'auto', minorTickLength: 4,
        minorTickColor: borde, labels: { distance: -22, style: { fontSize: '10px', color: texto } }, title: { text: null },
      };
      b.tooltip = { enabled: false };
    }
    if (tipo === 'radar') {
      b.chart.polar = true;
      b.pane = { size: '78%' };
      b.xAxis = { tickmarkPlacement: 'on', lineWidth: 0, labels: { style: { fontSize: '10px', color: texto } } };
      b.yAxis = { gridLineInterpolation: 'polygon', lineWidth: 0, min: 0, showFirstLabel: false, labels: { style: { fontSize: '9px', color: texto } } };
      b.legend = { enabled: true, itemStyle: { fontSize: '10px', fontWeight: '500' } };
    }
    if (tipo === 'caja') {
      b.chart.inverted = true;
      b.plotOptions.boxplot = { medianWidth: 3, whiskerLength: '40%', lineWidth: 1.5, pointPadding: 0.25 };
      b.xAxis = { labels: { style: { fontSize: '10px', color: texto } } };
      b.yAxis = { title: { text: null }, labels: { style: { fontSize: '10px', color: texto } } };
      b.tooltip = { formatter: function () {
        var p = this.point;
        return p.q1 != null ? '<b>' + (this.series.xAxis.categories[p.x] || '') + '</b><br>máx. ' + formatoNum(p.high) + '<br>Q3 ' + formatoNum(p.q3) +
          '<br>mediana ' + formatoNum(p.median) + '<br>Q1 ' + formatoNum(p.q1) + '<br>mín. ' + formatoNum(p.low)
          : this.series.name + ': <b>' + formatoNum(p.y) + '</b>';
      } };
    }
    if (tipo === 'burbujas') {
      b.xAxis = { gridLineWidth: 1, title: { text: '' }, labels: { style: { fontSize: '10px', color: texto } } };
      b.yAxis = { title: { text: '' }, labels: { style: { fontSize: '10px', color: texto } } };
    }
    return b;
  }
  function quitarVista(c) {
    var v = vistas.get(c);
    if (v) {
      clearTimeout(v.t);
      if (v.ro) { v.ro.disconnect(); }
      try { v.ch.destroy(); } catch (e) { }
      v.div.remove();
      vistas.delete(c);
    }
    if (c.container) { c.container.style.visibility = ''; }
  }
  function ponerVista(c, tipo) {
    var v = vistas.get(c);
    if (v && v.tipo === tipo && v.div.parentNode === c.renderTo) { programar(c, true); return; }
    quitarVista(c);
    // si NetLogo Web volvió a crear la gráfica, la vista vieja sigue en el mismo renderTo: fuera
    c.renderTo.querySelectorAll(':scope > .nlw-vista').forEach(function (d) {
      H.charts.forEach(function (x) { if (x && x.renderTo === d) { x.destroy(); } });
      d.remove();
    });
    if (getComputedStyle(c.renderTo).position === 'static') { c.renderTo.style.position = 'relative'; }
    var div = document.createElement('div');
    div.className = 'nlw-vista';
    c.renderTo.appendChild(div);
    var ch = H.chart(div, H.merge(baseVista(c, tipo), datosVista(c, tipo)));
    v = { div: div, ch: ch, tipo: tipo, t: 0, huella: '' };
    if (window.ResizeObserver) { v.ro = new ResizeObserver(function () { if (v.ch && v.ch.renderer) { v.ch.reflow(); } }); v.ro.observe(div); }
    vistas.set(c, v);
    c.container.style.visibility = 'hidden';
  }
  // en cada render de la de NetLogo: la vista, con los datos nuevos (como mucho cada 150 ms)
  function programar(c, ya) {
    var v = vistas.get(c);
    if (!v || (v.t && !ya)) { return; }
    clearTimeout(v.t);
    v.t = setTimeout(function () {
      v.t = 0;
      if (!v.ch || !v.ch.renderer) { return; }
      var d = datosVista(c, v.tipo), h = JSON.stringify(d, function (k, x) { return typeof x === 'function' ? undefined : x; });
      if (h === v.huella) { return; }
      v.huella = h;
      v.ch.update(d, true, true);
    }, ya ? 0 : 150);
  }

  // --- Panel: «Gráfica» de «Control elegido» y «Todas las gráficas» de «Más opciones» (editor.js) -------------
  // Las de TODAS las gráficas van en el estilo (estilo.grafs): así entran en los temas, en el estilo .json y en la nota.
  // Las de una gráfica (su ajuste graf) mandan sobre ellas, también para apagar una (false, 0, 'xy').
  var ORDEN = ['tipo', 'burbN', 'ejeX', 'ejeY', 'tam', 'etiquetas', 'hueco', 'indMin', 'indMax', 'radarMedia', 'cajaAhora', 'bigotes',
    'cruz', 'ultimo', 'media', 'banda', 'bandaN', 'acum', 'dif', 'difMedia', 'ventana', 'log', 'zoom', 'histo', 'descargas', 'notas'];
  var TIPO_OPC = [['--', 'Con el tiempo'], ['linea', 'Líneas'], ['area', 'Áreas'], ['apilada', 'Áreas apiladas'],
    ['apilada100', 'Apiladas al 100 %'], ['columnas', 'Columnas'], ['filas', 'Filas (columnas en horizontal)'],
    ['--', 'Lo de ahora'], ['tarta', 'Tarta: el valor de cada lápiz'], ['indicador', 'Indicador: una aguja por lápiz'],
    ['radar', 'Radar: un eje por lápiz'], ['caja', 'Cajas: la distribución de cada lápiz'],
    ['burbujas', 'Burbujas: un lápiz frente a otro']].filter(function (o) { return o[0] === '--' || o[0] === 'tarta' || !VISTAS.hasOwnProperty(o[0]) || VISTAS[o[0]]; });
  var ZOOM_OPC = [['xy', 'Libre (x e y)'], ['x', 'Solo horizontal'], ['no', 'Sin zoom']];
  var INTERRUPTORES = [
    ['cruz', 'Lectura con cruz', 'Al pasar el ratón: una línea vertical y el valor de todos los lápices a la vez'],
    ['ultimo', 'Último valor', 'El valor de ahora de cada lápiz, al final de su línea'],
    ['banda', 'Banda mín.–máx.', 'El mínimo y el máximo de los últimos N puntos, sombreados (N: «Banda (puntos)»; sin él, los de la media móvil, o 20)'],
    ['acum', 'Serie acumulada', 'La suma acumulada de cada lápiz, en discontinua larga, con su escala a la derecha'],
    ['dif', 'Serie de diferencias', 'Lo que cambia cada lápiz de un punto al siguiente, en punteada, con su escala a la derecha (y el 0 marcado)'],
    ['log', 'Escala logarítmica', 'El eje vertical en escala logarítmica (los valores ≤ 0 no se dibujan)'],
    ['histo', 'Histograma en vivo', 'Las barras crecen y menguan animadas, con esquinas suaves'],
    ['descargas', 'Descargas', 'Botones PNG y CSV en la esquina de la gráfica (al pasar el ratón, fuera del modo edición)']
  ];
  // el valor «normal» de una opción, para comparar (ausente = apagado, sin tipo propio, zoom libre)
  function norm(k, v) {
    return NUM[k] ? (+v > 0 ? Math.round(+v) : 0) : REAL[k] ? real(v) : k === 'zoom' ? (v || 'xy') : k === 'tipo' || TXT[k] ? (v || '') : !!v;
  }
  // en orden fijo: así dos estilos iguales dan el mismo JSON
  function ordenado(g) { var r = {}; ORDEN.forEach(function (k) { if (k in g) { r[k] = g[k]; } }); return r; }
  // los controles de un juego de opciones; p = 'graf' (una gráfica) o 'grafp' (todas)
  function controles(g, p, tipoBase, lapices) {
    var esc = function (t) { return String(t).replace(/"/g, '&quot;'); };
    var opc = function (lista, v) {      // ['--', rótulo]: un grupo (optgroup) hasta el siguiente
      var h = '', abierto = false;
      lista.forEach(function (o) {
        if (o[0] === '--') { h += (abierto ? '</optgroup>' : '') + '<optgroup label="' + o[1] + '">'; abierto = true; return; }
        h += '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      });
      return h + (abierto ? '</optgroup>' : '');
    };
    var h = '<div class="nlw-fila"><span>Tipo</span><select data-' + p + '="tipo">' + opc([['', tipoBase]].concat(TIPO_OPC), g.tipo || '') + '</select></div>';
    h += controlesVista(g, p, lapices, opc, esc);
    INTERRUPTORES.forEach(function (x) {
      h += '<div class="nlw-fila"><span>' + x[1] + '</span><button class="nlw-int ' + (g[x[0]] ? 'si' : '') +
        '" data-accion="' + p + '-int" data-k="' + x[0] + '" title="' + esc(x[2]) + '"></button></div>';
    });
    return h + '<div class="nlw-fila"><span title="Media de los últimos N puntos de cada lápiz, en discontinua">Media móvil (puntos)</span>' +
      '<input type="number" min="0" step="1" class="nlw-num" data-' + p + '="media" value="' + (g.media > 0 ? g.media : '') + '" placeholder="no"></div>' +
      '<div class="nlw-fila"><span title="Los puntos de la banda mín.–máx. (vacío: los de la media móvil, o 20)">Banda (puntos)</span>' +
      '<input type="number" min="0" step="1" class="nlw-num" data-' + p + '="bandaN" value="' + (g.bandaN > 0 ? g.bandaN : '') + '" placeholder="auto" ' +
      'title="Los puntos de la banda mín.–máx. (vacío: los de la media móvil, o 20)"></div>' +
      '<div class="nlw-fila"><span title="Las diferencias, suavizadas con la media de las últimas N (con «Serie de diferencias»)">Suavizar diferencias (puntos)</span>' +
      '<input type="number" min="0" step="1" class="nlw-num" data-' + p + '="difMedia" value="' + (g.difMedia > 0 ? g.difMedia : '') + '" placeholder="no"></div>' +
      '<div class="nlw-fila"><span title="Solo las últimas N unidades del eje horizontal; el vertical se ajusta a lo que se ve">Ventana (últimas x)</span>' +
      '<input type="number" min="0" step="1" class="nlw-num" data-' + p + '="ventana" value="' + (g.ventana > 0 ? g.ventana : '') + '" placeholder="todo"></div>' +
      '<div class="nlw-fila"><span>Zoom con el ratón</span><select data-' + p + '="zoom">' + opc(ZOOM_OPC, g.zoom || 'xy') + '</select></div>';
  }
  // las opciones de cada vista; lapices: los nombres de los lápices de la gráfica (en «Todas las gráficas», null)
  function controlesVista(g, p, lapices, opc, esc) {
    var t = g.tipo, h = '';
    if (!VISTAS[t]) { return ''; }
    var fila = function (rotulo, ayuda, campo) { return '<div class="nlw-fila nlw-fila-vista"><span title="' + esc(ayuda) + '">' + rotulo + '</span>' + campo + '</div>'; };
    var sel = function (k, lista) { return '<select data-' + p + '="' + k + '">' + opc(lista, g[k] || '') + '</select>'; };
    var num = function (k, ph, real) {
      return '<input type="number"' + (real ? ' step="any"' : ' min="0" step="1"') + ' class="nlw-num" data-' + p + '="' + k + '" value="' +
        (g[k] != null && g[k] !== '' && (real || g[k] > 0) ? g[k] : '') + '" placeholder="' + ph + '">';
    };
    var deLapices = function (k, primero, extra) {
      var l = [['', primero]].concat(extra || []), v = g[k];
      (lapices || []).forEach(function (n) { l.push([n, n]); });
      if (v && v !== '-' && (lapices || []).indexOf(v) < 0) { l.push([v, v + ' (no está)']); }
      return sel(k, l);
    };
    if (t === 'burbujas') {
      h += fila('Puntos', 'Cuántos puntos, los últimos (vacío: los de la ventana, o 60)', num('burbN', g.ventana > 0 ? g.ventana : 60));
      if (lapices) {
        h += fila('Eje horizontal', 'El lápiz del eje horizontal', deLapices('ejeX', '1.er lápiz')) +
             fila('Eje vertical', 'El lápiz del eje vertical', deLapices('ejeY', 'el siguiente')) +
             fila('Tamaño', 'El lápiz que da el tamaño de cada burbuja', deLapices('tam', 'el siguiente', [['-', 'Todas iguales']]));
      }
    }
    if (t === 'tarta') {
      h += fila('Forma', 'Anillo o tarta llena', sel('hueco', [['', 'Anillo'], ['lleno', 'Llena']])) +
           fila('Etiquetas', 'Lo que dice la etiqueta de cada porción',
             sel('etiquetas', [['', 'Porcentaje'], ['valor', 'Valor'], ['ambos', 'Valor y porcentaje'], ['no', 'Sin etiquetas']]));
    }
    if (t === 'indicador') {
      h += fila('Mínimo', 'El principio del arco (vacío: el de la gráfica)', num('indMin', 'el de la gráfica', true)) +
           fila('Máximo', 'El final del arco (vacío: el de la gráfica, o más si un valor lo pasa)', num('indMax', 'el de la gráfica', true));
    }
    if (t === 'radar') { h += fila('Media', 'Una segunda línea con la media de cada lápiz', sel('radarMedia', [['', 'Con la media'], ['no', 'Sin la media']])); }
    if (t === 'caja') {
      h += fila('Bigotes', 'Hasta dónde llegan: el mínimo y el máximo, o el último valor a 1,5 veces el rango intercuartílico de la caja (lo de más allá, atípicos: círculos huecos)',
        sel('bigotes', [['', 'Mínimo y máximo'], ['ric', '1,5 × RIC, con atípicos']]));
    }
    if (t === 'caja') { h += fila('Valor de ahora', 'Un punto con el último valor de cada lápiz', sel('cajaAhora', [['', 'Con un punto'], ['no', 'Sin él']])); }
    return h;
  }
  function lapicesDe(w) {
    var c = graficaDe(w);
    return c ? c.series.filter(function (s) { return modoDe(s) === 'linea' && s.name !== 'placeholder'; }).map(function (s) { return s.name; }) : [];
  }
  function seccion(w) {
    if (!w || w.type !== 'plot') { return ''; }
    var h = '<div class="nlw-subtitulo">Gráfica</div>' + controles(opcionesDe(w), 'graf', 'Como las demás', lapicesDe(w));
    if (Object.keys(propias(w)).filter(function (k) { return k !== 'notas'; }).length) {
      h += '<button class="nlw-accion" data-accion="graf-quitar">Como las demás gráficas</button>';
    }
    h += '<div class="nlw-ayuda">Las de todas las gráficas (y las de los temas), en Aspecto → Más opciones.</div>';
    // anotaciones: una línea vertical con su texto en un tick
    var notas = propias(w).notas || [], esc = function (t) { return String(t).replace(/[&<>"]/g, function (x) { return '&#' + x.charCodeAt(0) + ';'; }); };
    h += '<div class="nlw-subtitulo">Anotaciones</div>' + notas.map(function (n, i) {
      return '<div class="nlw-fila nlw-nota-fila"><span><b>' + esc(formatoNum(+n.x)) + '</b> · ' + esc(n.t || '') + '</span>' +
        '<button class="nlw-quitar-color" data-accion="graf-nota-quitar" data-i="' + i + '" title="Quitar la anotación">×</button></div>';
    }).join('') +
      '<div class="nlw-fila nlw-nota-nueva"><input type="number" class="nlw-num" data-nota="x" placeholder="tick" title="El tick (vacío: el de ahora)">' +
      '<input type="text" data-nota="t" placeholder="Texto" maxlength="60">' +
      '<button class="nlw-accion" data-accion="graf-nota-mas" title="Añadir la anotación">+</button></div>' +
      '<div class="nlw-ayuda">Desde el modelo: un lápiz cuyo nombre empieza por @ (<code>create-temporary-plot-pen "@sequía"</code> y ' +
      '<code>plotxy ticks 0</code>); cada punto suyo es una anotación, con su color.</div>';
    return h;
  }
  function seccionPagina() {
    var g = pagina();
    return '<div class="nlw-subtitulo">Todas las gráficas</div>' + controles(g, 'grafp', 'Líneas o áreas (arriba)', null) +
      (Object.keys(g).length ? '<button class="nlw-accion" data-accion="grafp-quitar">Todas como NetLogo</button>' : '') +
      '<div class="nlw-ayuda">Van con el estilo: en los temas, en el estilo .json y en el .nlogox. Cada gráfica puede cambiarlas.</div>';
  }
  // el valor que se guarda: el tipo tal cual, los números y el zoom normalizados, el resto true / false
  function valor(k, v) { return k === 'tipo' || TXT[k] ? v : (NUM[k] || REAL[k] || k === 'zoom') ? norm(k, v) : !!v; }
  function poner(w, k, v) {
    var g = Object.assign({}, propias(w));
    // lo elegido aquí se guarda aunque coincida con lo de todas (así no se pierde al cambiar de tema), salvo que sea
    // lo de NetLogo y todas lo tengan igual
    if (norm(k, v) === norm(k, pagina()[k]) && norm(k, v) === norm(k, undefined)) { delete g[k]; } else { g[k] = valor(k, v); }
    window.nlwEditor.ponerAjuste(w, 'graf', Object.keys(g).length ? ordenado(g) : null);   // → pintarAjustes → aplicarTodas
  }
  function ponerPagina(k, v) {
    var g = Object.assign({}, pagina());
    if (norm(k, v) === norm(k, undefined)) { delete g[k]; } else { g[k] = valor(k, v); }
    window.nlwEditor.cambiarEstilo('grafs', Object.keys(g).length ? ordenado(g) : '');     // → aplicarAspecto → … → aplicarTodas
  }
  function accion(d, w) {
    if (d.accion === 'grafp-int') { ponerPagina(d.k, !pagina()[d.k]); }
    else if (d.accion === 'grafp-quitar') { window.nlwEditor.cambiarEstilo('grafs', ''); }
    else if (!w) { return; }
    else if (d.accion === 'graf-int') { poner(w, d.k, !opcionesDe(w)[d.k]); }
    else if (d.accion === 'graf-quitar') {    // las anotaciones se quedan: son de esta gráfica
      var n = propias(w).notas;
      window.nlwEditor.ponerAjuste(w, 'graf', n && n.length ? { notas: n } : null);
    }
    else if (d.accion === 'graf-nota-mas') { notaNueva(w); }
    else if (d.accion === 'graf-nota-quitar') { ponerNotas(w, (propias(w).notas || []).filter(function (n, i) { return i !== +d.i; })); }
  }
  function ponerNotas(w, l) {
    var g = Object.assign({}, propias(w));
    if (l.length) { g.notas = l.slice().sort(function (a, b) { return a.x - b.x; }); } else { delete g.notas; }
    window.nlwEditor.ponerAjuste(w, 'graf', Object.keys(g).length ? ordenado(g) : null);
  }
  function notaNueva(w) {
    var px = document.querySelector('.nlw-panel [data-nota=x]'), pt = document.querySelector('.nlw-panel [data-nota=t]');
    var x = px && px.value.trim() !== '' ? +px.value : null;
    if (x == null) {    // vacío: el tick de ahora
      try { x = world.ticker.ticksAreStarted() ? world.ticker.tickCount() : 0; } catch (e) { x = 0; }
    }
    if (!isFinite(x)) { return; }
    ponerNotas(w, (propias(w).notas || []).concat([{ x: x, t: pt ? pt.value.trim() : '' }]));
  }
  function cambio(t, w) {
    if (t.dataset.grafp) { ponerPagina(t.dataset.grafp, t.value); return; }
    if (w && t.dataset.graf) { poner(w, t.dataset.graf, t.value); }
  }

  // --- Lo que ven los demás ------------------------------------------------------------
  window.nlwGraficas = {
    aplicar: aplicarTodas, seccion: seccion, seccionPagina: seccionPagina, accion: accion, cambio: cambio, notas: ponerNotas,
    grafica: graficaDe, vista: function (w) { var c = graficaDe(w), v = c && vistaDe(c); return v ? v.ch : null; },
    png: function (w) { var c = graficaDe(w), v = c && vistaDe(c); if (c) { png(v ? v.ch : c, nombreDe(c)); } },
    csv: function (w) { var c = graficaDe(w); if (c) { csv(c, nombreDe(c)); } }
  };
})();
