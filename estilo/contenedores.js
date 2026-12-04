// Contenedores para los controles de NetLogo Web: PESTAÑAS, DESPLEGABLES, COLUMNAS y BARRAS.
// - Pestañas: un marco con una barra de pestañas; cada control de NetLogo se asigna a una pestaña y solo
//   se ven los de la pestaña activa.
// - Desplegable: un marco con una cabecera que lo pliega y lo despliega. Plegado, sus controles no se ven
//   y lo que hay debajo (controles y otros marcos que se solapan en horizontal con él) sube para ocupar el
//   hueco. Solo se ve el desplazamiento: las posiciones de los controles no cambian. En modo edición todos
//   se ven desplegados, cada cosa en su sitio (la cabecera dice si empieza plegado).
// - Columnas: un marco partido en columnas con su título. Aquí los controles se COLOCAN SOLOS: cada uno,
//   apilado en su columna (en el orden de la lista) y con el ancho de la columna; el alto del marco es el de
//   la columna más larga. Soltar un control en una columna lo pone en el sitio que le toca por su altura (así
//   se reordenan); cambiar el ancho del marco recoloca todo. Estas posiciones sí son las del modelo. Si la
//   ventana es más estrecha que el marco, las columnas se ven una debajo de otra (solo se ve: el modelo no
//   cambia) y lo que hay a la derecha se corre a la izquierda; lo que ni así cabe en la ventana pasa debajo
//   del marco apilado, uno debajo de otro (un marco, con sus controles), y lo de debajo baja lo necesario.
// - Barras: también se colocan solos. La de herramientas (horizontal) los pone en fila, centrados en alto, y
//   pasa a otra fila si no caben; la lateral (vertical) los apila, como una columna, y tiene una cabecera que
//   la pliega a una tira estrecha (lo de su derecha se corre a la izquierda; con "lado": "derecha", la tira
//   queda en su borde derecho y no se corre nada: para una barra a la derecha de la página). Las dos son FIJAS (salvo
//   "fija": false): al bajar por la página se quedan pegadas arriba de la ventana, una debajo de otra.
// Los controles siguen siendo los de NetLogo (las gráficas ocultas siguen recibiendo datos): solo
// cambia cuándo se ven. Va con el tema profesional y editor.js (el editor mueve los controles; aquí se
// decide a qué pestaña van al soltarlos):
//   --css estilo/pro.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/mundo.js
//   --js estilo/editor.js --js estilo/contenedores.js
//
// Dónde se guarda la definición:
// - en el MODELO, en una nota normal cuyo texto empieza por «@interfaz» seguida de JSON (NetLogo de
//   escritorio la ve como una nota más; aquí se oculta). La escribe editor.js al descargar el .nlogox;
// - en el navegador (localStorage), lo último que haya hecho el usuario; manda sobre la nota.
// Formato: {"v":1,"contenedores":[{"tipo":"pestañas","x":..,"y":..,"width":..,"height":..,"activa":0,
//           "pestañas":[{"titulo":"Simulación","controles":["button:prepara","monitor:ticks",...]}]},
//          {"tipo":"desplegable","x":..,"y":..,"width":..,"height":..,"abierto":false,
//           "pestañas":[{"titulo":"Parámetros","controles":[...]}]}]}
// (un desplegable es un marco de una sola «pestaña»; height es su alto desplegado)
//          {"tipo":"columnas","x":..,"y":..,"width":..,"height":..,"pestañas":[{"titulo":"Control","controles":[...]},...]}
// (en unas columnas, cada «pestaña» es una columna; height lo calcula colocar())
//          {"tipo":"barra","orientacion":"horizontal"|"vertical","fija":true,"abierto":true,"lado":"derecha","x":..,"y":..,
//           "width":..,"height":..,"pestañas":[{"titulo":"Parámetros","controles":[...]}]}
// El MUNDO (cfg.mundo = {oculto: true, pausado: true}, en el panel: «Mundo»): oculto, no se ve (en modo edición, sí,
// atenuado) y lo de debajo (si todo lo que tiene debajo cabe en su ancho) sube a su sitio o, si no, lo de su derecha
// se corre a la izquierda (si así no choca con nada; si choca, no se mueve nada); solo a la vista, como un desplegable
// plegado. Pausado: no se dibuja (se salta el repaint de
// NetLogo Web: el modelo corre igual; medido en fuego-barras, pintar es ~0,1 % del tiempo, así que NO va más deprisa: es
// para no distraer con el mundo y fijarse en las gráficas); un botón en su esquina lo pausa y lo reanuda al usar la página.
// Cada control se nombra por su tipo y su variable o rótulo (slider:%-seco, button:prepara,
// plot:Evolución del incendio); los que no tienen, por su orden entre los de su tipo (output:#0).
(function () {
  var codigo = document.getElementById('nlogo-code');
  var CLAVE = 'nlw-contenedores:' + (window.nlwClaveModelo || (codigo && codigo.getAttribute('data-filename')) || location.pathname);
  var MARCA = '@interfaz', BARRA = 40, REJILLA = 10;
  var cfg = { v: 1, contenedores: [] }, lienzo = null, hojaDinamica = null, arrastre = null, cargado = false;
  var redondea = function (v) { return Math.round(v / REJILLA) * REJILLA; };
  var editando = function () { return document.documentElement.classList.contains('nlw-editando'); };

  function widgets() { return session.widgetController.widgets(); }
  var desp = function (c) { return c.tipo === 'desplegable'; };
  var plegado = function (c) { return desp(c) && c.abierto === false && !editando(); };
  var barra = function (c) { return c.tipo === 'barra'; };
  var barraV = function (c) { return barra(c) && c.orientacion === 'vertical'; };
  var barraH = function (c) { return barra(c) && !barraV(c); };
  // window.nlwSinFijar (publicado.js, dentro de un iframe): ninguna barra se fija
  var fija = function (c) { return barra(c) && c.fija !== false && !window.nlwSinFijar; };
  var PLIEGUE = 36;     // ancho de una barra lateral plegada
  var barraPlegada = function (c) { return barraV(c) && c.abierto === false && !editando(); };
  var der = function (c) { return barraV(c) && c.lado === 'derecha'; };   // se pliega hacia su borde derecho
  // dónde empieza a verse (a la izquierda) una barra plegada hacia la derecha
  var corrimiento = function (c) { return barraPlegada(c) && der(c) ? c.width - PLIEGUE : 0; };
  // unas columnas que no caben en la ventana se ven apiladas: su geometría (la calcula pintar())
  var apil = new Map();
  // lo que pasa debajo de unas columnas apiladas porque no cabe a su derecha: pieza (marco o control suelto) →
  // {dx, dy}. Lo calcula pintar() (planDeApiladas)
  var plan = new Map();
  // Cuánto se mueve (solo a la vista) algo que ocupa x, y, w, h por lo que han cambiado los otros marcos:
  // - sube lo que tiene encima un desplegable plegado (y se solapa con él en horizontal);
  // - baja lo que tiene encima unas columnas apiladas, y lo que tienen a su derecha se corre a la izquierda
  //   (o pasa debajo de ellas, si es una pieza del plan);
  // - se corre a la izquierda lo que tiene a su izquierda una barra lateral plegada.
  // pieza: el marco al que pertenece (o el propio control suelto), para que un marco y sus controles vayan juntos.
  function mover(x, y, w, h, propio, pieza) {
    var p = pieza && plan.get(pieza);
    var dx = 0, dy = 0;
    cfg.contenedores.forEach(function (d) {
      if (d === propio) { return; }
      var debajo = y >= d.y + d.height - 5 && x < d.x + d.width && x + w > d.x;
      var derecha = x >= d.x + d.width - 5;
      var g = apil.get(d);
      if (plegado(d) && debajo) { dy -= d.height - BARRA; }
      if (g && debajo) { dy += g.alto - d.height + g.extra; }
      else if (g && !p && derecha && y < d.y + g.alto && y + h > d.y) { dx -= d.width - g.ancho; }
      if (barraPlegada(d) && !der(d) && derecha && y + h > d.y) { dx -= d.width - PLIEGUE; }
    });
    if (hueco && hueco.v !== propio) {      // el mundo oculto: sube lo de debajo o se corre lo de la derecha
      var v = hueco.v;
      if (hueco.dy && y >= v.y + v.height - 5 && x < v.x + v.width && x + w > v.x) { dy += hueco.dy; }
      if (hueco.dx && x >= v.x + v.width - 5 && y < v.y + v.height && y + h > v.y) { dx += hueco.dx; }
    }
    if (p) { dx += p.dx; dy += p.dy; }
    return { dx: dx, dy: dy };
  }
  // Para cada marco de columnas apiladas: lo que tiene a su derecha (y a la altura de las columnas apiladas) y,
  // aun corrido a la izquierda, no cabe en la ventana, pasa debajo de él, a su izquierda, uno debajo de otro, en
  // el orden en que estaba (de arriba abajo, de izquierda a derecha). g.extra: lo que ocupan (lo de debajo del
  // marco baja eso más).
  function planDeApiladas(izq, ventana) {
    plan = new Map();
    var enMarco = new Set(), nota = notaInterfaz(), piezas = [];
    cfg.contenedores.forEach(function (c) {
      c.pestañas.forEach(function (q) { q.controles.forEach(function (k) { var w = porClave(k); if (w) { enMarco.add(w); } }); });
      piezas.push({ o: c, x: c.x, y: c.y, w: c.width, h: c.height });
    });
    widgets().forEach(function (w) { if (!enMarco.has(w) && w !== nota) { piezas.push({ o: w, x: w.x, y: w.y, w: w.width, h: w.height }); } });
    apil.forEach(function (g, d) {
      var corre = d.width - g.ancho, y = d.y + g.alto + HUECO;
      piezas.filter(function (q) {
        return q.o !== d && !plan.has(q.o) && q.x >= d.x + d.width - 5 && q.y < d.y + g.alto && q.y + q.h > d.y &&
          izq + q.x - corre + q.w > ventana - 4;
      }).sort(function (a, b) { return a.y - b.y || a.x - b.x; }).forEach(function (q) {
        plan.set(q.o, { dx: d.x - q.x, dy: y - q.y });
        y += q.h + HUECO;
      });
      g.extra = y - (d.y + g.alto + HUECO);
    });
  }
  var vistas = new Map();     // control → {oculto, dx, dy}: lo calcula pintar()

  // --- El mundo: oculto o sin dibujar --------------------------------------------------
  var vistaMundo = function () { return widgets().find(function (w) { return w.type === 'view'; }) || null; };
  var mundoOculto = function () { return !!(cfg.mundo && cfg.mundo.oculto) && !editando(); };
  var pausa = null;     // lo elegido en la página con el botón del mundo (null: lo del modelo, cfg.mundo.pausado)
  var pausado = function () { return pausa !== null ? pausa : !!(cfg.mundo && cfg.mundo.pausado); };
  // el hueco que deja el mundo oculto: {v, dx, dy}. Si todo lo que tiene debajo (y se solapa con él en horizontal)
  // cabe en su ancho, sube lo de debajo; si no, se corre a la izquierda lo de su derecha. Un mundo dentro de un
  // marco solo se oculta. Lo calcula pintar()
  var hueco = null;
  function huecoDelMundo() {
    hueco = null;
    var v = vistaMundo();
    if (!v || !mundoOculto()) { return; }
    var enMarco = new Set(), nota = notaInterfaz(), piezas = [];
    cfg.contenedores.forEach(function (c) {
      c.pestañas.forEach(function (q) { q.controles.forEach(function (k) { var w = porClave(k); if (w) { enMarco.add(w); } }); });
      piezas.push({ x: c.x, y: c.y, w: c.width, h: c.height });
    });
    if (enMarco.has(v)) { return; }
    widgets().forEach(function (w) { if (w !== v && w !== nota && !enMarco.has(w)) { piezas.push({ x: w.x, y: w.y, w: w.width, h: w.height }); } });
    var x1 = v.x + v.width, y1 = v.y + v.height;
    var debajo = piezas.filter(function (q) { return q.y >= y1 - 5 && q.x < x1 && q.x + q.w > v.x; });
    var derecha = piezas.filter(function (q) { return q.x >= x1 - 5 && q.y < y1 && q.y + q.h > v.y; });
    if (debajo.length && debajo.every(function (q) { return q.x >= v.x - 10 && q.x + q.w <= x1 + 10; })) {
      hueco = { v: v, dx: 0, dy: v.y - Math.min.apply(Math, debajo.map(function (q) { return q.y; })) };
    } else if (derecha.length) {
      // corrido, nada de lo de la derecha puede chocar con lo que se queda en su sitio (si no, solo se oculta)
      var dx = v.x - Math.min.apply(Math, derecha.map(function (q) { return q.x; }));
      var quietas = piezas.filter(function (q) { return derecha.indexOf(q) < 0; });
      var choca = derecha.some(function (q) {
        return quietas.some(function (o) { return q.x + dx < o.x + o.w && q.x + dx + q.w > o.x && q.y < o.y + o.h && q.y + q.h > o.y; });
      });
      if (!choca) { hueco = { v: v, dx: dx, dy: 0 }; }
    }
  }
  // el dibujo: se salta el repaint de NetLogo Web (el modelo se actualiza igual) si está pausado u oculto
  var repintar = null;
  function engancharDibujo() {
    var vc = session.widgetController.viewController;
    if (!vc || repintar) { return; }
    repintar = vc.repaint.bind(vc);
    vc.repaint = function () { if (!pausado() && !mundoOculto()) { repintar(); } };
  }
  function dibujarAhora() { if (repintar && !mundoOculto()) { try { repintar(); } catch (e) { } } }
  // el botón de la esquina del mundo (pausar / reanudar); NetLogo Web puede volver a pintar la vista: se repone
  function botonMundo() {
    var v = vistaMundo(), el = v && elementoDe(v);
    if (!el) { return; }
    var b = el.querySelector(':scope > .nlw-mundo-b'), p = pausado();
    el.classList.toggle('nlw-mundo-pausado', p);
    if (!b) {
      b = document.createElement('button'); b.className = 'nlw-mundo-b'; b.type = 'button';
      b.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
      b.addEventListener('click', function (ev) {
        ev.stopPropagation(); ev.preventDefault();
        pausa = !pausado(); botonMundo(); if (!pausa) { dibujarAhora(); }
      });
      el.appendChild(b);
    }
    if (b.dataset.p !== String(p)) {
      b.dataset.p = String(p);
      b.classList.toggle('si', p);
      b.title = p ? 'Reanudar el dibujo del mundo' : 'Pausar el dibujo del mundo (el modelo sigue)';
      b.innerHTML = p
        ? '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg><span>Dibujo en pausa</span>'
        : '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>';
    }
  }
  function seccionMundo() {
    var m = cfg.mundo || {};
    var int = function (acc, si, tip) { return '<button class="nlw-int ' + (si ? 'si' : '') + '" data-accion="' + acc + '" title="' + tip + '"></button>'; };
    return '<div class="nlw-fila"><span>Visible</span>' + int('mundo-ver', !m.oculto, 'Oculto: no se ve y lo de debajo (o lo de su derecha) ocupa su sitio') + '</div>' +
      '<div class="nlw-fila"><span>Dibujar al empezar</span>' + int('mundo-dibujar', !m.pausado, 'Apagado: el mundo no se dibuja (el modelo corre igual); el botón de su esquina lo reanuda') + '</div>' +
      '<div class="nlw-ayuda">Oculto, el mundo sigue en el modelo: se ve atenuado mientras editas. Con el dibujo en pausa, el ' +
      'mundo se queda quieto y atenuado, y las gráficas y los monitores siguen; el botón de su esquina lo pausa o lo reanuda. ' +
      'Para que el modelo vaya más deprisa, sube la velocidad.</div>';
  }
  function accionMundo(acc) {
    var m = cfg.mundo || {};
    if (acc === 'mundo-ver') { m.oculto = !m.oculto; }
    else if (acc === 'mundo-dibujar') { m.pausado = !m.pausado; pausa = null; }
    Object.keys(m).forEach(function (k) { if (!m[k]) { delete m[k]; } });
    if (Object.keys(m).length) { cfg.mundo = m; } else { delete cfg.mundo; }
    guardar(); pintar(); actualizar(); dibujarAhora();
  }
  var cajas = new Map();      // índice de una barra fija → dónde se ve {x, top, ancho, alto}

  // --- Columnas: los controles se colocan solos ----------------------------------
  var CAB = 36, HUECO = 10;   // alto de la fila de títulos; separación entre columnas y entre controles
  var cols = function (c) { return c.tipo === 'columnas'; };
  var cabecera = function (c) { return cols(c) ? CAB : barraH(c) ? 0 : BARRA; };
  var auto = function (c) { return cols(c) || barra(c); };     // los que colocan solos sus controles
  var anchoCol = function (c) { return Math.floor((c.width - HUECO * (c.pestañas.length + 1)) / c.pestañas.length); };
  function colocar(c) {
    if (barraH(c)) { colocarFila(c); return; }
    var a = anchoCol(c), fin = c.y + cabecera(c) + 60;
    c.pestañas.forEach(function (p, j) {
      var x = c.x + HUECO + j * (a + HUECO), y = c.y + cabecera(c) + HUECO;
      p.controles.map(porClave).filter(Boolean).forEach(function (w) {
        var ancho = w.type === 'view' ? w.width : a;   // la vista: su tamaño es el del mundo
        if (w.x !== x || w.y !== y || w.width !== ancho) { w.x = x; w.y = y; w.width = ancho; guardarPos(w); }
        y += w.height + HUECO;
      });
      fin = Math.max(fin, y);
    });
    ponerAlto(c, fin);
  }
  // una barra de herramientas: en fila, de izquierda a derecha; si uno no cabe, a la fila siguiente.
  // Cada control conserva su tamaño y se centra en el alto de su fila.
  function colocarFila(c) {
    var filas = [], fila = null, tope = c.x + c.width - HUECO;
    c.pestañas[0].controles.map(porClave).filter(Boolean).forEach(function (w) {
      if (!fila || (fila.l.length && fila.x + w.width > tope)) { fila = { l: [], x: c.x + HUECO, alto: 0 }; filas.push(fila); }
      fila.l.push([w, fila.x]); fila.x += w.width + HUECO; fila.alto = Math.max(fila.alto, w.height);
    });
    var y = c.y + HUECO;
    filas.forEach(function (f) {
      f.l.forEach(function (par) {
        var w = par[0], x = par[1], yy = y + Math.round((f.alto - w.height) / 2);
        if (w.x !== x || w.y !== yy) { w.x = x; w.y = yy; guardarPos(w); }
      });
      y += f.alto + HUECO;
    });
    ponerAlto(c, Math.max(y, c.y + 60));
  }
  function ponerAlto(c, fin) {
    var h0 = c.height;
    c.height = fin - c.y;
    if (h0 && h0 !== c.height) { empujar(c, c.y + h0, c.height - h0); }
  }
  // unas columnas apiladas: cada columna debajo de la anterior, con su título; dx, dy de cada una
  function geoApilada(c) {
    var a = anchoCol(c), arriba = 0, col = [];
    c.pestañas.forEach(function (p, j) {
      var h = CAB + HUECO;
      p.controles.map(porClave).filter(Boolean).forEach(function (w) { h += w.height + HUECO; });
      col.push({ dx: -j * (a + HUECO), dy: arriba, top: arriba });
      arriba += h;
    });
    return { alto: Math.max(arriba, CAB + 60), ancho: a + 2 * HUECO, col: col, extra: 0 };
  }
  // unas columnas han crecido (d > 0) o encogido: lo que tenían debajo y se solapa con ellas en horizontal
  // (controles sueltos y marcos con los suyos) baja o sube lo mismo, como en un documento
  // Al subir (d < 0), algo solo sube si no choca con lo que se queda quieto (p. ej. lo que hay debajo de una
  // vista que está al lado).
  function empujar(c, bajo0, d) {
    var solapa = function (x, w) { return x < c.x + c.width && x + w > c.x; };
    var nota = notaInterfaz(), suyos = function (c2) {
      var l = [];
      c2.pestañas.forEach(function (p) { p.controles.forEach(function (k) { var w = porClave(k); if (w) { l.push(w); } }); });
      return l;
    };
    // las piezas: cada marco con sus controles, y cada control suelto
    var enMarco = new Set(), piezas = [];
    cfg.contenedores.forEach(function (c2) {
      var l = suyos(c2);
      l.forEach(function (w) { enMarco.add(w); });
      if (c2 !== c) { piezas.push({ r: c2, marco: c2, l: l }); }
    });
    widgets().forEach(function (w) { if (!enMarco.has(w) && w !== nota) { piezas.push({ r: w, l: [w] }); } });
    var quietos = [{ x: c.x, y: c.y, width: c.width, height: c.height }];
    var mueven = piezas.filter(function (p) { return p.r.y >= bajo0 - 5 && solapa(p.r.x, p.r.width); });
    piezas.forEach(function (p) { if (mueven.indexOf(p) < 0) { quietos.push(p.r); } });
    var choca = function (a, dy) {
      return quietos.some(function (b) {
        return a.x < b.x + b.width && a.x + a.width > b.x && a.y + dy < b.y + b.height && a.y + dy + a.height > b.y;
      });
    };
    mueven.sort(function (a, b) { return a.r.y - b.r.y; }).forEach(function (p) {
      var alto = p.marco ? p.marco.height : p.r.height;
      var r = { x: p.r.x, y: p.r.y, width: p.r.width, height: alto };
      if (d < 0 && choca(r, d)) { quietos.push(r); return; }
      if (p.marco) { p.marco.y += d; }
      p.l.forEach(function (w) { w.y += d; guardarPos(w); });
      quietos.push({ x: r.x, y: r.y + d, width: r.width, height: r.height });
    });
  }
  // la columna de c en la que cae x (coordenadas del modelo)
  function columnaEn(c, x) {
    var j = Math.floor((x - c.x - HUECO / 2) / (anchoCol(c) + HUECO));
    return Math.max(0, Math.min(c.pestañas.length - 1, j));
  }
  // calc() de CSS para la columna j: así la cabecera sigue al marco mientras se cambia su ancho
  function cssCol(c, j) {
    var n = c.pestañas.length, col = '((100% - ' + (HUECO * (n + 1)) + 'px) / ' + n + ')';
    return 'left:calc(' + HUECO + 'px + ' + j + ' * (' + col + ' + ' + HUECO + 'px));width:calc' + col;
  }
  // el nombre estable de un control: el de editor.js (que distingue además dos controles con el mismo nombre)
  function clave(w) {
    if (window.nlwEditor && nlwEditor.clave) { return nlwEditor.clave(w); }
    var n = widgets().filter(function (o) { return o.type === w.type; }).indexOf(w);
    return w.type + ':' + (w.variable || (w.type !== 'textBox' && w.display) || w.source || ('#' + n));
  }
  function porClave(k) { return widgets().find(function (w) { return clave(w) === k; }) || null; }
  function elementoDe(w) {
    return document.querySelector('.netlogo-widget-container > [id$="-' + w.id + '"].netlogo-widget');
  }
  function notaInterfaz() {
    return widgets().find(function (w) {
      return w.type === 'textBox' && typeof w.display === 'string' && w.display.trim().indexOf(MARCA) === 0;
    }) || null;
  }
  function deLaNota() {
    var n = notaInterfaz();
    if (!n) { return null; }
    try { return JSON.parse(n.display.trim().slice(MARCA.length)); }
    catch (e) { console.warn('contenedores.js: la nota @interfaz no es JSON válido', e); return null; }
  }
  // lo guardado en el navegador solo vale si el modelo no ha cambiado desde entonces (huella de editor.js);
  // si no, manda la nota @interfaz del modelo nuevo
  var huella = function () { return window.nlwEditor && nlwEditor.huella ? nlwEditor.huella() : ''; };
  function leer() {
    var c = null, h = null;
    try { c = JSON.parse(localStorage.getItem(CLAVE)); h = localStorage.getItem(CLAVE + ':huella'); } catch (e) { }
    if (c && h !== huella()) {
      c = null;
      try { localStorage.removeItem(CLAVE); } catch (e) { }
      if (window.nlwEditor) { nlwEditor.aviso(nlwEditor.AVISO_MODELO); }
    }
    c = c || deLaNota() || { v: 1, contenedores: [] };
    c.contenedores = c.contenedores || [];
    return c;
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(cfg)); localStorage.setItem(CLAVE + ':huella', huella()); } catch (e) { }
  }
  function actualizar() { if (window.nlwEditor) { nlwEditor.actualizar(); } }
  function guardarPos(w) { if (window.nlwEditor) { nlwEditor.guardarPos(w); } }
  function quitarDeTodas(k) {
    cfg.contenedores.forEach(function (c) {
      c.pestañas.forEach(function (p) { p.controles = p.controles.filter(function (x) { return x !== k; }); });
    });
  }

  // --- Pintar los marcos y decidir qué se ve -----------------------------------
  function pintar() {
    lienzo = document.querySelector('.netlogo-widget-container');
    if (!lienzo) { return; }
    // los marcos se vuelven a crear; un desplegable empieza con el alto y el sitio que tenía, para que se
    // anime al plegarlo o desplegarlo
    var previos = {};
    lienzo.querySelectorAll(':scope > .nlw-cont').forEach(function (el) {
      if (el.classList.contains('nlw-desp') || el.classList.contains('nlw-bv')) {
        previos[el.dataset.c] = { top: el.style.top, height: el.style.height, left: el.style.left, width: el.style.width };
      }
      el.remove();
    });
    var ocultos = [], dentro = [];
    var nota = notaInterfaz();
    if (nota) { ocultos.push(nota); }
    var vm = vistaMundo();
    if (vm && mundoOculto()) { ocultos.push(vm); }
    document.documentElement.classList.toggle('nlw-mundo-oculto', !!(cfg.mundo && cfg.mundo.oculto));
    cfg.contenedores.forEach(function (c) { if (auto(c)) { colocar(c); } });
    // ¿qué columnas no caben en la ventana? (en modo edición, todas en su sitio)
    apil = new Map();
    // (un cajón fijado de paneles.js ocupa nlwReserva px a la derecha)
    var izq = lienzo.getBoundingClientRect().left, ventana = document.documentElement.clientWidth - Math.max(0, window.nlwReserva || 0);
    cfg.contenedores.forEach(function (c) {
      if (cols(c) && c.pestañas.length > 1 && !editando() && izq + c.x + c.width > ventana - 4) { apil.set(c, geoApilada(c)); }
    });
    planDeApiladas(izq, ventana);
    huecoDelMundo();
    var donde = new Map();     // control → {c, i, j}: en qué marco y en qué columna está
    cajas = new Map();
    cfg.contenedores.forEach(function (c, i) {
      if (c.activa == null || c.activa >= c.pestañas.length) { c.activa = 0; }
      c.pestañas.forEach(function (p, j) { p.controles.forEach(function (k) { var w = porClave(k); if (w) { donde.set(w, { c: c, i: i, j: j }); } }); });
      var el = document.createElement('div');
      var g = apil.get(c), m = mover(c.x, c.y, c.width, c.height, c, c);
      el.className = 'nlw-cont' + (desp(c) ? ' nlw-desp' : '') + (cols(c) ? ' nlw-cols' : '') + (g ? ' nlw-apilada' : '') +
        (barraH(c) ? ' nlw-bh' : '') + (barraV(c) ? ' nlw-bv' : '') + (der(c) ? ' nlw-der' : '') +
        ((desp(c) || barraV(c)) && c.abierto === false ? ' nlw-plegado' : '');
      el.dataset.c = i;
      var ancho = barraPlegada(c) ? PLIEGUE : g ? g.ancho : c.width, alto = plegado(c) ? BARRA : g ? g.alto : c.height;
      var x0 = c.x + m.dx + corrimiento(c);
      el.style.cssText = 'left:' + x0 + 'px;top:' + (c.y + m.dy) + 'px;width:' + ancho + 'px;height:' + alto + 'px';
      if (fija(c)) { cajas.set(i, { x: x0, top: c.y + m.dy, ancho: ancho, alto: alto }); }
      var borrar = '<button class="nlw-borrar" title="Quitar el marco (sus controles quedan sueltos)">Quitar marco</button>';
      if (barra(c)) {
        var pb = c.pestañas[0];
        var herr = '<div class="nlw-herr"><button class="nlw-fija' + (fija(c) ? ' si' : '') + '" title="Fija: al bajar por la ' +
          'página se queda arriba de la ventana">' + (fija(c) ? '✓ Fija' : 'No fija') + '</button>' +
          (barraV(c) ? '<button class="nlw-lado" title="' + (der(c) ? 'Se pliega hacia la derecha. Clic: hacia la izquierda' :
            'Se pliega hacia la izquierda. Clic: hacia la derecha') + '">' + (der(c) ? '⇥' : '⇤') + '</button>' +
            borrar.replace('>Quitar marco<', ' style="font-size:14px">×<') : borrar) + '</div>';
        el.innerHTML = (barraV(c) ? '<button class="nlw-dcab" data-p="0" title="' + (editando() ? 'Clic: plegar o desplegar al empezar. ' +
          'Doble clic: cambiar el nombre' : (c.abierto === false ? 'Desplegar' : 'Plegar')) + '">' +
          '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" ' +
          'stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>' +
          '<span class="nlw-dcab-t">' + escapa(pb.titulo) + '</span><span class="nlw-cuenta">' + pb.controles.length + '</span>' +
          '</button>' : '') +
          herr + '<div class="nlw-asa" title="Arrastrar: cambiar el ancho"></div>';
        lienzo.insertBefore(el, lienzo.firstChild);
        animar(el, previos[i]);
        pb.controles.forEach(function (k) { var w = porClave(k); if (w) { (barraPlegada(c) ? ocultos : dentro).push(w); } });
        return;
      }
      if (desp(c)) {
        var p0 = c.pestañas[0];
        el.innerHTML = '<button class="nlw-dcab" data-p="0" title="' + (editando() ? 'Clic: plegar o desplegar al empezar. ' +
          'Doble clic: cambiar el nombre' : (c.abierto === false ? 'Desplegar' : 'Plegar')) + '">' +
          '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" ' +
          'stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>' +
          '<span class="nlw-dcab-t">' + escapa(p0.titulo) + '</span><span class="nlw-cuenta">' + p0.controles.length + '</span>' +
          '<span class="nlw-estado">empieza plegado</span></button>' +
          '<div class="nlw-herr"><button class="nlw-borrar" title="Quitar el marco (sus controles quedan sueltos)">Quitar marco</button></div>' +
          '<div class="nlw-asa"></div>';
        lienzo.insertBefore(el, lienzo.firstChild);
        animar(el, previos[i]);
        p0.controles.forEach(function (k) { var w = porClave(k); if (w) { (plegado(c) ? ocultos : dentro).push(w); } });
        return;
      }
      if (cols(c)) {
        el.innerHTML = '<div class="nlw-cols-cab">' + c.pestañas.map(function (p, j) {
          return '<button class="nlw-col" data-p="' + j + '" style="' + (g ? 'left:' + HUECO + 'px;top:' + g.col[j].top +
            'px;width:' + anchoCol(c) + 'px' : cssCol(c, j)) + '" title="' +
            (editando() ? 'Doble clic: cambiar el nombre' : '') + '"><span class="nlw-col-t">' + escapa(p.titulo) + '</span>' +
            '<span class="nlw-cuenta">' + p.controles.length + '</span>' +
            '<span class="nlw-quitar" data-quitar="' + j + '" title="Quitar la columna">×</span></button>';
        }).join('') + '</div>' +
          (g ? [] : c.pestañas.slice(1)).map(function (p, j) {
            return '<div class="nlw-sep" style="' + cssCol(c, j + 1).replace(/width:[^;]*$/, '') + '"></div>';
          }).join('') +
          '<div class="nlw-herr"><button class="nlw-mas" title="Añadir una columna">+ Columna</button>' +
          '<button class="nlw-borrar" title="Quitar el marco (sus controles quedan sueltos)">Quitar marco</button></div>' +
          '<div class="nlw-asa" title="Arrastrar: cambiar el ancho"></div>';
        lienzo.insertBefore(el, lienzo.firstChild);
        c.pestañas.forEach(function (p) { p.controles.forEach(function (k) { var w = porClave(k); if (w) { dentro.push(w); } }); });
        return;
      }
      el.innerHTML = '<div class="nlw-barra">' + c.pestañas.map(function (p, j) {
        return '<button class="nlw-pest' + (j === c.activa ? ' si' : '') + '" data-p="' + j + '" title="' +
          (editando() ? 'Doble clic: cambiar el nombre' : '') + '">' + escapa(p.titulo) +
          '<span class="nlw-cuenta">' + p.controles.length + '</span>' +
          '<span class="nlw-quitar" data-quitar="' + j + '" title="Quitar la pestaña">×</span></button>';
      }).join('') + '</div>' +
        '<div class="nlw-herr"><button class="nlw-mas" title="Añadir una pestaña">+ Pestaña</button>' +
        '<button class="nlw-borrar" title="Quitar el marco (sus controles quedan sueltos)">Quitar marco</button></div>' +
        '<div class="nlw-asa"></div>';
      lienzo.insertBefore(el, lienzo.firstChild);   // debajo de los controles
      c.pestañas.forEach(function (p, j) {
        p.controles.forEach(function (k) {
          var w = porClave(k);
          if (!w) { return; }
          (j === c.activa ? dentro : ocultos).push(w);
        });
      });
    });
    var sel = function (lista) {      // el control nativo y, si tiene otro aspecto (aspectos.js), su capa
      return lista.map(function (w) {
        var e = elementoDe(w);
        return (e ? '#' + CSS.escape(e.id) + ',' : '') + '#nlw-aspecto-' + w.id;
      }).join(',');
    };
    var a = sel(ocultos), b = sel(dentro);
    // lo que se mueve a la vista (mover(), columnas apiladas) y lo que va en una barra fija: agrupado
    vistas = new Map();
    var grupos = {};
    widgets().forEach(function (w) {
      var d = donde.get(w), f = null;
      var oculto = ocultos.indexOf(w) >= 0, m = oculto ? { dx: 0, dy: 0 } : mover(w.x, w.y, w.width, w.height, null, d ? d.c : w);
      if (d && !oculto) {
        var g = apil.get(d.c);
        if (g) { m.dx += g.col[d.j].dx; m.dy += g.col[d.j].dy; }
        if (fija(d.c)) { f = d.i; }
      }
      vistas.set(w, { oculto: oculto, dx: m.dx, dy: m.dy });
      if (m.dx || m.dy || f !== null) { var k = m.dx + '|' + m.dy + '|' + f; (grupos[k] = grupos[k] || []).push(w); }
    });
    // capas de las barras fijas: la que se pega más arriba, encima (sus controles, uno más que su marco); la
    // cabecera fija (cabecera.js) va por encima de todas (z-index 40)
    var capa = {};
    Array.from(cajas.keys()).sort(function (x, y) { return cajas.get(x).top - cajas.get(y).top; })
      .forEach(function (i, n) { capa[i] = 30 - 2 * n; });
    hojaDinamica.textContent = (a ? a + '{display:none !important}' : '') +
      (b ? b + '{box-shadow:none !important}' : '') +
      Object.keys(grupos).map(function (k) {
        var v = k.split('|'), f = v[2] === 'null' ? null : v[2];
        return sel(grupos[k]) + '{translate:' + v[0] + 'px ' + (f === null ? v[1] + 'px}' :
          'calc(' + v[1] + 'px + var(--nlw-fija-' + f + ', 0px));transition:none;z-index:' + (capa[f] + 1) + '}');
      }).join('') +
      Array.from(cajas.keys()).map(function (i) {
        return '.nlw-cont[data-c="' + i + '"]{translate:0 var(--nlw-fija-' + i + ', 0px);z-index:' + capa[i] + '}';
      }).join('');
    pegar();
    botonMundo();
    // las gráficas que vuelven a verse se reajustan a su tamaño
    if (window.Highcharts) {
      setTimeout(function () { Highcharts.charts.forEach(function (g) { if (g && g.renderTo.offsetWidth) { g.reflow(); } }); });
    }
  }
  // un marco recién creado empieza con el sitio y el tamaño que tenía el anterior, para que se anime
  function animar(el, antes) {
    if (!antes || editando()) { return; }
    var props = ['top', 'height', 'left', 'width'], ahora = {};
    props.forEach(function (k) { ahora[k] = el.style[k]; });
    if (props.every(function (k) { return antes[k] === ahora[k]; })) { return; }
    props.forEach(function (k) { el.style[k] = antes[k]; });
    void el.offsetHeight;                        // que el navegador lo pinte antes de cambiarlo
    props.forEach(function (k) { el.style[k] = ahora[k]; });
  }
  function escapa(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // --- Barras fijas: al bajar por la página, pegadas arriba de la ventana ----------------
  // Cada barra fija se desplaza con translate (variable --nlw-fija-<i>, en su marco y en sus controles) lo
  // justo para no salirse por arriba, sin pasar del final del contenedor; si encima hay otra pegada que se
  // solapa en horizontal, debajo de ella; y debajo de la cabecera, si es fija (cabecera.js). En modo edición,
  // todas en su sitio.
  function pegar() {
    if (!lienzo) { return; }
    var r = lienzo.getBoundingClientRect(), raiz = document.documentElement.style, ocupado = [];
    Array.from(cajas.keys()).sort(function (a, b) { return cajas.get(a).top - cajas.get(b).top; }).forEach(function (i) {
      var k = cajas.get(i), off = 0;
      if (!editando()) {
        var margen = 8;
        if (window.nlwCabecera && nlwCabecera.abajo) { margen = Math.max(margen, nlwCabecera.abajo() + 8); }   // debajo de la cabecera fija
        ocupado.forEach(function (o) { if (k.x < o.x1 && k.x + k.ancho > o.x0) { margen = Math.max(margen, o.abajo + 8); } });
        off = Math.max(0, Math.min(margen - (r.top + k.top), r.height - k.top - k.alto));
      }
      raiz.setProperty('--nlw-fija-' + i, off + 'px');
      var el = lienzo.querySelector(':scope > .nlw-cont[data-c="' + i + '"]');
      if (el) { el.classList.toggle('nlw-pegada', off > 0); }
      ocupado.push({ x0: k.x, x1: k.x + k.ancho, abajo: r.top + k.top + off + k.alto });
    });
  }

  // --- Clics en los marcos -----------------------------------------------------
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('.nlw-cont');
    if (!el || ev.target.closest('.nlw-renombrar')) { return; }
    var c = cfg.contenedores[+el.dataset.c], t = ev.target;
    if ((desp(c) || barraV(c)) && t.closest('.nlw-dcab')) {
      // un clic pliega o despliega; dos seguidos (en modo edición), cambiar el nombre (y deshacer el primero)
      var ahora0 = Date.now();
      var doble0 = ultimoClic && ultimoClic.c === c && ahora0 - ultimoClic.t < 450;
      ultimoClic = { c: c, p: 0, t: ahora0 };
      c.abierto = c.abierto === false;
      if (doble0 && editando()) { ultimoClic = null; guardar(); pintar(); actualizar(); renombrar(c, 0); return; }
    } else if (t.closest('.nlw-quitar') && editando()) {
      var j = +t.closest('.nlw-quitar').dataset.quitar;
      c.pestañas.splice(j, 1);
      if (!c.pestañas.length) { cfg.contenedores.splice(+el.dataset.c, 1); }
      else if (c.activa >= c.pestañas.length) { c.activa = c.pestañas.length - 1; }
    } else if (t.closest('.nlw-col')) {
      var j3 = +t.closest('.nlw-col').dataset.p, ahora3 = Date.now();
      var doble3 = ultimoClic && ultimoClic.c === c && ultimoClic.p === j3 && ahora3 - ultimoClic.t < 450;
      ultimoClic = { c: c, p: j3, t: ahora3 };
      if (doble3 && editando()) { ultimoClic = null; renombrar(c, j3); }
      return;
    } else if (t.closest('.nlw-pest')) {
      // dos clics seguidos en la misma pestaña (en modo edición): cambiar el nombre. No vale el evento
      // dblclick: el primer clic vuelve a pintar la barra y el segundo cae en otro elemento.
      var j2 = +t.closest('.nlw-pest').dataset.p, ahora = Date.now();
      var doble = ultimoClic && ultimoClic.c === c && ultimoClic.p === j2 && ahora - ultimoClic.t < 450;
      ultimoClic = { c: c, p: j2, t: ahora };
      if (doble && editando()) { ultimoClic = null; renombrar(c, j2); return; }
      if (c.activa === j2) { return; }            // ya abierta: nada que pintar
      c.activa = j2;
    } else if (t.closest('.nlw-mas')) {
      c.pestañas.push({ titulo: (cols(c) ? 'Columna ' : 'Pestaña ') + (c.pestañas.length + 1), controles: [] });
      c.activa = c.pestañas.length - 1;
    } else if (t.closest('.nlw-lado')) {
      c.lado = der(c) ? 'izquierda' : 'derecha';
    } else if (t.closest('.nlw-fija')) {
      c.fija = c.fija === false;
    } else if (t.closest('.nlw-borrar')) {
      if (!confirm('¿Quitar este contenedor? Sus controles quedan sueltos, todos a la vista.')) { return; }
      cfg.contenedores.splice(+el.dataset.c, 1);
    } else { return; }
    guardar(); pintar(); actualizar();
  });
  var ultimoClic = null;
  // el nombre de la pestaña, en su sitio: Intro o salir del campo guarda; Esc deja el que había
  function renombrar(c, j) {
    var i = cfg.contenedores.indexOf(c);
    var b = document.querySelector('.nlw-cont[data-c="' + i + '"] [data-p="' + j + '"]');
    if (!b) { return; }
    var campo = document.createElement('input');
    campo.className = 'nlw-renombrar';
    campo.value = c.pestañas[j].titulo;
    campo.style.width = Math.max(70, b.offsetWidth) + 'px';
    if (b.classList.contains('nlw-col')) { campo.style.cssText = 'position:absolute;top:5px;left:' + b.offsetLeft + 'px;width:' + b.offsetWidth + 'px'; }
    b.replaceWith(campo);
    campo.focus(); campo.select();
    var hecho = false;
    function terminar(guarda) {
      if (hecho) { return; }
      hecho = true;
      var v = campo.value.trim();
      if (guarda && v) { c.pestañas[j].titulo = v; guardar(); }
      pintar();
    }
    campo.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Enter') { terminar(true); } else if (ev.key === 'Escape') { terminar(false); }
    });
    campo.addEventListener('blur', function () { terminar(true); });
  }

  // --- Mover y redimensionar un marco (en modo edición) ---------------------------
  document.addEventListener('pointerdown', function (ev) {
    var el = ev.target.closest('.nlw-cont');
    if (!el || !editando() || ev.target.closest('button, input')) { return; }
    ev.preventDefault();
    var c = cfg.contenedores[+el.dataset.c];
    var suyos = [];
    c.pestañas.forEach(function (p) { p.controles.forEach(function (k) { var w = porClave(k); if (w) { suyos.push([w, w.x, w.y]); } }); });
    arrastre = { c: c, el: el, redim: !!ev.target.closest('.nlw-asa'), x0: ev.clientX, y0: ev.clientY,
                 p: { x: c.x, y: c.y, width: c.width, height: c.height }, suyos: suyos };
  });
  document.addEventListener('pointermove', function (ev) {
    // al arrastrar un control sobre el nombre de una pestaña, que se note
    if (editando() && ev.buttons === 1 && !arrastre) {
      document.querySelectorAll('.nlw-pest, .nlw-dcab, .nlw-col').forEach(function (b) {
        var r = b.getBoundingClientRect();
        b.classList.toggle('nlw-sobre', ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom);
      });
    }
    if (!arrastre) { return; }
    var dx = redondea(ev.clientX - arrastre.x0), dy = redondea(ev.clientY - arrastre.y0), c = arrastre.c, p = arrastre.p;
    if (arrastre.redim && auto(c)) {
      c.width = Math.max(cols(c) ? 120 * c.pestañas.length : 160, p.width + dx);
      colocar(c);
      arrastre.el.style.width = c.width + 'px'; arrastre.el.style.height = c.height + 'px';
      if (window.Highcharts) { Highcharts.charts.forEach(function (g) { if (g && g.renderTo.offsetWidth) { g.reflow(); } }); }
    } else if (arrastre.redim) {
      c.width = Math.max(160, p.width + dx); c.height = Math.max(BARRA + 40, p.height + dy);
      arrastre.el.style.width = c.width + 'px'; arrastre.el.style.height = c.height + 'px';
    } else {
      dx = Math.max(-p.x, dx); dy = Math.max(-p.y, dy);
      c.x = p.x + dx; c.y = p.y + dy;
      arrastre.el.style.left = c.x + 'px'; arrastre.el.style.top = c.y + 'px';
      arrastre.suyos.forEach(function (s) { s[0].x = s[1] + dx; s[0].y = s[2] + dy; });
    }
    actualizar();
  });
  document.addEventListener('pointerup', function () {
    document.querySelectorAll('.nlw-sobre').forEach(function (b) { b.classList.remove('nlw-sobre'); });
    if (!arrastre) { return; }
    arrastre.suyos.forEach(function (s) { guardarPos(s[0]); });
    arrastre = null;
    guardar(); pintar(); actualizar();
  });

  // --- Lo que usa editor.js -------------------------------------------------------
  window.nlwContenedores = {
    // un control soltado: a la pestaña sobre cuyo nombre está el puntero, o a la activa del marco
    // donde ha caído su centro; si no, queda suelto
    soltado: function (w, ev) {
      if (notaInterfaz() === w) { return; }
      var k = clave(w);
      quitarDeTodas(k);
      var destino = null;
      document.querySelectorAll('.nlw-pest, .nlw-dcab, .nlw-col').forEach(function (b) {
        var r = b.getBoundingClientRect();
        if (ev && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
          destino = [cfg.contenedores[+b.closest('.nlw-cont').dataset.c], +b.dataset.p, true];
        }
      });
      if (!destino) {
        var cx = w.x + w.width / 2, cy = w.y + w.height / 2;
        cfg.contenedores.forEach(function (c) {
          if (cx > c.x && cx < c.x + c.width && cy > c.y + cabecera(c) && cy < c.y + c.height) {
            destino = [c, cols(c) ? columnaEn(c, cx) : barra(c) ? 0 : c.activa, false];
          }
        });
      }
      if (destino) {
        var c = destino[0], pest = c.pestañas[destino[1]];
        if (auto(c)) {
          // delante del primero que va después: en una columna, el primero cuyo centro queda por debajo del
          // suyo; en una barra de herramientas, el primero de una fila de más abajo o, en su fila, más a la
          // derecha. Soltado en la cabecera: al final.
          var cx0 = w.x + w.width / 2, cy0 = w.y + w.height / 2, pos = pest.controles.length;
          if (!destino[2]) {
            pest.controles.some(function (k2, n) {
              var o = porClave(k2);
              if (!o) { return false; }
              var ox = o.x + o.width / 2, oy = o.y + o.height / 2;
              if (barraH(c) ? oy > cy0 + 20 || (Math.abs(oy - cy0) <= 20 && ox > cx0) : oy > cy0) { pos = n; return true; }
              return false;
            });
          }
          pest.controles.splice(pos, 0, k);
          guardar(); pintar(); actualizar();     // pintar() la coloca
          return;
        }
        if (destino[2]) {   // soltado sobre el nombre: dentro del marco, debajo del último control de esa pestaña
          var abajo = pest.controles.map(porClave).filter(Boolean)
            .reduce(function (m, o) { return Math.max(m, o.y + o.height); }, c.y + BARRA);
          w.x = c.x + REJILLA; w.y = Math.ceil((abajo + REJILLA) / REJILLA) * REJILLA;
          if (w.y + w.height + REJILLA > c.y + c.height) { c.height = redondea(w.y + w.height + REJILLA - c.y); }   // el marco crece
          guardarPos(w);
        }
        pest.controles.push(k);
        c.activa = destino[1];
      }
      guardar(); pintar(); actualizar();
    },
    excluido: function (w) { return notaInterfaz() === w; },
    extension: function () {      // lo que ocupan los marcos tal como se ven (plegados, apilados, corridos)
      return cfg.contenedores.reduce(function (m, c) {
        var d = mover(c.x, c.y, c.width, c.height, c, c), g = apil.get(c);
        var ancho = barraPlegada(c) ? PLIEGUE : g ? g.ancho : c.width, alto = plegado(c) ? BARRA : g ? g.alto : c.height;
        return { width: Math.max(m.width, c.x + d.dx + corrimiento(c) + ancho), height: Math.max(m.height, c.y + d.dy + alto) };
      }, { width: 0, height: 0 });
    },
    // cómo se ve un control: oculto (pestaña cerrada, desplegable o barra plegados) o cuánto se ha movido
    vista: function (w) { return vistas.get(w) || { oculto: false, dx: 0, dy: 0 }; },
    nota: function () {
      var hay = cfg.contenedores.length || Object.keys(cfg.aspectos || {}).length || cfg.cabecera ||
        Object.keys(cfg.estilo || {}).length || Object.keys(cfg.controles || {}).length || cfg.cajones || cfg.publicar || cfg.mundo || notaInterfaz();
      return hay ? MARCA + '\n' + JSON.stringify(cfg) : null;
    },
    config: function () { return cfg; },      // aspectos.js guarda aquí cfg.aspectos; editor.js, cfg.estilo
    listo: function () { return cargado; },   // ya se ha leído lo guardado (antes, config() es una vacía)
    guardar: function () { guardar(); },
    refrescar: function () { pintar(); actualizar(); },   // tras cambiar config() desde fuera (nuevos.js)
    añadir: function (tipo) {
      var e = this.extension(), ws = widgets();
      var abajo = Math.max(e.height, Math.max.apply(Math, ws.filter(function (w) { return notaInterfaz() !== w; })
        .map(function (w) { return w.y + w.height; })));
      if (tipo === 'barra-h' || tipo === 'barra-v') {
        cfg.contenedores.push(tipo === 'barra-h'
          ? { tipo: 'barra', orientacion: 'horizontal', fija: true, x: 20, y: redondea(abajo + 50), width: 640, height: 60,
              pestañas: [{ titulo: 'Barra de herramientas', controles: [] }] }
          : { tipo: 'barra', orientacion: 'vertical', fija: true, abierto: true, x: 20, y: redondea(abajo + 50), width: 240,
              height: 200, pestañas: [{ titulo: 'Barra lateral', controles: [] }] });
        guardar(); pintar(); actualizar();
        return;
      }
      if (tipo === 'columnas') {
        cfg.contenedores.push({ tipo: 'columnas', x: 20, y: redondea(abajo + 50), width: 640, height: 200,
                                pestañas: [{ titulo: 'Columna 1', controles: [] }, { titulo: 'Columna 2', controles: [] }] });
        guardar(); pintar(); actualizar();
        return;
      }
      cfg.contenedores.push(tipo === 'desplegable'
        ? { tipo: 'desplegable', x: 20, y: redondea(abajo + 50), width: 360, height: 200, abierto: true,
            pestañas: [{ titulo: 'Desplegable', controles: [] }] }
        : { tipo: 'pestañas', x: 20, y: redondea(abajo + 50), width: 360, height: 300, activa: 0,
            pestañas: [{ titulo: 'Pestaña 1', controles: [] }] });
      guardar(); pintar(); actualizar();
    },
    restablecer: function () {
      try { localStorage.removeItem(CLAVE); } catch (e) { }
      cfg = leer(); pausa = null; pintar(); actualizar(); aspecto(); dibujarAhora();
    },
    // el mundo (panel «Mundo» de editor.js): oculto o con el dibujo en pausa
    seccionMundo: seccionMundo,
    accionMundo: accionMundo,
    mundo: function () { return { oculto: mundoOculto(), pausado: pausado(), hueco: hueco ? { dx: hueco.dx, dy: hueco.dy } : null }; },
    pausar: function (si) { pausa = si === null ? null : !!si; botonMundo(); if (!pausado()) { dibujarAhora(); } }
  };
  // (los ajustes de cada control, cfg.controles, los aplica editor.js en aplicarAspecto)
  // el aspecto (editor.js) también va en la configuración: al leerla, se vuelve a aplicar
  function aspecto() { if (window.nlwEditor && nlwEditor.aplicarAspecto) { nlwEditor.aplicarAspecto(); } }

  // --- Estilo ------------------------------------------------------------------------
  var estilo = document.createElement('style');
  estilo.textContent = [
    '.nlw-cont{position:absolute;box-sizing:border-box;background:var(--pro-panel);border:1px solid var(--pro-borde);',
    ' border-radius:calc(var(--pro-radio) + 2px);box-shadow:var(--pro-sombra)}',
    '.nlw-barra{display:flex;align-items:flex-end;gap:2px;height:' + BARRA + 'px;padding:0 8px;box-sizing:border-box;',
    ' border-bottom:1px solid var(--pro-borde)}',
    '.nlw-pest{position:relative;display:flex;align-items:center;gap:6px;border:0;background:none;padding:0 10px;height:' + (BARRA - 1) + 'px;',
    ' margin-bottom:-1px;font:600 calc(12.5px * var(--pro-escala, 1)) var(--pro-letra);color:var(--pro-texto-3);cursor:pointer;border-bottom:2px solid transparent;',
    ' white-space:nowrap;transition:color .12s,border-color .12s}',
    '.nlw-pest:hover{color:var(--pro-texto)}',
    '.nlw-pest.si{color:var(--pro-texto);border-bottom-color:var(--pro-acento)}',
    '.nlw-cuenta{display:none;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;border-radius:8px;background:var(--pro-campo-2);',
    ' color:var(--pro-texto-3);font-size:10px;line-height:16px;text-align:center}',
    '.nlw-quitar,.nlw-herr,.nlw-asa{display:none}',
    // en modo edición
    '.nlw-editando .nlw-cont{outline:1.5px dashed var(--pro-acento);outline-offset:2px;cursor:move}',
    '.nlw-editando .nlw-cuenta{display:inline-block}',
    '.nlw-editando .nlw-quitar{display:inline-block;color:var(--pro-texto-3);font-size:14px;line-height:1;padding:0 2px;border-radius:3px}',
    '.nlw-editando .nlw-quitar:hover{color:var(--pro-activo);background:var(--pro-campo-2)}',
    // barra de herramientas del marco, encima de él
    '.nlw-editando .nlw-herr{display:flex;gap:6px;position:absolute;right:0;top:-32px}',
    '.nlw-herr button{height:24px;padding:0 9px;border:1px solid var(--pro-borde-fuerte);border-radius:6px;background:var(--pro-panel);',
    ' color:var(--pro-texto-2);font:600 11.5px var(--pro-letra);cursor:pointer;box-shadow:var(--pro-sombra)}',
    '.nlw-herr button:hover{color:var(--pro-texto);background:var(--pro-hover)}',
    '.nlw-herr .nlw-borrar:hover{color:var(--pro-activo)}',
    '.nlw-editando .nlw-pest{padding:0 7px;gap:4px}',
    '.nlw-editando .nlw-asa{display:block;position:absolute;right:3px;bottom:3px;width:10px;height:10px;cursor:nwse-resize;',
    ' border-right:2px solid var(--pro-acento);border-bottom:2px solid var(--pro-acento)}',
    '.nlw-renombrar{align-self:center;height:26px;margin:0 2px 6px;padding:0 8px;box-sizing:border-box;border:1px solid var(--pro-acento);',
    ' border-radius:6px;outline:none;box-shadow:0 0 0 3px var(--pro-foco);background:var(--pro-campo);color:var(--pro-texto);',
    ' font:600 calc(12.5px * var(--pro-escala, 1)) var(--pro-letra)}',
    '.nlw-pest.nlw-sobre{background:var(--pro-acento-suave);color:var(--pro-texto);border-radius:6px 6px 0 0}',
    // desplegables
    '.nlw-desp{transition:top .2s ease,height .2s ease}',
    '.netlogo-widget-container > .netlogo-widget{transition:translate .2s ease}',
    '.nlw-editando .nlw-desp,.nlw-editando .netlogo-widget-container > .netlogo-widget{transition:none}',
    '.nlw-dcab{display:flex;align-items:center;gap:8px;width:100%;height:' + BARRA + 'px;margin:0;padding:0 14px 0 12px;box-sizing:border-box;',
    ' border:0;border-bottom:1px solid var(--pro-borde);border-radius:calc(var(--pro-radio) + 1px) calc(var(--pro-radio) + 1px) 0 0;',
    ' background:none;font:600 calc(13px * var(--pro-escala, 1)) var(--pro-letra);color:var(--pro-texto);text-align:left;justify-content:flex-start;cursor:pointer}',
    '.nlw-dcab:hover{background:var(--pro-hover)}',
    '.nlw-dcab svg{flex:none;color:var(--pro-texto-3);transition:transform .2s ease}',
    '.nlw-plegado .nlw-dcab svg{transform:rotate(-90deg)}',
    'html:not(.nlw-editando) .nlw-plegado .nlw-dcab{border-bottom-color:transparent;border-radius:calc(var(--pro-radio) + 1px)}',
    '.nlw-dcab-t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.nlw-estado{display:none;margin-left:auto;font-weight:500;font-size:calc(11px * var(--pro-escala, 1));color:var(--pro-texto-3)}',
    '.nlw-editando .nlw-plegado .nlw-estado{display:inline}',
    '.nlw-dcab.nlw-sobre{background:var(--pro-acento-suave)}',
    '.nlw-desp .nlw-renombrar{margin:7px 8px}',
    // «Quitar marco», dentro de la cabecera (encima, lo taparía el desplegable de arriba)
    '.nlw-editando .nlw-desp .nlw-herr{top:8px;right:10px}',
    '.nlw-desp .nlw-herr button{box-shadow:none}',
    // columnas
    '.nlw-cols-cab{position:relative;height:' + CAB + 'px;border-bottom:1px solid var(--pro-borde)}',
    '.nlw-col{position:absolute;top:0;display:flex;align-items:center;gap:5px;height:' + CAB + 'px;padding:0 4px 0 13px;box-sizing:border-box;',
    ' border:0;background:none;font:700 calc(10.5px * var(--pro-escala, 1)) var(--pro-letra);letter-spacing:.07em;text-transform:uppercase;',
    ' color:var(--pro-texto-3);text-align:left;cursor:default}',
    '.nlw-col-t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.nlw-editando .nlw-col{cursor:text}',
    '.nlw-col.nlw-sobre{background:var(--pro-acento-suave);color:var(--pro-texto);border-radius:6px}',
    '.nlw-sep{position:absolute;top:' + (CAB + 10) + 'px;bottom:10px;width:0;margin-left:-' + (HUECO / 2) + 'px;',
    ' border-left:1px solid var(--pro-borde)}',
    '.nlw-editando .nlw-cols .nlw-asa{cursor:ew-resize}',
    '.nlw-editando .nlw-dcab{padding-right:112px}',
    // columnas apiladas: un título encima de cada columna
    '.nlw-apilada .nlw-cols-cab{border-bottom:0}',
    '.nlw-apilada .nlw-col{border-bottom:1px solid var(--pro-borde);padding-left:3px}',
    // barras
    '.nlw-editando .nlw-bh .nlw-asa,.nlw-editando .nlw-bv .nlw-asa{cursor:ew-resize}',
    '.nlw-pegada{box-shadow:0 8px 24px -6px rgba(15,23,42,.25)}',
    '.nlw-herr .nlw-fija.si{color:var(--pro-acento)}',
    '.nlw-bv .nlw-dcab svg{transform:rotate(90deg)}',
    '.nlw-bv.nlw-plegado .nlw-dcab svg{transform:rotate(-90deg)}',
    'html:not(.nlw-editando) .nlw-bv.nlw-plegado .nlw-dcab{height:100%;flex-direction:column;justify-content:flex-start;',
    ' gap:10px;padding:12px 0;border-radius:calc(var(--pro-radio) + 1px)}',
    'html:not(.nlw-editando) .nlw-bv.nlw-plegado .nlw-dcab-t{writing-mode:vertical-rl}',
    '.nlw-bv{transition:width .2s ease,left .2s ease}',
    // plegada hacia la derecha: la flecha, al revés
    '.nlw-bv.nlw-der .nlw-dcab svg{transform:rotate(-90deg)}',
    '.nlw-bv.nlw-der.nlw-plegado .nlw-dcab svg{transform:rotate(90deg)}',
    '.nlw-herr .nlw-lado{padding:0 7px;font-size:13px}',
    '.nlw-editando .nlw-bv{transition:none}',
    '.nlw-editando .nlw-bv .nlw-herr{top:8px;right:10px}',
    '.nlw-bv .nlw-herr button{box-shadow:none}',
    '.nlw-editando .nlw-bv .nlw-dcab{padding-right:128px}',
    '.nlw-bv .nlw-dcab .nlw-cuenta{display:none !important}',
    '.nlw-bv .nlw-renombrar{margin:7px 8px}',
    // el mundo: oculto (en modo edición, atenuado) y el botón de pausar el dibujo
    '.nlw-editando.nlw-mundo-oculto .netlogo-view-container{opacity:.4;outline:2px dashed var(--pro-texto-3);outline-offset:-2px}',
    '.nlw-editando.nlw-mundo-oculto .netlogo-view-container::before{content:"Oculto al usar la página";position:absolute;left:50%;top:50%;',
    ' translate:-50% -50%;z-index:2;padding:6px 12px;border-radius:6px;background:var(--pro-panel);color:var(--pro-texto);',
    ' font:600 13px var(--pro-letra);white-space:nowrap}',
    '.nlw-mundo-b{position:absolute;top:8px;right:8px;z-index:3;display:flex;align-items:center;gap:6px;height:28px;min-width:28px;',
    ' padding:0 7px;box-sizing:border-box;border:0;border-radius:14px;background:rgba(15,23,42,.6);color:#fff;cursor:pointer;',
    ' font:600 calc(12px * var(--pro-escala, 1)) var(--pro-letra);opacity:0;transition:opacity .15s}',
    '.netlogo-view-container:hover .nlw-mundo-b,.nlw-mundo-b:focus-visible,.nlw-mundo-b.si{opacity:1}',
    '.nlw-mundo-b.si{padding:0 11px 0 9px;background:var(--pro-acento)}',
    '.nlw-mundo-b:hover{background:rgba(15,23,42,.8)}.nlw-mundo-b.si:hover{filter:brightness(1.1);background:var(--pro-acento)}',
    '.nlw-mundo-pausado canvas{filter:grayscale(.7);opacity:.55;transition:opacity .2s,filter .2s}',
    '.nlw-editando .nlw-mundo-b{display:none}',
    'html.nlw-editando .nlw-mundo-pausado canvas{filter:none;opacity:1}'
  ].join('\n');
  document.head.appendChild(estilo);
  hojaDinamica = document.createElement('style');
  document.head.appendChild(hojaDinamica);

  // --- Arranque ------------------------------------------------------------------------
  var intentos = 0;
  var t = setInterval(function () {
    var wc = window.session && session.widgetController;
    if (wc && wc.ractive && document.querySelector('.netlogo-widget-container > .netlogo-widget')) {
      clearInterval(t);
      cfg = leer(); cargado = true;
      engancharDibujo();
      pintar(); actualizar(); aspecto();
      setInterval(botonMundo, 500);
      // si NetLogo Web vuelve a pintar el contenedor y se lleva los marcos, se ponen otra vez
      new MutationObserver(function () {
        if (cfg.contenedores.length && !document.querySelector('.netlogo-widget-container > .nlw-cont')) { pintar(); }
      }).observe(document.querySelector('.netlogo-widget-container').parentNode, { childList: true, subtree: true });
      // al entrar o salir del modo edición, los desplegables plegados cambian (allí se ven desplegados)
      var antes = editando();
      new MutationObserver(function () {
        if (editando() !== antes) {
          antes = editando();
          if (cfg.contenedores.some(function (c) { return desp(c) || auto(c); }) || (cfg.mundo && cfg.mundo.oculto)) { pintar(); actualizar(); }
          dibujarAhora();
        }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      // las barras fijas siguen a la ventana; si la ventana cambia de ancho, unas columnas pueden apilarse
      document.addEventListener('scroll', pegar, { capture: true, passive: true });
      var plazo = null;
      window.addEventListener('resize', function () {
        cancelAnimationFrame(plazo);
        plazo = requestAnimationFrame(function () {
          if (cfg.contenedores.some(cols)) { pintar(); actualizar(); } else { pegar(); }
        });
      });
    } else if (++intentos > 300) { clearInterval(t); }
  }, 100);
})();
