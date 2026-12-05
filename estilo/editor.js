// Personalizar la interfaz desde la propia página: mover y redimensionar los controles y cambiar el
// aspecto (claro/oscuro, acento, esquinas, letra y su tamaño, densidad, sombras, paleta del mundo y, en «Más opciones», colores de
// fondo, paneles y texto, cabecera, botones, bordes, rótulos y gráficas). Todo se guarda en el navegador
// (localStorage), por modelo; el aspecto, con contenedores.js, en su configuración (cfg.estilo): así va
// también en la nota @interfaz del .nlogox. Se puede descargar y cargar como .json (con el logotipo de la
// cabecera), para llevarlo a otro modelo.
// AJUSTES DE CADA CONTROL («Control elegido», en modo edición): su acento, su fondo (con texto claro si es oscuro),
// su tamaño de letra, sin marco, oculto; una SALIDA, además, con Markdown (su texto se ve interpretado, como en una
// nota con markdown="true", y se actualiza con cada output-print). Van en cfg.controles (o guardado.controles sin contenedores.js), por el
// nombre estable del control; se aplican con una hoja generada que vuelve a declarar en el control las variables
// del tema (las de :root se resuelven en :root: cambiar --pro-acento en el control no cambiaría --color-widget-button).
// Va con el tema profesional, DESPUÉS de los demás scripts:
//   --css estilo/pro.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/mundo.js --js estilo/editor.js
//
// Cómo mueve los controles: cada control de NetLogo Web es un componente de Ractive cuya posición sale
// del objeto `widget` (x, y, width, height: lo mismo que guarda el .nlogox). Se cambia ese objeto y se
// llama a ractive.update(); NetLogo Web lo vuelve a pintar en su sitio (el contenedor lo agranda ajustarContenedor).
// Mientras se edita, los clics no llegan a los controles (se paran en la fase de captura).
(function () {
  var codigo = document.getElementById('nlogo-code');
  // abrir.js (la página para abrir modelos) pone window.nlwClaveModelo: lo guardado va con su sesión, no con el nombre
  var CLAVE = 'nlw-estilo:' + (window.nlwClaveModelo || (codigo && codigo.getAttribute('data-filename')) || location.pathname);
  var REJILLA = 10, ESQUINA = 14;
  var guardado = leer();
  var ractive = null, original = {}, editando = false, arrastre = null, elegido = null, masAbierto = false;

  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) { } }
  guardado.pos = guardado.pos || {};
  guardado.aspecto = guardado.aspecto || {};

  // --- Aspecto ----------------------------------------------------------------
  var OSCURO = {
    '--pro-fondo': '#0b0f17', '--pro-panel': '#141a24', '--pro-borde': '#232c3b', '--pro-borde-fuerte': '#334155',
    '--pro-texto': '#e5e7eb', '--pro-texto-2': '#a8b3c5', '--pro-texto-3': '#7d889c', '--pro-campo': '#0f141d',
    '--pro-campo-2': '#1c2431', '--pro-hover': '#1a2230', '--pro-pista': '#2a3444', '--pro-rejilla': '#1f2733',
    '--pro-apagado': '#3a4556', '--pro-oscuro': '#070a10', '--color-widget-button-disabled-text': '#5f6b7e',
    '--pro-sombra': '0 1px 2px rgba(0, 0, 0, .4)'
  };
  var LETRAS = {
    sistema: '"Segoe UI", Inter, system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
    serif: 'Charter, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
    mono: '"Cascadia Mono", "JetBrains Mono", Consolas, Menlo, monospace',
    // la del libro (md/newsmag2.css del códice): Palatino en el texto y "Playfair Display" en los títulos
    codice: 'Palatino, "Palatino Linotype", "Book Antiqua", Georgia, "Times New Roman", serif'
  };
  // la letra de los títulos (cabecera): solo la del códice es distinta; Playfair Display se pide a Google Fonts, como
  // hace el libro (sin conexión, queda la de reserva)
  var TITULOS = { codice: '"Playfair Display", ' + LETRAS.codice };
  function letraTitulos(k) {
    if (TITULOS[k] && !document.getElementById('nlw-letra-titulos')) {
      var l = document.createElement('link');
      l.id = 'nlw-letra-titulos'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&display=swap';
      document.head.appendChild(l);
    }
    document.documentElement.style.setProperty('--pro-letra-titulos', TITULOS[k] || 'var(--pro-letra)');
  }
  var ACENTOS = ['#2563eb', '#7c3aed', '#0d9488', '#16a34a', '#ea580c', '#e11d48', '#475569'];
  var PALETAS = {
    pro: window.PALETA_MUNDO ? JSON.parse(JSON.stringify(window.PALETA_MUNDO)) : {},
    codice: { 0: [251, 248, 241], 15: [176, 65, 46], 105: [29, 58, 95], 55: [74, 124, 89], 45: [214, 168, 52],
              35: [139, 101, 66], 9.9: [43, 43, 43] },
    netlogo: {}
  };
  var POR_DEFECTO = { familia: 'tarjetas', modo: 'claro', acento: '#2563eb', radio: 8, letra: 'sistema', tamano: 100, densidad: 'normal', sombras: true, paleta: 'pro',
    fondo: '', panel: '', texto: '', parado: '', activo: '', cabecera: 'panel', botones: 'contorno', bordes: true, versales: true,
    graficas: (window.ESTILO_GRAFICAS || {}).area === false ? 'lineas' : 'areas',
    grafs: '' };   // grafs: las opciones de TODAS las gráficas (graficas-mas.js), un objeto; '' = ninguna
  var COLORES = [['fondo', 'Fondo'], ['panel', 'Paneles'], ['texto', 'Texto'], ['parado', 'Para siempre'], ['activo', 'En marcha']];
  // parado: un botón «para siempre» parado (sin él, el acento); activo: uno en marcha (sin él, rojo)
  // FAMILIAS de controles (familias.css): cambian forma y relleno de todos los controles. Clase nlw-fam-<k> en <html>
  // (tarjetas, la de pro.css, sin clase). La muestra: un botón y un deslizador en pequeño (SVG de 64 × 40).
  var A = 'style="fill:var(--pro-acento)"', AS = 'style="stroke:var(--pro-acento)"';
  var FAMILIAS = [
    { k: 'tarjetas', nombre: 'Tarjetas', ayuda: 'Paneles blancos con borde y sombra suave',
      svg: '<rect x="3" y="4" width="58" height="32" rx="5" fill="#fff" stroke="#d5d9e0"/><rect x="9" y="10" width="22" height="10" rx="3" fill="#fff" stroke="#9aa3b2"/>' +
        '<line x1="9" y1="28" x2="55" y2="28" stroke="#e2e5ea" stroke-width="2"/><line x1="9" y1="28" x2="36" y2="28" stroke-width="2" ' + AS + '/>' +
        '<circle cx="36" cy="28" r="3.5" fill="#fff" stroke-width="1.5" ' + AS + '/>' },
    { k: 'plano', nombre: 'Plano', ayuda: 'Sin tarjetas: los controles sobre el fondo, con líneas finas',
      svg: '<rect x="9" y="8" width="22" height="10" rx="2" fill="#e5e7eb"/><line x1="4" y1="36" x2="60" y2="36" stroke="#d5d9e0"/>' +
        '<line x1="9" y1="28" x2="55" y2="28" stroke="#d5d9e0"/><line x1="9" y1="28" x2="36" y2="28" ' + AS + '/><circle cx="36" cy="28" r="2.8" ' + A + '/>' },
    { k: 'tactil', nombre: 'Táctil', ayuda: 'Grandes y redondeados, fáciles de pulsar (pizarra digital, tableta)',
      svg: '<rect x="3" y="3" width="58" height="34" rx="11" fill="#fff" stroke="#e2e5ea"/><rect x="9" y="8" width="26" height="12" rx="6" ' + A + '/>' +
        '<line x1="11" y1="28" x2="53" y2="28" stroke="#e2e5ea" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="11" y1="28" x2="34" y2="28" stroke-width="5" stroke-linecap="round" ' + AS + '/><circle cx="35" cy="28" r="6" fill="#fff" stroke-width="2" ' + AS + '/>' },
    { k: 'clasico', nombre: 'Clásico', ayuda: 'Como NetLogo de escritorio: botones lila, deslizadores verdes, monitores beis',
      svg: '<rect x="4" y="4" width="26" height="13" rx="1.5" fill="#bcbcef" stroke="#7272b8"/><rect x="34" y="4" width="26" height="13" rx="1.5" fill="#ece7c9" stroke="#a59f7c"/>' +
        '<rect x="4" y="21" width="56" height="15" rx="1.5" fill="#a8dcab" stroke="#5e9c62"/><line x1="9" y1="31" x2="55" y2="31" stroke="#555"/>' +
        '<rect x="30" y="26" width="4" height="9" fill="#e8e8e8" stroke="#555" stroke-width=".8"/>' },
    { k: 'consola', nombre: 'Consola', ayuda: 'Oscuro, letra monoespaciada y bordes finos: un instrumento',
      svg: '<rect x="2" y="2" width="60" height="36" rx="2" fill="#0a0d12"/><rect x="6" y="6" width="52" height="28" rx="1" fill="#10151c" stroke="#222b37"/>' +
        '<rect x="10" y="10" width="22" height="9" rx="1" fill="none" ' + AS + '/><line x1="10" y1="27" x2="54" y2="27" stroke="#222b37" stroke-width="1.5"/>' +
        '<line x1="10" y1="27" x2="35" y2="27" stroke-width="1.5" ' + AS + '/><rect x="34" y="23" width="3" height="8" ' + A + '/>' }
  ];

  // dónde se guarda el aspecto: con contenedores.js, en su configuración (va al .nlogox); si no, en lo de editor.js.
  // Lo que se guardó antes en editor.js pasa a la configuración la primera vez.
  function almacen() {
    var C = window.nlwContenedores;
    if (!C || !C.listo || !C.listo()) { return guardado.aspecto; }
    var cfg = C.config();
    if (!cfg.estilo) {
      cfg.estilo = {};
      if (Object.keys(guardado.aspecto).length) {
        Object.assign(cfg.estilo, guardado.aspecto); guardado.aspecto = {}; guardar(); C.guardar();
      }
    }
    return cfg.estilo;
  }
  function guardarAspecto() {
    if (window.nlwContenedores && nlwContenedores.listo && nlwContenedores.listo()) { nlwContenedores.guardar(); } else { guardar(); }
  }
  function aspecto() { return Object.assign({}, POR_DEFECTO, almacen()); }
  var areaActual = null;
  function aplicarAspecto(sinPanel) {
    var a = aspecto(), raiz = document.documentElement.style, clases = document.documentElement.classList;
    Object.keys(OSCURO).forEach(function (k) { raiz.removeProperty(k); });
    if (a.modo === 'oscuro') { Object.keys(OSCURO).forEach(function (k) { raiz.setProperty(k, OSCURO[k]); }); }
    // colores propios, encima de los del modo: los matices (bordes, campos, textos secundarios) salen de ellos
    if (a.fondo) { raiz.setProperty('--pro-fondo', a.fondo); }
    if (a.activo) { raiz.setProperty('--pro-activo', a.activo); } else { raiz.removeProperty('--pro-activo'); }
    // el «para siempre» parado: con un color claro, el texto y el icono van oscuros (clase nlw-parado-claro)
    if (a.parado) { raiz.setProperty('--pro-parado', a.parado); } else { raiz.removeProperty('--pro-parado'); }
    clases.toggle('nlw-parado', !!a.parado);
    clases.toggle('nlw-parado-claro', !!a.parado && !oscuro(a.parado));
    if (a.panel) {
      raiz.setProperty('--pro-panel', a.panel); raiz.setProperty('--pro-campo', a.panel);
      [['--pro-hover', 4], ['--pro-campo-2', 7], ['--pro-borde', 12], ['--pro-pista', 12], ['--pro-borde-fuerte', 20]]
        .forEach(function (m) { raiz.setProperty(m[0], 'color-mix(in srgb, var(--pro-texto) ' + m[1] + '%, var(--pro-panel))'); });
    }
    if (a.texto) {
      raiz.setProperty('--pro-texto', a.texto);
      raiz.setProperty('--pro-texto-2', 'color-mix(in srgb, var(--pro-texto) 75%, var(--pro-panel))');
      raiz.setProperty('--pro-texto-3', 'color-mix(in srgb, var(--pro-texto) 55%, var(--pro-panel))');
    }
    FAMILIAS.forEach(function (f) { clases.toggle('nlw-fam-' + f.k, f.k !== 'tarjetas' && a.familia === f.k); });
    // otra familia puede cambiar la letra (consola, clásico): Highcharts vuelve a medir leyenda y ejes
    if (familiaActual !== a.familia) { if (familiaActual !== null || a.familia !== 'tarjetas') { redibujarGraficas(); } familiaActual = a.familia; }
    clases.toggle('nlw-cab-acento', a.cabecera === 'acento');
    clases.toggle('nlw-cab-oscura', a.cabecera === 'oscura');
    clases.toggle('nlw-botones-relleno', a.botones === 'relleno');
    clases.toggle('nlw-botones-suave', a.botones === 'suave');
    clases.toggle('nlw-sin-bordes', !a.bordes);
    clases.toggle('nlw-sin-versales', !a.versales);
    if (window.estiloGraficas && estiloGraficas.area && areaActual !== a.graficas) {
      areaActual = a.graficas; estiloGraficas.area(a.graficas === 'areas');
    }
    raiz.setProperty('--pro-acento', a.acento);
    raiz.setProperty('--pro-acento-hover', 'color-mix(in srgb, ' + a.acento + ' 82%, black)');
    raiz.setProperty('--pro-acento-suave', 'color-mix(in srgb, ' + a.acento + ' 22%, var(--pro-panel))');
    raiz.setProperty('--pro-radio', a.radio + 'px');
    raiz.setProperty('--widget-inner-radius', Math.max(0, a.radio - 2) + 'px');
    // la consola, con la letra del sistema, va en monoespaciada (también la cabecera y los marcos)
    raiz.setProperty('--pro-letra', a.familia === 'consola' && a.letra === 'sistema' ? LETRAS.mono : (LETRAS[a.letra] || LETRAS.sistema));
    letraTitulos(a.letra);
    ponerEscala(a.tamano);
    ponerDensidad(a.densidad);
    pintarAjustes();
    if (!a.sombras) { raiz.setProperty('--pro-sombra', 'none'); }
    else if (a.modo !== 'oscuro') { raiz.removeProperty('--pro-sombra'); }
    document.documentElement.classList.toggle('nlw-oscuro', a.modo === 'oscuro');
    if (window.estiloMundo) { window.estiloMundo.paleta(PALETAS[a.paleta] || PALETAS.pro); }
    if (window.Highcharts) { Highcharts.charts.forEach(function (g) { if (g) { g.redraw(false); } }); }
    if (!sinPanel) { pintarPanel(); }
  }
  // el tamaño de letra (en %): --pro-escala multiplica todos los de la página (pro.css, cabecera, marcos, aspectos).
  // Highcharts coloca sus textos midiéndolos: hay que volver a dibujar las gráficas con el tamaño nuevo
  var escalaActual = 100, plazoEscala = null;
  var familiaActual = null;
  function ponerEscala(pc) {
    pc = +pc || 100;
    document.documentElement.style.setProperty('--pro-escala', String(pc / 100));
    if (pc === escalaActual) { return; }
    escalaActual = pc;
    pintarAjustes();
    redibujarGraficas();
  }
  function redibujarGraficas() {
    clearTimeout(plazoEscala);
    plazoEscala = setTimeout(function () {
      if (!window.Highcharts) { return; }
      Highcharts.charts.forEach(function (g) {
        if (!g) { return; }
        // Highcharts guarda lo que mide cada texto (renderer.cache) por texto y estilo en línea, no por la letra que
        // pone el CSS: se vacía. La leyenda se rehace (update la destruye y la vuelve a crear): así mide otra vez
        if (g.renderer) { g.renderer.cache = {}; g.renderer.cacheKeys = []; }
        if (g.legend && g.legend.update) { g.legend.update({}, false); }
        g.isDirtyLegend = true; g.isDirtyBox = true;
        g.axes.forEach(function (e) { e.isDirty = true; });
        g.redraw(false);
      });
    }, 60);
  }
  // la densidad: --pro-densidad multiplica los rellenos de dentro de los controles (pro.css, aspectos.js) y el alto de
  // la cabecera; no el tamaño ni el sitio de los controles, ni las cabeceras de los marcos (moverían las columnas).
  // En las gráficas, el margen (spacing de Highcharts) desde el del tema
  var DENSIDADES = { compacta: 0.75, normal: 1, amplia: 1.25 }, densidadActual = 1;
  var margenGrafica = ((((window.ESTILO_GRAFICAS || {}).opciones || {}).chart || {}).spacing) || [10, 10, 15, 10];
  function ponerDensidad(nombre) {
    var f = DENSIDADES[nombre] || 1;
    document.documentElement.style.setProperty('--pro-densidad', String(f));
    if (f === densidadActual) { return; }
    densidadActual = f;
    if (!window.Highcharts) { return; }
    Highcharts.charts.forEach(function (g) {
      if (g) { g.update({ chart: { spacing: margenGrafica.map(function (m) { return Math.round(m * f); }) } }, true, false, false); }
    });
  }
  if (window.Highcharts) {   // una gráfica que se cree después (otra pestaña, un control nuevo), con el margen de ahora
    Highcharts.addEvent(Highcharts.Chart, 'load', function () {
      if (densidadActual !== 1) { this.update({ chart: { spacing: margenGrafica.map(function (m) { return Math.round(m * densidadActual); }) } }, true, false, false); }
    });
  }
  // solo se guarda lo que difiere de lo de siempre (la nota del .nlogox queda corta)
  function poner(k, v) {
    var s = almacen();
    if (v === POR_DEFECTO[k] || v === '' || v == null) { delete s[k]; } else { s[k] = v; }
    guardarAspecto();
  }
  function cambiar(k, v) { poner(k, v); aplicarAspecto(); }
  // el valor que tiene ahora una variable CSS, como #rrggbb para un <input type=color>
  function colorDe(variable) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) { return v; }
    if (/^#[0-9a-f]{3}$/i.test(v)) { return '#' + v.slice(1).split('').map(function (c) { return c + c; }).join(''); }
    return '#888888';
  }
  // el estilo, en un .json (con el logotipo de la cabecera), y de vuelta
  function descargarEstilo() {
    var datos = { tipo: 'nlw-estilo', v: 1, estilo: Object.assign({}, almacen()) };
    var cab = window.nlwContenedores && nlwContenedores.config().cabecera;
    if (cab && cab.logo) { datos.logo = cab.logo; }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
    a.download = (((codigo && codigo.getAttribute('data-filename')) || 'modelo').replace(/\.nlogox?$/, '')) + '-estilo.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function cargarEstilo(texto) {
    var d;
    try { d = JSON.parse(texto); } catch (e) { d = null; }
    if (!d || d.tipo !== 'nlw-estilo' || typeof d.estilo !== 'object') { aviso('Ese fichero no es un estilo de esta página.'); return false; }
    ponerEstilo(d.estilo, d.logo);
    return true;
  }
  // el estilo entero (lo de antes se quita; solo claves de POR_DEFECTO, sin las que valen lo de por defecto) y, si
  // viene, el logotipo de la cabecera. Lo usan cargarEstilo y temas.js
  function ponerEstilo(estilo, logo) {
    var s = almacen();
    Object.keys(s).forEach(function (k) { delete s[k]; });
    Object.keys(estilo || {}).forEach(function (k) { if (k in POR_DEFECTO && estilo[k] !== POR_DEFECTO[k]) { s[k] = estilo[k]; } });
    guardarAspecto();
    if (logo && window.nlwCabecera && nlwCabecera.logo) { nlwCabecera.logo(logo); }
    aplicarAspecto();
  }
  // --- Ajustes de cada control ---------------------------------------------------
  function ajustesAlmacen() {
    var C = window.nlwContenedores;
    if (!C || !C.listo || !C.listo()) { return (guardado.controles = guardado.controles || {}); }
    var cfg = C.config();
    return (cfg.controles = cfg.controles || {});
  }
  function ajustesDe(w) { return ajustesAlmacen()[clave(w)] || {}; }
  function ponerAjuste(w, k, v) {
    var todos = ajustesAlmacen(), c = clave(w), a = Object.assign({}, todos[c] || {});
    if (v == null || v === '' || (k === 'letra' && +v === 100) || (k === 'marco' && v === true) || (k === 'visible' && v === true)) { delete a[k]; }
    else { a[k] = v; }
    if (Object.keys(a).length) { todos[c] = a; } else { delete todos[c]; }
    guardarAspecto();
    pintarAjustes();
  }
  // ¿un color es oscuro? (luminancia de #rrggbb)
  function oscuro(hex) {
    var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    if (!m) { return false; }
    var l = [1, 2, 3].map(function (i) { var c = parseInt(m[i], 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] < 0.22;
  }
  // --- Salida con Markdown --------------------------------------------------------
  // El texto de la salida (pre.netlogo-output-area, lo escribe NetLogo Web) se oculta y, encima, un div.nlw-md lo
  // muestra pasado por el mismo intérprete que las notas de NetLogo Web (window.markdown.toHTML y
  // window.html_sanitize). Cada INTERVALO_MD ms se mira si el texto ha cambiado (output-print, clear-output); el div
  // se vuelve a meter si NetLogo Web pinta otra vez el control.
  var INTERVALO_MD = 200, hayMarkdown = function () { return !!(window.markdown && markdown.toHTML && window.html_sanitize); };
  function aHTML(texto) {
    try {
      return window.html_sanitize(markdown.toHTML(texto),
        function (u) { return /^https?:\/\//.test(String(u)) ? u : null; },   // enlaces: solo a la web
        function (x) { return x; });
    } catch (e) { return '<pre>' + esc(texto) + '</pre>'; }
  }
  var salidasMd = [];   // [{w, div, texto, modo, bl, orden}]
  // una salida con Markdown (ajuste md) o como tabla (ajuste tabla), o con las dos; una salida o una nota como tabla
  // de agentes (ajuste agentes: manda sobre los otros dos)
  function modoSalida(a) { return (a.tabla ? 't' : '') + (a.md && hayMarkdown() ? 'm' : ''); }
  function conAgentes(w, a) { return !!(a && a.agentes && (w.type === 'output' || w.type === 'textBox')); }
  function modoDe(w, a) { return conAgentes(w, a) ? 'a' : w.type === 'output' ? modoSalida(a || {}) : ''; }
  function salidasMarkdown() {
    if (!window.session || !session.widgetController) { return; }
    var todos = ajustesAlmacen();
    salidasMd = widgets().filter(function (w) { return modoDe(w, todos[clave(w)]); })
      .map(function (w) {
        var o = salidasMd.find(function (x) { return x.w === w; }) || { w: w, div: null, texto: null };
        var m = modoDe(w, todos[clave(w)]);
        if (o.modo !== m) { o.modo = m; o.texto = null; o.orden = null; o.agUlt = null; }   // otro modo: se vuelve a pintar
        o.ag = m === 'a' ? todos[clave(w)].agentes : null;
        return o;
      });
    document.querySelectorAll('.nlw-md, .nlw-tbar').forEach(function (d) {     // las de salidas que ya no lo llevan
      if (!salidasMd.some(function (o) { return o.div === d || o.barra === d; })) { d.remove(); }
    });
    revisarMd();
    revisarAgentes();
  }
  function revisarMd() {
    salidasMd.forEach(function (o) {
      var el = elementoDe(o.w), agentes = o.modo === 'a';
      var pre = el && (agentes ? el : el.querySelector('.netlogo-output-area'));
      if (!pre) { return; }
      if (!o.div || o.div.parentNode !== el) {
        o.div = document.createElement('div');
        o.div.className = 'nlw-md';
        o.div.addEventListener('click', function (ev) { clicTabla(o, ev); });
        el.appendChild(o.div); o.texto = null; o.agUlt = null;
      }
      var conTabla = agentes || o.modo.indexOf('t') >= 0;
      o.div.classList.toggle('nlw-md-t', conTabla);
      if (conTabla && (!o.barra || o.barra.parentNode !== el)) { o.barra = barraTabla(o); el.appendChild(o.barra); }
      if (!conTabla && o.barra) { o.barra.remove(); o.barra = null; }
      if (agentes) { return; }                // la pinta revisarAgentes()
      var t = pre.textContent;
      if (t === o.texto) { return; }
      var abajo = o.div.scrollHeight - o.div.scrollTop - o.div.clientHeight < 8;   // seguía el final: que lo siga
      if (!(conTabla && anadirFilas(o, t))) { pintarSalida(o, t); }
      o.texto = t;
      if (abajo) { o.div.scrollTop = o.div.scrollHeight; }
    });
  }

  // --- Salida como tabla -------------------------------------------------------------
  // Las líneas que empiezan por «|» (output-print "| a | b |", como una tabla de Markdown) se ven como una tabla. La
  // primera de cada bloque da los títulos; una «|---|---|» se salta, y una igual a los títulos también (un registro
  // que los repite). Lo demás, como texto (o como Markdown, si la salida también lo lleva). En NetLogo de escritorio
  // se ve el texto tal cual. Un clic en un título ordena (de menor a mayor, de mayor a menor, como venía). Sin ordenar,
  // lo que se añade al final (un registro: output-print sin clear-output) va a la tabla sin rehacerla. Se ven las
  // últimas MAX_FILAS; el CSV lleva todas.
  var MAX_FILAS = 1000, ES_NUM = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
  function esFila(l) { return /^\s*\|/.test(l); }
  function esSeparador(l) { return /^\s*\|[\s:|-]*-[\s:|-]*$/.test(l); }
  function celdas(l) { return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); }); }
  function bloques(texto) {   // [{texto}] y [{cab, filas}], en orden
    var out = [], tx = [], tb = null;
    var cerrarTexto = function () { if (tx.join('').trim()) { out.push({ texto: tx.join('\n').replace(/^\n+|\n+$/g, '') }); } tx = []; };
    texto.replace(/\r/g, '').split('\n').forEach(function (l) {
      if (!esFila(l)) { tb = null; tx.push(l); return; }
      cerrarTexto();
      if (!tb) { tb = { cab: celdas(l), filas: [] }; out.push(tb); return; }
      if (esSeparador(l)) { return; }
      var c = celdas(l);
      if (c.join('|') !== tb.cab.join('|')) { tb.filas.push(c); }
    });
    cerrarTexto();
    return out;
  }
  function numerica(tb, j) {
    var hay = false;
    for (var i = 0; i < tb.filas.length; i++) {
      var v = tb.filas[i][j];
      if (v == null || v === '') { continue; }
      if (!ES_NUM.test(v)) { return false; }
      hay = true;
    }
    return hay;
  }
  function filasOrdenadas(o, tb, b) {
    var f = tb.filas;
    if (!o.orden || o.orden.b !== b) { return f; }
    var j = o.orden.col, d = o.orden.dir, num = numerica(tb, j);
    return f.map(function (x, i) { return [x, i]; }).sort(function (p, q) {
      var a = p[0][j], c = q[0][j], r;
      if (a == null || a === '') { r = (c == null || c === '') ? 0 : 1; return r || p[1] - q[1]; }   // vacías, al final
      if (c == null || c === '') { return -1; }
      r = num ? (+a) - (+c) : String(a).localeCompare(String(c), 'es', { numeric: true });
      return (r * d) || p[1] - q[1];
    }).map(function (p) { return p[0]; });
  }
  // fmt (tablas de agentes): por columna, {barra, calor, pct, rango: {min, max}} (ver formatoDe y rangos)
  function filaHTML(c, n, color, r, fmt) {
    var h = r == null ? '<tr>' : '<tr data-r="' + r + '" class="nlw-ag-fila' + (foco && foco.ag === c.ag ? ' nlw-ag-sel' : '') + '" title="Señalarlo en el mundo">';
    for (var j = 0; j < n; j++) {
      var v = c[j] == null ? '' : c[j], num = ES_NUM.test(v), m = color && color[j] && num ? rgbDe(+v) : null;
      var f = fmt && fmt[j], st = '', barra = '', cls = num ? 'n' : '';
      if (f && num && f.rango) {
        var g = f.rango, p = g.max > g.min ? Math.max(0, Math.min(1, (+v - g.min) / (g.max - g.min))) : (f.barra && g.max > 0 ? 1 : 0);
        if (f.barra && p > 0) { barra = '<span class="nlw-ag-barra" style="width:calc((100% - 6px) * ' + p.toFixed(3) + ')"></span>'; cls += ' nlw-ag-conbarra'; }
        if (f.calor) { st = ' style="background:color-mix(in srgb, var(--pro-acento) ' + Math.round(4 + p * 40) + '%, var(--pro-panel))"'; }
      }
      var txt = (m ? '<span class="nlw-ag-color" style="background:' + m + '"></span>' : '') + esc(v) + (f && f.pct && num ? ' %' : '');
      h += '<td' + (cls ? ' class="' + cls + '"' : '') + st + '>' + (barra ? barra + '<span class="nlw-ag-v">' + txt + '</span>' : txt) + '</td>';
    }
    return h + '</tr>';
  }
  // el mínimo y el máximo de cada columna con barra o calor (de todas las filas, no solo de las que se ven); la barra
  // empieza en 0 si no hay negativos
  function rangos(tb) {
    if (!tb.fmt) { return null; }
    return tb.fmt.map(function (f, j) {
      if (!f || !(f.barra || f.calor)) { return f; }
      var min = Infinity, max = -Infinity;
      tb.filas.forEach(function (x) { var v = x[j]; if (ES_NUM.test(v)) { v = +v; if (v < min) { min = v; } if (v > max) { max = v; } } });
      if (min === Infinity) { return f; }
      if (f.barra && !f.calor && min > 0) { min = 0; }
      return Object.assign({}, f, { rango: { min: min, max: max } });
    });
  }
  function notaFilas(total) {
    return total > MAX_FILAS ? 'Se ven las últimas ' + MAX_FILAS + ' de ' + total + ' filas; el CSV las lleva todas.' : '';
  }
  function tablaHTML(o, tb, b) {
    var n = tb.cab.length, f = filasOrdenadas(o, tb, b), ver = f.length > MAX_FILAS ? f.slice(f.length - MAX_FILAS) : f;
    var cab = tb.cab.map(function (t, j) {
      var o2 = o.orden && o.orden.b === b && o.orden.col === j ? o.orden.dir : 0;
      return '<th data-b="' + b + '" data-col="' + j + '"' + (numerica(tb, j) ? ' class="n"' : '') + (o2 ? ' aria-sort="' + (o2 > 0 ? 'ascending' : 'descending') + '"' : '') +
        ' title="Ordenar">' + esc(t) + '<span class="nlw-ord">' + (o2 > 0 ? '▲' : o2 < 0 ? '▼' : '') + '</span></th>';
    }).join('');
    if (tb.agentes) { o.agVer = ver; }   // tabla de agentes: la fila r de la vista es el agente o.agVer[r].ag
    var fmt = rangos(tb);
    return '<table class="nlw-tabla" data-b="' + b + '"><thead><tr>' + cab + '</tr></thead><tbody>' +
      ver.map(function (c, r) { return filaHTML(c, n, tb.color, tb.agentes && c.ag ? r : null, fmt); }).join('') + '</tbody></table>' +
      '<div class="nlw-tabla-nota">' + notaFilas(f.length) + '</div>';
  }
  function pintarSalida(o, t) {
    var md = o.modo.indexOf('m') >= 0;
    if (o.modo.indexOf('t') < 0) { o.div.innerHTML = t.trim() ? aHTML(t) : ''; o.bl = null; return; }
    o.bl = bloques(t);
    if (o.orden && !(o.bl[o.orden.b] && o.bl[o.orden.b].cab)) { o.orden = null; }
    o.div.innerHTML = o.bl.map(function (x, b) {
      return x.cab ? tablaHTML(o, x, b) : (md ? aHTML(x.texto) : '<div class="nlw-tx">' + esc(x.texto) + '</div>');
    }).join('');
  }
  // lo nuevo son solo filas al final de la última tabla, y no está ordenada: se añaden sin rehacer nada
  function anadirFilas(o, t) {
    if (!o.bl || o.texto == null || o.texto === '' || o.texto.slice(-1) !== '\n' || t.indexOf(o.texto) !== 0) { return false; }
    var ult = o.bl[o.bl.length - 1];
    if (!ult || !ult.cab || (o.orden && o.orden.b === o.bl.length - 1)) { return false; }
    var nuevas = t.slice(o.texto.length).replace(/\r/g, '').split('\n');
    if (nuevas[nuevas.length - 1] === '') { nuevas.pop(); }
    if (!nuevas.every(esFila)) { return false; }
    var tabla = o.div.querySelector('table.nlw-tabla[data-b="' + (o.bl.length - 1) + '"]');
    if (!tabla) { return false; }
    var n = ult.cab.length, cab = ult.cab.join('|'), html = '', antes = ult.filas.length;
    nuevas.forEach(function (l) {
      if (esSeparador(l)) { return; }
      var c = celdas(l);
      if (c.join('|') === cab) { return; }
      ult.filas.push(c); html += filaHTML(c, n);
    });
    if (!html) { return true; }
    var cuerpo = tabla.tBodies[0];
    cuerpo.insertAdjacentHTML('beforeend', html);
    while (cuerpo.rows.length > MAX_FILAS) { cuerpo.deleteRow(0); }
    // una columna que era de números y deja de serlo (o al revés): su título, a la izquierda o a la derecha
    if (antes === 0 || ult.filas.length % 50 === 0) {
      Array.prototype.forEach.call(tabla.tHead.rows[0].cells, function (th, j) { th.classList.toggle('n', numerica(ult, j)); });
    }
    var nota = tabla.nextElementSibling;
    if (nota && nota.classList.contains('nlw-tabla-nota')) { nota.textContent = notaFilas(ult.filas.length); }
    return true;
  }
  function clicTabla(o, ev) {
    var tr = o.modo === 'a' && ev.target.closest && ev.target.closest('tr[data-r]');
    if (tr && o.agVer && o.agVer[+tr.dataset.r]) {      // una fila de agentes: señalarlo en el mundo (otra vez: dejarlo)
      var ag = o.agVer[+tr.dataset.r].ag;
      senalar(foco && foco.ag === ag ? null : { o: o, ag: ag });
      return;
    }
    var th = ev.target.closest && ev.target.closest('th[data-col]');
    if (!th || !o.bl) { return; }
    var b = +th.dataset.b, col = +th.dataset.col, d = o.orden && o.orden.b === b && o.orden.col === col ? o.orden.dir : 0;
    o.orden = d === 0 ? { b: b, col: col, dir: 1 } : d === 1 ? { b: b, col: col, dir: -1 } : null;
    var arriba = o.div.scrollTop;
    if (o.modo === 'a') { pintarAgentes(o, true); } else { pintarSalida(o, o.texto || ''); }
    o.div.scrollTop = arriba;
  }

  // --- Tabla de agentes ---------------------------------------------------------------
  // Una nota o la salida muestran una tabla viva de unos agentes (ajuste agentes = {de, cols, dec}): de = el
  // conjunto («turtles», «sheep», «patches with [pcolor = green]»); cols = una columna por línea, «título: expresión»
  // o solo la expresión. Se compila una vez:  map [ a -> [ (list e1 e2 …) ] of a ] sort (de)  (sort: siempre en el
  // mismo orden, sin que las filas bailen) y se evalúa cada INTERVALO_AG ms si el control se ve. Va dentro de
  // ProcedurePrims.rng.withAux, como los monitores de NetLogo Web: «of» recorre los agentes al azar y, sin eso, mirar
  // la tabla cambiaría la serie de números al azar del modelo (y sus resultados). En NetLogo de escritorio, la nota
  // muestra su texto: nada se rompe.
  var INTERVALO_AG = 500;
  // las columnas: {t: título, e: expresión, n: su línea en el texto (desde 0)}
  // «título: expresión | formato»: el formato, detrás de la última «|» (sin comillas ni paréntesis detrás: no es parte
  // de una cadena de NetLogo), con barra, calor, % (de 0-1 a 0-100 %) y «N dec»; uno que no se entiende va en c.errFmt
  function columnaDe(l, n) {
    var fmt = null, errFmt = null, i = l.lastIndexOf('|');
    if (i > 0 && l.slice(0, i).trim() && !/["\[\]()]/.test(l.slice(i + 1))) {
      fmt = {};
      l.slice(i + 1).toLowerCase().replace(/(\d)\s+dec/g, '$1dec').split(/\s+/).filter(Boolean).forEach(function (k) {
        var d = k.match(/^(\d)dec(?:imales?)?$/);
        if (k === 'barra') { fmt.barra = true; }
        else if (k === 'calor') { fmt.calor = true; }
        else if (k === '%') { fmt.pct = true; }
        else if (d) { fmt.dec = +d[1]; }
        else if (!errFmt) { errFmt = 'formato desconocido «' + k + '» (valen: barra, calor, %, 2 dec)'; }
      });
      l = l.slice(0, i).trim();
    }
    var m = l.match(/^([^:\[\]()"]+?)\s*:\s*(\S.*)$/);
    var c = m ? { t: m[1], e: m[2] } : { t: l, e: l };
    c.n = n; c.fmt = fmt; c.errFmt = errFmt;
    return c;
  }
  function columnasDe(txt) {
    var out = [];
    String(txt || '').split('\n').forEach(function (l, n) { l = l.trim(); if (l) { out.push(columnaDe(l, n)); } });
    return out;
  }
  function mensajes(r) {
    try { return (Array.isArray(r) ? r : JSON.parse(r)).map(function (x) { return x.message || String(x); }).join(' '); }
    catch (e) { return String(r); }
  }
  function textoError(e) { return String((e && e.message) || e); }
  // un reporter compilado, como función que se evalúa con el generador auxiliar (si no compila: excepción con el mensaje)
  function compilarAux(expr) {
    var r = session.compiler.compileReporter(expr);
    if (!r.success) { throw new Error(mensajes(r.result)); }
    return new Function('return ProcedurePrims.rng.withAux(function () { return ( ' + r.result + ' ); });');
  }
  // compila (y guarda en o) el reporter de la tabla. Los agentes y cada columna se compilan aparte: una columna que no
  // compila lleva su error (c.err) y la tabla sigue con las demás (o.agBuenas). o.agErrDe: el error de «Agentes».
  function compilarAgentes(o) {
    var a = o.ag || {}, cols = columnasDe(a.cols), de = String(a.de || '').trim(), clave = JSON.stringify([de, a.cols]);
    if (o.agClave === clave && (o.agFn || o.agError || (o.agCols && !o.agBuenas.length))) { return; }
    if (o.agClave && o.agClave !== clave) { o.orden = null; if (foco && foco.o === o) { senalar(null); } }   // otras columnas: el orden de antes no vale
    o.agClave = clave; o.agFn = null; o.agError = null; o.agErrDe = null; o.agCols = cols; o.agBuenas = []; o.agUlt = null; o.agSortFn = null;
    o.ordenPuesto = false;
    if (!de) { o.agError = o.agErrDe = 'Falta decir qué agentes (por ejemplo, turtles).'; return; }
    if (!cols.length) { o.agError = 'Falta al menos una columna (por ejemplo, who).'; return; }
    var C = session.compiler;
    var d = C.compileReporter('[ 0 ] of (' + de + ')');    // ¿son agentes?
    if (!d.success) { o.agErrDe = mensajes(d.result); o.agError = 'Agentes: ' + o.agErrDe; return; }
    cols.forEach(function (c) {
      if (c.errFmt) { c.err = c.errFmt; return; }
      var r = C.compileReporter('[ (' + c.e + ') ] of (' + de + ')');
      c.err = r.success ? null : mensajes(r.result);
    });
    o.agBuenas = cols.filter(function (c) { return !c.err; });
    if (!o.agBuenas.length) { return; }
    try {
      o.agFn = compilarAux('map [ nlw-agente -> [ (list self ' + o.agBuenas.map(function (c) { return '(' + c.e + ')'; }).join(' ') + ') ] of nlw-agente ] sort (' + de + ')');
    } catch (e) { o.agError = textoError(e); }
  }
  // si la tabla falla AL CALCULARSE: columna a columna, para saber cuál falla (c.errRun) y enseñar las demás
  var FALLO = {};
  function porColumnas(o) {
    var de = String(o.ag.de || '').trim();
    o.agSortFn = o.agSortFn || compilarAux('sort (' + de + ')');
    var ags = o.agSortFn();      // si fallan los agentes, la excepción sube: error de toda la tabla
    var vals = o.agBuenas.map(function (c) {
      try {
        c.fn = c.fn || compilarAux('map [ nlw-agente -> [ (' + c.e + ') ] of nlw-agente ] sort (' + de + ')');
        var v = c.fn(); c.errRun = null; return v;
      } catch (e) { c.errRun = textoError(e); return null; }
    });
    return ags.map(function (ag, i) { return [ag].concat(vals.map(function (v) { return v ? v[i] : FALLO; })); });
  }
  // los errores de las columnas, para la tabla y para el panel
  function avisosAg(o) {
    return (o.agCols || []).filter(function (c) { return c.err || c.errRun; }).map(function (c) {
      return 'Columna «' + c.t + '» (línea ' + (c.n + 1) + ')' + (c.err ? ': ' + c.err : ', al calcularla: ' + c.errRun);
    });
  }
  var modeloColor = null;
  function rgbDe(c) {
    try {
      modeloColor = modeloColor || tortoise_require('engine/core/colormodel');
      var v = Array.isArray(c) ? c : modeloColor.colorToRGB(c);
      return 'rgb(' + Math.round(v[0]) + ',' + Math.round(v[1]) + ',' + Math.round(v[2]) + ')';
    } catch (e) { return null; }
  }
  function textoDe(v, dec) {
    if (typeof v === 'number') { return Number.isInteger(v) ? String(v) : String(+v.toFixed(dec)); }
    if (typeof v === 'string') { return v; }
    if (typeof v === 'boolean') { return String(v); }
    try { return workspace.dump(v); } catch (e) { return String(v); }
  }
  function pintarAgentes(o, forzar) {
    if (!o.div) { return; }
    compilarAgentes(o);
    var a = o.ag || {}, dec = a.dec == null || a.dec === '' ? 2 : Math.max(0, Math.min(8, +a.dec));
    var error = o.agError, datos = null, cols = o.agBuenas || [];
    if (!error && cols.length) {
      try { datos = o.agFn(); cols.forEach(function (c) { c.errRun = null; }); }
      catch (e) {
        try { datos = porColumnas(o); }      // ¿qué columna falla?
        catch (e2) { error = 'Al calcularla: ' + textoError(e2); o.agClave = null; }   // los agentes: se vuelve a compilar
      }
    }
    o.agErrorRun = error && !o.agError ? error : null;
    var avisos = error ? [] : avisosAg(o), huellaAvisos = avisos.join('\n');
    if (huellaAvisos !== o.agAvisosAntes) { o.agAvisosAntes = huellaAvisos; avisarPanelAg(o); }
    if (error) {
      if (o.agUlt !== 'error:' + error) {
        o.agUlt = 'error:' + error; o.bl = null;
        o.div.innerHTML = '<div class="nlw-ag-error">' + esc(error) + '</div>';
        avisarPanelAg(o);
      }
      return;
    }
    var color = cols.map(function (c) { return /^p?color$/i.test(c.e.trim()); });
    // el primero de cada lista es el agente (self): va en fila.ag, fuera de los textos (y del CSV)
    var filas = (datos || []).map(function (f) {
      var t = f.slice(1).map(function (v, j) {
        var fm = cols[j].fmt || {}, d = fm.dec != null ? fm.dec : dec;
        if (v === FALLO) { return '—'; }
        if (color[j] && typeof v === 'number') { return textoDe(v, 1); }
        return textoDe(fm.pct && typeof v === 'number' ? v * 100 : v, d);    // %: el CSV lleva el número ya por 100
      });
      t.ag = f[0];
      return t;
    });
    var huella = JSON.stringify(filas) + '|' + dec + '|' + huellaAvisos + '|' + (foco && foco.o === o ? filas.findIndex(function (f) { return f.ag === foco.ag; }) : '');
    if (!forzar && huella === o.agUlt) { return; }
    o.agUlt = huella;
    var n = filas.length;
    var avisosHTML = avisos.length ? '<div class="nlw-ag-error nlw-ag-avisos">' + avisos.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') + '</div>' : '';
    if (!cols.length) { o.bl = null; o.div.innerHTML = avisosHTML; return; }
    o.bl = [{ texto: n === 1 ? '1 agente' : n + ' agentes' }, { cab: cols.map(function (c) { return c.t; }), filas: filas, color: color, agentes: true,
      fmt: cols.map(function (c) { return c.fmt; }) }];
    if (o.orden && o.orden.b !== 1) { o.orden = null; }
    // el orden de partida (agentes.orden: el título de una columna; con «-» delante, de mayor a menor); un clic en un
    // título lo cambia como siempre
    var ordenIni = String((o.ag && o.ag.orden) || '').trim();
    if (!o.ordenPuesto && ordenIni) {
      o.ordenPuesto = true;
      var desc = ordenIni.charAt(0) === '-', tit = desc ? ordenIni.slice(1).trim() : ordenIni;
      var jo = cols.findIndex(function (c) { return c.t === tit; });
      if (jo >= 0) { o.orden = { b: 1, col: jo, dir: desc ? -1 : 1 }; }
    }
    var arriba = o.div.scrollTop;
    o.div.innerHTML = avisosHTML + '<div class="nlw-tx nlw-ag-n">' + esc(o.bl[0].texto) + '</div>' + tablaHTML(o, o.bl[1], 1);
    o.div.scrollTop = arriba;
  }
  function revisarAgentes() {
    salidasMd.forEach(function (o) {
      if (o.modo !== 'a' || !o.div || !o.div.isConnected || !o.div.offsetParent) { return; }   // oculto (otra pestaña…): nada
      try { pintarAgentes(o); } catch (e) { }
    });
  }
  setInterval(function () { if (salidasMd.some(function (o) { return o.modo === 'a'; })) { revisarAgentes(); } }, INTERVALO_AG);

  // --- Señalar en el mundo el agente de una fila ---------------------------------------
  // Un clic en una fila de una tabla de agentes pone un aro (tortuga) o un marco (parcela) sobre la vista: un div
  // dentro de .netlogo-view-container que se coloca en cada fotograma con la posición del agente. Solo se LEE el
  // agente (no es «watch», que cambiaría la perspectiva del modelo). Se quita con otro clic en la fila, con Esc o
  // cuando el agente muere. Un enlace no tiene posición: su fila se marca, pero no sale aro.
  var foco = null, focoEl = null, focoRaf = 0;
  function senalar(f) {
    var antes = foco;
    foco = f;
    if (antes && antes.o.div) { pintarAgentes(antes.o, true); }
    if (f && f.o.div && (!antes || antes.o !== f.o)) { pintarAgentes(f.o, true); }
    if (!f) {
      if (focoEl) { focoEl.remove(); focoEl = null; }
      cancelAnimationFrame(focoRaf); focoRaf = 0;
      return;
    }
    if (!focoRaf) { focoRaf = requestAnimationFrame(moverFoco); }
  }
  function posicionDe(ag) {
    try {
      if (typeof ag.xcor === 'number') { return { x: ag.xcor, y: ag.ycor, tam: +ag.getVariable('size') || 1 }; }
      if (typeof ag.pxcor === 'number') { return { x: ag.pxcor, y: ag.pycor, parcela: true }; }
    } catch (e) { }
    return null;
  }
  function moverFoco() {
    focoRaf = 0;
    if (!foco) { return; }
    var ag = foco.ag, o = foco.o;
    if (o.modo !== 'a' || salidasMd.indexOf(o) < 0 || !ag || (ag.isDead && ag.isDead())) { senalar(null); return; }
    focoRaf = requestAnimationFrame(moverFoco);
    var vc = document.querySelector('.netlogo-view-container'), cv = vc && vc.querySelector('canvas.netlogo-canvas');
    var tp = window.world && world.topology, p = posicionDe(ag);
    if (!vc || !cv || !tp || !p) { if (focoEl) { focoEl.style.display = 'none'; } return; }
    if (!focoEl || focoEl.parentNode !== vc) {
      if (focoEl) { focoEl.remove(); }
      focoEl = document.createElement('div');
      vc.appendChild(focoEl);
    }
    var cr = cv.getBoundingClientRect(), vr = vc.getBoundingClientRect();
    var pw = cr.width / tp.width, ph = cr.height / tp.height;
    var lado = p.parcela ? Math.max(12, pw + 6) : Math.max(26, p.tam * pw * 1.7);
    focoEl.className = 'nlw-foco' + (p.parcela ? ' nlw-foco-p' : '');
    focoEl.style.cssText = 'display:block;width:' + lado.toFixed(1) + 'px;height:' + (p.parcela ? Math.max(12, ph + 6) : lado).toFixed(1) + 'px;' +
      'left:' + (cr.left - vr.left - vc.clientLeft + (p.x - tp.minPxcor + 0.5) * pw).toFixed(1) + 'px;' +
      'top:' + (cr.top - vr.top - vc.clientTop + (tp.maxPycor + 0.5 - p.y) * ph).toFixed(1) + 'px';
  }
  window.addEventListener('keydown', function (ev) {
    if (foco && ev.key === 'Escape' && !/^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName || '')) { senalar(null); }
  });
  // el CSV: todas las filas de todas las tablas de la salida (una línea en blanco entre dos tablas), como venían
  function csvTabla(o) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var tablas = (o.bl || bloques(o.texto || '')).filter(function (x) { return x.cab; });
    if (!tablas.length) { aviso('La salida no tiene ninguna tabla: escribe líneas que empiecen por «|».'); return; }
    var texto = tablas.map(function (tb) {
      return [tb.cab].concat(tb.filas).map(function (f) { return f.map(q).join(','); }).join('\n');
    }).join('\n\n') + '\n';
    var nombre = ((document.getElementById('nlogo-code') || {}).dataset || {}).filename || 'modelo';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' }));
    a.download = nombre.replace(/\.nlogox?$/i, '') + '-tabla.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function barraTabla(o) {
    var b = document.createElement('div');
    b.className = 'nlw-tbar';
    b.innerHTML = '<button type="button" title="Descargar la tabla (CSV)" aria-label="Descargar la tabla (CSV)">' +
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/></svg></button>';
    b.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
    b.addEventListener('click', function (ev) { ev.stopPropagation(); csvTabla(o); });
    return b;
  }
  setInterval(function () { if (salidasMd.length) { revisarMd(); } }, INTERVALO_MD);

  var hojaAjustes = null, letrasAntes = '';
  function pintarAjustes() {
    if (!window.session || !session.widgetController) { return; }
    if (!hojaAjustes) { hojaAjustes = document.createElement('style'); hojaAjustes.id = 'nlw-ajustes'; document.head.appendChild(hojaAjustes); }
    var todos = ajustesAlmacen(), reglas = [], letras = [];
    widgets().forEach(function (w) {
      var a = todos[clave(w)];
      if (!a) { return; }
      var el = elementoDe(w);
      var s = (el ? '#' + CSS.escape(el.id) + ',' : '') + '#nlw-aspecto-' + w.id;
      var v = [];
      if (a.acento) {
        v.push('--pro-acento:' + a.acento,
          '--pro-acento-hover:color-mix(in srgb, ' + a.acento + ' 82%, black)',
          '--pro-acento-suave:color-mix(in srgb, ' + a.acento + ' 22%, var(--pro-panel))',
          '--pro-foco:color-mix(in srgb, ' + a.acento + ' 18%, transparent)',
          '--color-dark-blue:var(--pro-acento)', '--color-light-blue:var(--pro-acento-suave)',
          '--color-widget-button:var(--pro-acento)', '--color-widget-accessories:var(--pro-acento)',
          '--color-widget-switch-primary:var(--pro-acento)', '--color-widget-switch-primary-hover:var(--pro-acento-hover)');
      }
      if (a.fondo) {
        if (oscuro(a.fondo)) {
          v.push('--pro-texto:#f3f4f6', '--pro-texto-2:color-mix(in srgb, #f3f4f6 78%, ' + a.fondo + ')',
            '--pro-texto-3:color-mix(in srgb, #f3f4f6 58%, ' + a.fondo + ')', 'color:var(--pro-texto)');
        }
        v.push('--pro-panel:' + a.fondo, '--pro-campo:color-mix(in srgb, var(--pro-texto) 6%, var(--pro-panel))');
        [['--pro-hover', 5], ['--pro-campo-2', 9], ['--pro-borde', 14], ['--pro-pista', 16], ['--pro-borde-fuerte', 24], ['--pro-rejilla', 10], ['--pro-apagado', 28]]
          .forEach(function (m) { v.push(m[0] + ':color-mix(in srgb, var(--pro-texto) ' + m[1] + '%, var(--pro-panel))'); });
        v.push('--color-widget-background:var(--pro-panel)', '--color-widget-plot-background:var(--pro-panel)',
          '--color-widget-plot-border:var(--pro-borde)', '--color-widget-input-border:var(--pro-borde-fuerte)',
          '--color-widget-select-border:var(--pro-borde-fuerte)', '--color-widget-accessories-neutral:var(--pro-borde-fuerte)',
          '--color-widget-switch-off:var(--pro-apagado)');
      }
      if (a.letra) { v.push('--pro-escala:' + (escalaActual / 100) * (a.letra / 100)); letras.push(w.id + ':' + a.letra); }
      if (v.length) { reglas.push(s + '{' + v.join(';') + '}'); }
      if (a.acento && el) {   // un botón de una vez, con contorno (blanco): el acento, en su texto y su borde
        reglas.push('html:not(.nlw-botones-relleno):not(.nlw-botones-suave) #' + CSS.escape(el.id) +
          '.netlogo-command:not(.netlogo-forever-button):not(.netlogo-disabled){color:var(--pro-acento) !important;' +
          'border-color:color-mix(in srgb, var(--pro-acento) 55%, var(--pro-panel)) !important}');
      }
      if (a.marco === false) {
        reglas.push(s.split(',').map(function (x) { return 'html ' + x; }).join(',') +
          '{background:transparent !important;border-color:transparent !important;box-shadow:none !important}');
      }
      if (el && modoDe(w, a)) {   // su texto, oculto; encima, el div.nlw-md
        reglas.push('#' + CSS.escape(el.id) + ' > .netlogo-output-area{visibility:hidden}');
        reglas.push('html #' + CSS.escape(el.id) + '{background:var(--pro-panel) !important;border-color:var(--pro-borde) !important}');
        if (w.type === 'textBox') {   // una nota: su texto es el del propio <pre>; la tabla, con el marco de los controles
          reglas.push('html #' + CSS.escape(el.id) + '{color:transparent !important;overflow:hidden;border:1px solid var(--pro-borde) !important;' +
            'border-radius:var(--widget-outer-radius, 10px) !important;box-shadow:var(--pro-sombra, none)}');
        }
      }
      if (a.visible === false) {
        reglas.push(s.split(',').map(function (x) { return 'html:not(.nlw-editando) ' + x; }).join(',') + '{display:none !important}');
        reglas.push(s.split(',').map(function (x) { return 'html.nlw-editando ' + x; }).join(',') + '{opacity:.35}');
      }
    });
    hojaAjustes.textContent = reglas.join('\n');
    salidasMarkdown();
    if (window.nlwGraficas) { nlwGraficas.aplicar(); }   // graficas-mas.js: las opciones de cada gráfica (ajuste «graf»)
    // una gráfica con otro tamaño de letra: Highcharts vuelve a medir sus textos
    var l = letras.join(',') + '|' + escalaActual;
    if (l !== letrasAntes) { letrasAntes = l; redibujarGraficas(); }
  }

  function elegirFichero(tipos, hecho) {
    var f = document.createElement('input');
    f.type = 'file'; f.accept = tipos; f.style.display = 'none';
    f.addEventListener('change', function () {
      var fichero = f.files && f.files[0];
      f.remove();
      if (fichero) { hecho(fichero); }
    });
    document.body.appendChild(f); f.click();
  }

  // --- Disposición ------------------------------------------------------------
  function widgets() { return session.widgetController.widgets(); }
  // Nombre ESTABLE de un control (el mismo que usa contenedores.js): tipo + variable, rótulo u orden; así lo
  // guardado no se aplica a otro control si el modelo gana o pierde controles. Si dos se llamaran igual, el
  // segundo lleva «#1», el tercero «#2»…
  function clave(w) {
    var ws = widgets();
    var base = function (o) {
      return o.type + ':' + (o.variable || (o.type !== 'textBox' && o.display) || o.source ||
        ('#' + ws.filter(function (x) { return x.type === o.type; }).indexOf(o)));
    };
    var b = base(w), iguales = ws.filter(function (o) { return base(o) === b; });
    var n = iguales.indexOf(w);
    return n > 0 ? b + '#' + n : b;
  }
  // Huella de la interfaz TAL COMO VIENE EN EL MODELO: etiqueta y coordenadas de cada control y la nota
  // @interfaz (no el código). Si cambia, lo guardado en el navegador era para otra versión del modelo.
  var huellaModelo = (function () {
    var h = null;
    return function () {
      if (h) { return h; }
      var texto = '';
      try {
        // el modelo tal como viene (nuevos.js puede haberle añadido controles guardados en el navegador)
        var doc = new DOMParser().parseFromString(window.nlwModeloOriginal || codigo.textContent, 'application/xml');
        var ws = doc.querySelector('widgets');
        Array.prototype.forEach.call(ws ? ws.children : [], function (e) {
          texto += e.tagName + ['x', 'y', 'width', 'height'].map(function (a) { return ',' + e.getAttribute(a); }).join('') + ';';
          if (e.tagName === 'note' && e.textContent.trim().indexOf('@interfaz') === 0) { texto += e.textContent.trim(); }
        });
      } catch (e) { texto = window.nlwModeloOriginal || (codigo ? codigo.textContent : ''); }
      var x = 5381;   // djb2
      for (var i = 0; i < texto.length; i++) { x = ((x << 5) + x + texto.charCodeAt(i)) | 0; }
      return (h = (x >>> 0).toString(16));
    };
  })();
  function widgetDe(el) {
    // un control nativo (id="netlogo-<tipo>-<n>") o la capa de otro aspecto (aspectos.js, data-widget="<n>")
    var m = el && el.dataset && el.dataset.widget ? [null, el.dataset.widget] : el && el.id && el.id.match(/^netlogo-[a-zA-Z]+-(\d+)$/);
    if (!m) { return null; }
    var id = +m[1];
    return widgets().find(function (w) { return w.id === id; }) || null;
  }
  function elementoDe(w) {
    return document.querySelector('.netlogo-widget-container > [id$="-' + w.id + '"].netlogo-widget');
  }
  function reajustarGrafica(el) {
    if (!window.Highcharts || !el) { return; }
    Highcharts.charts.forEach(function (g) { if (g && el.contains(g.renderTo)) { g.reflow(); } });
  }
  function colocar(w, p) {
    w.x = p.x; w.y = p.y;
    if (w.type !== 'view') { w.width = p.width; w.height = p.height; }
  }
  // el tamaño del contenedor: NetLogo Web lo recalcula (máximo de x + ancho, y + alto) solo en su
  // modo de edición; aquí, igual, tras cada cambio
  function ajustarContenedor() {
    var co = window.nlwContenedores;
    var ws = widgets().filter(function (w) { return !(co && co.excluido(w)); });   // no la nota @interfaz
    var e = co ? co.extension() : { width: 0, height: 0 };                      // y los marcos de contenedores.js
    // tal como se ven: sin los ocultos (pestaña cerrada, desplegable plegado) y lo que ha subido, más arriba
    var vista = function (w) { return co && co.vista ? co.vista(w) : { oculto: false, dx: 0, dy: 0 }; };
    ractive.set({
      width: Math.max.apply(Math, [e.width].concat(ws.map(function (w) {
        var v = vista(w); return v.oculto ? 0 : w.x + (v.dx || 0) + w.width + (w.type === 'plot' ? 3 : 0);
      }))),
      height: Math.max.apply(Math, [e.height].concat(ws.map(function (w) {
        var v = vista(w); return v.oculto ? 0 : w.y + w.height + (v.dy || 0);
      })))
    });
  }
  function actualizar() { ractive.update(); ajustarContenedor(); }
  function guardarPos(w) { guardado.pos[clave(w)] = { x: w.x, y: w.y, width: w.width, height: w.height }; guardar(); }
  // un aviso que desaparece solo
  var AVISO_MODELO = 'El modelo ha cambiado desde la última vez: se usan su disposición y sus pestañas; lo guardado en este navegador para la versión anterior se ha descartado.';
  var cajaAviso = null, plazoAviso = null;
  function aviso(texto) {      // si ya hay uno a la vista, se añade como otra línea
    if (!cajaAviso) {
      cajaAviso = document.createElement('div');
      cajaAviso.className = 'nlw-aviso';
      document.body.appendChild(cajaAviso);
    }
    if (Array.prototype.some.call(cajaAviso.children, function (l) { return l.textContent === texto; })) { return; }   // ya está
    var linea = document.createElement('div');
    linea.textContent = texto;
    cajaAviso.appendChild(linea);
    clearTimeout(plazoAviso);
    plazoAviso = setTimeout(function () {
      var c = cajaAviso;
      cajaAviso = null;
      c.classList.add('fuera');
      setTimeout(function () { c.remove(); }, 600);
    }, 7000);
  }
  function aplicarDisposicion() {
    // lo guardado era para otra versión del modelo: fuera, con aviso
    var h = huellaModelo();
    if (guardado.huella && guardado.huella !== h && Object.keys(guardado.pos).length) {
      guardado.pos = {};
      aviso(AVISO_MODELO);
    }
    guardado.huella = h;
    // lo guardado antes con el número del control (versiones anteriores de este script), a su nombre estable
    Object.keys(guardado.pos).forEach(function (k) {
      if (/^\d+$/.test(k)) {
        var w = widgets().find(function (o) { return o.id === +k; });
        if (w && !guardado.pos[clave(w)]) { guardado.pos[clave(w)] = guardado.pos[k]; }
        delete guardado.pos[k];
      }
    });
    guardar();
    widgets().forEach(function (w) {
      original[w.id] = original[w.id] || { x: w.x, y: w.y, width: w.width, height: w.height };
      var p = guardado.pos[clave(w)];
      if (p) { colocar(w, p); }
    });
    actualizar();
    document.querySelectorAll('.netlogo-plot').forEach(reajustarGrafica);
  }
  function restablecerDisposicion() {
    widgets().forEach(function (w) { if (original[w.id]) { colocar(w, original[w.id]); } });
    guardado.pos = {}; guardar(); actualizar();
    if (window.nlwContenedores) { nlwContenedores.restablecer(); }
    document.querySelectorAll('.netlogo-plot').forEach(reajustarGrafica);
  }
  var redondea = function (v) { return Math.round(v / REJILLA) * REJILLA; };

  // --- Exportar la disposición al .nlogox --------------------------------------
  // Parte del .nlogox que va dentro de la página (<script id="nlogo-code">) y cambia SOLO los atributos
  // x, y, width y height de cada control (del mundo, solo x e y: su tamaño sale de patchSize); el resto
  // del fichero queda igual, letra por letra. (session.getNlogo() de NetLogo Web lo rehace entero: cambia
  // la versión, el tamaño del mundo y el formato.) Los controles se numeran en el orden de <widgets>.
  var ETIQUETA = { view: 'view', slider: 'slider', button: 'button', monitor: 'monitor', plot: 'plot', 'switch': 'switch',
                   chooser: 'chooser', inputBox: 'input', textBox: 'note', output: 'output' };
  function ponAtributo(attrs, nombre, valor) {
    var re = new RegExp('(\\s' + nombre + '=")[^"]*(")');
    return re.test(attrs) ? attrs.replace(re, '$1' + valor + '$2') : attrs + ' ' + nombre + '="' + valor + '"';
  }
  function nlogoxConDisposicion() {
    if (window.nlwNuevos) { nlwNuevos.rehacer(); }   // los controles creados o editados y el código, al texto
    var xml = codigo.textContent;
    var a = xml.indexOf('<widgets>'), b = xml.lastIndexOf('</widgets>');
    if (a < 0 || b < 0) { throw new Error('no encuentro <widgets> en el modelo'); }
    a += '<widgets>'.length;
    // el n-ésimo control de <widgets> es el n-ésimo de widgets() (por id; si se quitó uno, ya no está en ninguno)
    var porOrden = widgets();
    var nivel = 0, n = 0;
    var dentro = xml.slice(a, b).replace(
      /<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<(\/?)([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g,
      function (todo, cierre, etiqueta, attrs, sola) {
        if (!etiqueta) { return todo; }                      // CDATA o comentario
        if (cierre) { nivel--; return todo; }
        if (nivel > 0) { if (!sola) { nivel++; } return todo; }   // dentro de un control (pen, choice…)
        if (!sola) { nivel++; }
        var w = porOrden[n++];
        if (!w) { return todo; }
        if (ETIQUETA[w.type] !== etiqueta) {
          throw new Error('el control ' + (n - 1) + ' es <' + etiqueta + '> en el modelo y ' + w.type + ' en la página');
        }
        attrs = ponAtributo(attrs, 'x', Math.round(w.x));
        attrs = ponAtributo(attrs, 'y', Math.round(w.y));
        if (w.type !== 'view') {
          attrs = ponAtributo(attrs, 'width', Math.round(w.width));
          attrs = ponAtributo(attrs, 'height', Math.round(w.height));
        }
        return '<' + etiqueta + attrs + sola + '>';
      });
    if (n !== widgets().length) { throw new Error('el modelo tiene ' + n + ' controles y la página ' + widgets().length); }
    // los contenedores (contenedores.js) van en la nota @interfaz: se cambia su texto o se añade al final
    var nota = window.nlwContenedores && nlwContenedores.nota();
    if (nota) {
      var texto = nota.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; });
      var re = /(<note\b[^>]*>)\s*@interfaz[\s\S]*?(<\/note>)/;
      if (re.test(dentro)) { dentro = dentro.replace(re, function (t, abre, cierra) { return abre + texto + cierra; }); }
      else {
        var abajo = Math.max.apply(Math, widgets().map(function (w) { return w.y + w.height; }));
        var fin = dentro.replace(/\s*$/, '');
        dentro = fin + '\n    <note x="20" y="' + (Math.round(abajo) + 20) + '" backgroundDark="0" fontSize="9" width="400" ' +
          'markdown="false" height="40" textColorDark="-1" textColorLight="-8355712" backgroundLight="0">' + texto +
          '</note>' + dentro.slice(fin.length);
      }
    }
    return xml.slice(0, a) + dentro + xml.slice(b);
  }
  function descargarNlogox() {
    if (window.nlwAbrir && nlwAbrir.activo()) { nlwAbrir.guardarComo(); return; }   // la página para abrir modelos
    var texto;
    try { texto = nlogoxConDisposicion(); }
    catch (e) { alert('No se ha podido exportar la disposición: ' + e.message); return; }
    var nombre = (codigo.getAttribute('data-filename') || 'modelo.nlogox').replace(/\.nlogo$/i, '.nlogox');
    var enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([texto], { type: 'application/xml;charset=utf-8' }));
    enlace.download = nombre;
    document.body.appendChild(enlace); enlace.click(); enlace.remove();
    setTimeout(function () { URL.revokeObjectURL(enlace.href); }, 1000);
  }
  window.nlwEditor = {
    nlogox: nlogoxConDisposicion, descargar: descargarNlogox,
    actualizar: function () { if (ractive) { actualizar(); } },
    guardarPos: function (w) { guardarPos(w); },
    clave: clave, huella: huellaModelo,
    // para graficas-mas.js: los ajustes de un control y cambiar uno (va a la nota @interfaz con los demás)
    ajustes: function (w) { return ajustesDe(w); }, ponerAjuste: function (w, k, v) { ponerAjuste(w, k, v); }, aviso: function (t) { aviso(t); }, AVISO_MODELO: AVISO_MODELO,
    icono: icono, botonIcono: botonIcono,
    aplicarAspecto: function () { aplicarAspecto(); }, repintarPanel: function () { pintarPanel(); }, cargarEstilo: cargarEstilo, elegirFichero: elegirFichero,
    // para temas.js: el estilo de ahora (solo lo que no vale lo de por defecto), ponerlo entero y los valores por defecto
    estilo: function () { return Object.assign({}, almacen()); }, ponerEstilo: ponerEstilo, POR_DEFECTO: POR_DEFECTO,
    cambiarEstilo: function (k, v) { cambiar(k, v); },
    // para nuevos.js
    elegir: function (w) { elegir(w ? (document.getElementById('nlw-aspecto-' + w.id) || elementoDe(w)) : null); },
    pintar: function () { pintarPanel(); },
    renombrarPos: function (viejo, nuevo) {
      if (!guardado.pos[viejo]) { return; }
      if (nuevo) { guardado.pos[nuevo] = guardado.pos[viejo]; }
      delete guardado.pos[viejo]; guardar();
    }
  };

  function enControl(ev) {
    if (!editando || !ev.target.closest || ev.target.closest('.nlw-panel, .nlw-boton')) { return null; }
    var el = ev.target.closest('.netlogo-widget-container > .netlogo-widget');
    return widgetDe(el) ? el : null;
  }
  function parar(ev) { if (enControl(ev)) { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); } }
  ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'keydown', 'focusin', 'wheel']
    .forEach(function (t) { window.addEventListener(t, parar, { capture: true, passive: false }); });

  window.addEventListener('pointerdown', function (ev) {
    var el = enControl(ev);
    if (!el) { return; }
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    var w = widgetDe(el), r = el.getBoundingClientRect();
    var redim = w.type !== 'view' && ev.clientX > r.right - ESQUINA && ev.clientY > r.bottom - ESQUINA;
    arrastre = { w: w, el: el, redim: redim, x0: ev.clientX, y0: ev.clientY,
                 p: { x: w.x, y: w.y, width: w.width, height: w.height } };
    elegir(el);
    mostrarMedida(ev);
  }, { capture: true });
  window.addEventListener('pointermove', function (ev) {
    if (!editando) { return; }
    if (!arrastre) {      // el cursor: mover o redimensionar
      var el = enControl(ev);
      if (el) {
        var r = el.getBoundingClientRect(), w = widgetDe(el);
        el.style.cursor = (w.type !== 'view' && ev.clientX > r.right - ESQUINA && ev.clientY > r.bottom - ESQUINA) ? 'nwse-resize' : 'move';
      }
      return;
    }
    var dx = ev.clientX - arrastre.x0, dy = ev.clientY - arrastre.y0, p = arrastre.p, w = arrastre.w;
    if (arrastre.redim) {
      w.width = Math.max(40, redondea(p.width + dx)); w.height = Math.max(30, redondea(p.height + dy));
    } else {
      w.x = Math.max(0, redondea(p.x + dx)); w.y = Math.max(0, redondea(p.y + dy));
    }
    actualizar();
    if (arrastre.redim) { reajustarGrafica(arrastre.el); }
    mostrarMedida(ev);
  }, { capture: true });
  window.addEventListener('pointerup', function (ev) {
    if (!arrastre) { return; }
    var w = arrastre.w;
    guardado.pos[clave(w)] = { x: w.x, y: w.y, width: w.width, height: w.height };
    guardar();
    reajustarGrafica(arrastre.el);
    arrastre = null;
    if (window.nlwContenedores) { nlwContenedores.soltado(w, ev); }   // ¿a una pestaña?
    medida.style.display = 'none';
  }, { capture: true });
  // flechas: mover el control elegido (Mayúsculas: de 10 en 10)
  window.addEventListener('keydown', function (ev) {
    if (!editando || !elegido || ev.target.closest('.nlw-panel, .nlw-cont, input, select, textarea')) { return; }
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (ev.key === 'Escape') { activarEdicion(false); return; }
    if (!d) { return; }
    ev.preventDefault();
    var w = widgetDe(elegido), n = ev.shiftKey ? REJILLA : 1;
    w.x = Math.max(0, w.x + d[0] * n); w.y = Math.max(0, w.y + d[1] * n);
    guardado.pos[clave(w)] = { x: w.x, y: w.y, width: w.width, height: w.height };
    guardar(); actualizar();
  }, { capture: true });

  var wElegido = null;   // el control elegido, para la sección «Control elegido» del panel
  function elegir(el) {
    if (elegido) { elegido.classList.remove('nlw-elegido'); }
    elegido = el;
    if (el) { el.classList.add('nlw-elegido'); }
    var w = el ? widgetDe(el) : null;
    if (w !== wElegido) { wElegido = w; if (w) { abrirSeccion('control', true); } pintarPanel(); }
  }
  function seccionControl() {
    var A = window.nlwAspectos, N = window.nlwNuevos;
    if (!wElegido || !editando) { return ''; }
    var w = wElegido, ops = A ? A.opciones(w) : [], a = (A && A.de(w)) || {};
    var nombre = esc(w.display || w.variable || (w.type === 'view' ? 'Mundo' : w.type));
    var pie = seccionAjustes(w) + (N ? N.botones(w) : '') + '</div>';     // nuevos.js: editar en NetLogo, quitar
    if (!ops.length) {
      return '<div class="nlw-sec"><div class="nlw-titulo">Control elegido</div><div class="nlw-ayuda"><b>' + nombre + '</b>' +
        (A && w.type !== 'view' ? ': este tipo de control no tiene otros aspectos (por ahora).' : '') + '</div>' + pie;
    }
    var h = '<div class="nlw-sec"><div class="nlw-titulo">Control elegido</div>' +
      '<div class="nlw-fila"><span>' + nombre + '</span><select data-clave="aspecto-control">' +
      [['', 'Normal']].concat(ops).map(function (o) {
        return '<option value="' + o[0] + '"' + ((a.tipo || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>';
    if (a.tipo === 'indicador') {
      h += '<div class="nlw-fila"><span>Mínimo / máximo</span><span><input type="number" data-clave="ind-min" value="' +
        (a.min != null ? a.min : '') + '" placeholder="0" class="nlw-num"> <input type="number" data-clave="ind-max" value="' +
        (a.max != null ? a.max : '') + '" placeholder="auto" class="nlw-num"></span></div>';
    }
    return h + '<div class="nlw-ayuda">Otro aspecto: el control de NetLogo sigue en el modelo; solo cambia cómo se ve aquí.</div>' + pie;
  }
  // los ajustes propios del control elegido
  function seccionAjustes(w) {
    var a = ajustesDe(w), letra = a.letra || 100, mundo = w.type === 'view';
    var color = function (k, nombre, defecto) {
      return '<div class="nlw-fila"><span>' + nombre + '</span><span class="nlw-color">' +
        (a[k] ? '<button class="nlw-quitar-color" data-ctlquitar="' + k + '" title="Como los demás">×</button>' : '') +
        '<input type="color" data-ctl="' + k + '" value="' + (a[k] || colorDe(defecto)) + '"></span></div>';
    };
    return (window.nlwGraficas ? nlwGraficas.seccion(w) : '') + '<div class="nlw-subtitulo">Solo este control</div>' +
      (mundo ? '' : color('acento', 'Acento', '--pro-acento') + color('fondo', 'Fondo', '--pro-panel') +
        '<div class="nlw-fila"><span>Tamaño de letra</span><span class="nlw-tam"><input type="range" min="80" max="160" step="10" value="' +
        letra + '" data-ctl="letra" title="Doble clic: 100 %"><output>' + letra + ' %</output></span></div>' +
        '<div class="nlw-fila"><span>Marco</span><button class="nlw-int ' + (a.marco === false ? '' : 'si') + '" data-accion="ctl-marco" ' +
        'title="Fondo, borde y sombra"></button></div>') +
      (w.type === 'output' && hayMarkdown() ? '<div class="nlw-fila"><span>Markdown</span><button class="nlw-int ' + (a.md ? 'si' : '') +
        '" data-accion="ctl-md" title="Lo que escribe el modelo (output-print…), interpretado como Markdown: # títulos, **negrita**, listas…"></button></div>' : '') +
      (w.type === 'output' ? '<div class="nlw-fila"><span>Tabla</span><button class="nlw-int ' + (a.tabla ? 'si' : '') +
        '" data-accion="ctl-tabla" title="Las líneas que empiezan por | (output-print &quot;| x | y |&quot;) se ven como una tabla: un clic en un título la ordena; se descarga en CSV"></button></div>' : '') +
      (w.type === 'output' || w.type === 'textBox' ? seccionAgentes(w, a) : '') +
      '<div class="nlw-fila"><span>Visible</span><button class="nlw-int ' + (a.visible === false ? '' : 'si') + '" data-accion="ctl-visible" ' +
      'title="Oculto: no se ve fuera del modo edición (su sitio queda libre)"></button></div>' +
      (Object.keys(a).length ? '<button class="nlw-accion" data-accion="ctl-quitar">Quitar los ajustes de este control</button>' : '');
  }
  // la tabla de agentes de una nota o de la salida: qué agentes, qué columnas, cuántos decimales (y el error, si lo hay)
  function seccionAgentes(w, a) {
    var g = a.agentes;
    var h = '<div class="nlw-fila"><span>Tabla de agentes</span><button class="nlw-int ' + (g ? 'si' : '') + '" data-accion="ctl-agentes" ' +
      'title="Una tabla viva: una fila por agente y una columna por expresión de NetLogo. Se ordena con un clic y se descarga en CSV"></button></div>';
    if (!g) { return h; }
    // lo que depende de la compilación (errores, líneas marcadas, variables) lo pone refrescarAg(), sin repintar el panel
    return h + '<div class="nlw-ag">' +
      '<label>Agentes<input type="text" data-ag="de" value="' + esc(g.de || '') + '" spellcheck="false" placeholder="turtles"></label>' +
      '<div class="nlw-ag-mal nlw-ag-mal-de"></div>' +
      '<label for="nlw-ag-cols">Columnas <span class="nlw-ag-ayuda">una por línea; «título: expresión» o solo la expresión</span></label>' +
      '<div class="nlw-ag-ed"><div class="nlw-ag-fondo" aria-hidden="true"><div></div></div>' +
      '<textarea id="nlw-ag-cols" data-ag="cols" rows="' + Math.max(4, Math.min(14, String(g.cols || '').split('\n').length + 1)) + '" spellcheck="false" placeholder="who&#10;energía: energia">' + esc(g.cols || '') + '</textarea></div>' +
      '<div class="nlw-ag-mal nlw-ag-mal-cols"></div>' +
      '<div class="nlw-ag-vars"></div>' +
      '<label class="nlw-ag-dec">Decimales<input type="number" min="0" max="8" data-ag="dec" value="' + (g.dec == null ? 2 : g.dec) + '"></label>' +
      '<div class="nlw-ag-error nlw-ag-general" hidden></div>' +
      '<div class="nlw-ayuda">Ejemplos: <code>turtles</code>, <code>sheep</code>, <code>patches with [pcolor = green]</code>. ' +
      'Columnas: <code>who</code>, <code>edad: edad</code>, <code>vecinas: count other turtles in-radius 2</code>. Una columna ' +
      '<code>color</code> lleva su muestra. Formato, al final de la línea tras <code>|</code>: <code>barra</code>, <code>calor</code>, ' +
      '<code>%</code> (de 0–1 a %) o <code>1 dec</code>; por ejemplo, <code>energía: energia | barra</code>. ' +
      'Se calcula dos veces por segundo; en NetLogo de escritorio se ve el texto del control.</div></div>';
  }
  // --- El panel de la tabla de agentes: los errores en su sitio y las variables, para añadirlas con un clic ----------
  var VARS_TORTUGA = ['who', 'color', 'heading', 'xcor', 'ycor', 'size', 'shape', 'label', 'label-color', 'breed', 'hidden?', 'pen-size', 'pen-mode'];
  var VARS_PARCELA = ['pxcor', 'pycor', 'pcolor', 'plabel', 'plabel-color'];
  var VARS_ENLACE = ['end1', 'end2', 'color', 'label', 'label-color', 'thickness', 'shape', 'tie-mode', 'breed', 'hidden?'];
  function razaDe(nombre) {
    try {
      var bs = world.breedManager.breeds(), n = String(nombre).toUpperCase();
      return Object.keys(bs).map(function (k) { return bs[k]; }).find(function (b) { return b.name === n; }) || null;
    } catch (e) { return null; }
  }
  // de qué son los agentes (tortugas, parcelas o enlaces) y de qué raza, para ofrecer sus variables. Se evalúa «de» (con
  // el generador auxiliar) una vez por texto; si aún no hay agentes, la raza sale de la primera palabra (sheep…).
  function tipoAg(o, de) {
    if (o.agTipo && o.agTipo.de === de) { return o.agTipo; }
    var t = o.agTipo = { de: de, tipo: null, raza: null };
    try {
      var r = compilarAux('(list is-turtle-set? (' + de + ') is-patch-set? (' + de + ') is-link-set? (' + de + '))')();
      t.tipo = r[0] ? 'tortuga' : r[1] ? 'parcela' : r[2] ? 'enlace' : null;
      if (t.tipo === 'tortuga' || t.tipo === 'enlace') {
        var rz = compilarAux('remove-duplicates [ (word breed) ] of (' + de + ')')();
        var nombre = rz.length === 1 ? rz[0] : rz.length === 0 ? (de.match(/^[^\s\[\]()]+/) || [''])[0] : null;
        var b = nombre && razaDe(nombre), enlace = !!(b && typeof b.isLinky === 'function' && b.isLinky());
        if (b && enlace === (t.tipo === 'enlace')) { t.raza = b; }
      }
    } catch (e) { }
    return t;
  }
  function gruposVars(t) {
    var C = session.compiler, sin = function (l, q) { return l.filter(function (v) { return q.indexOf(v) < 0; }); };
    var deRaza = function (b) { return b ? (b.varNames || []).slice() : []; };
    var propias = [], netlogo = [], parcela = [];
    if (t.tipo === 'tortuga') {
      propias = deRaza(razaDe('turtles')).concat(t.raza && t.raza.name !== 'TURTLES' ? deRaza(t.raza) : []);
      netlogo = VARS_TORTUGA;
      parcela = ['pxcor', 'pycor', 'pcolor', 'plabel'].concat(sin(C.listPatchVars(), VARS_PARCELA));
    } else if (t.tipo === 'parcela') {
      propias = sin(C.listPatchVars(), VARS_PARCELA); netlogo = VARS_PARCELA;
    } else if (t.tipo === 'enlace') {
      propias = deRaza(razaDe('links')).concat(t.raza && t.raza.name !== 'LINKS' ? deRaza(t.raza) : []);
      netlogo = VARS_ENLACE;
    }
    var min = function (l) { return l.map(function (s) { return String(s).toLowerCase(); }).filter(function (v, i, a) { return a.indexOf(v) === i; }); };
    return [{ t: 'Propias', v: min(propias), todas: true }, { t: 'De NetLogo', v: netlogo }, { t: 'De su parcela', v: min(parcela) }]
      .filter(function (g) { return g.v.length; });
  }
  var gruposAg = [];
  function varsHTML(o, txt) {
    var de = String((o.ag || {}).de || '').trim();
    gruposAg = [];
    if (!de || o.agErrDe) { return ''; }
    var t = tipoAg(o, de);
    if (t.tipo) { try { gruposAg = gruposVars(t); } catch (e) { } }
    if (!gruposAg.length) { return ''; }
    var hay = {};
    columnasDe(txt).forEach(function (c) { hay[c.e.trim().toLowerCase()] = true; });
    return '<div class="nlw-ag-vtit">Añadir una columna <span class="nlw-ag-ayuda">(otro clic la quita)</span></div>' +
      gruposAg.map(function (g, i) {
        return '<div class="nlw-ag-grupo"><span class="nlw-ag-gt">' + g.t + '</span>' + g.v.map(function (v) {
          return '<button type="button" class="nlw-ag-var' + (hay[v] ? ' si' : '') + '" data-accion="ag-var" data-var="' + esc(v) + '" aria-pressed="' + !!hay[v] + '">' + esc(v) + '</button>';
        }).join('') + (g.todas && g.v.length > 1 ? '<button type="button" class="nlw-ag-var nlw-ag-todas" data-accion="ag-todas" data-grupo="' + i + '">todas</button>' : '') + '</div>';
      }).join('');
  }
  var agMalas = {}, temporizadorAg = 0;   // las líneas con error (de la última compilación), para marcarlas al escribir
  function cajaAg() { return typeof panel !== 'undefined' && panel ? panel.querySelector('.nlw-ag') : null; }
  // detrás del textarea (transparente), las mismas líneas: las que tienen error, en rojo
  function pintarFondoAg(caja) {
    var ta = caja && caja.querySelector('textarea[data-ag=cols]'), f = caja && caja.querySelector('.nlw-ag-fondo > div');
    if (!ta || !f) { return; }
    f.innerHTML = ta.value.split('\n').map(function (l, n) { return '<div' + (agMalas[n] ? ' class="mal"' : '') + '>' + (esc(l) || ' ') + '</div>'; }).join('');
    f.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)';
    // una barra vertical (sin field-sizing, o más de 24 líneas) quita ancho al texto: el fondo, igual
    if (ta.clientWidth) { f.style.width = (ta.clientWidth - 14) + 'px'; }
  }
  function refrescarAg() {
    var caja = cajaAg();
    if (!caja || !wElegido) { return; }
    var o = salidasMd.find(function (x) { return x.w === wElegido; });
    if (!o || o.modo !== 'a') { return; }
    try { compilarAgentes(o); } catch (e) { }
    var ta = caja.querySelector('textarea[data-ag=cols]'), de = caja.querySelector('input[data-ag=de]'), malas = (o.agCols || []).filter(function (c) { return c.err || c.errRun; });
    agMalas = {};
    malas.forEach(function (c) { agMalas[c.n] = true; });
    de.classList.toggle('nlw-campo-mal', !!o.agErrDe);
    caja.querySelector('.nlw-ag-mal-de').textContent = o.agErrDe || '';
    caja.querySelector('.nlw-ag-mal-cols').innerHTML = malas.map(function (c) {
      return '<div><b>Línea ' + (c.n + 1) + '</b> · ' + esc(c.err ? c.err : 'al calcularla: ' + c.errRun) + '</div>';
    }).join('');
    var gen = caja.querySelector('.nlw-ag-general'), eg = o.agErrDe ? '' : (o.agError || o.agErrorRun || '');
    gen.textContent = eg; gen.hidden = !eg;
    pintarFondoAg(caja);
    var vars = caja.querySelector('.nlw-ag-vars'), hv = varsHTML(o, ta.value);
    if (vars.nlwH !== hv) { vars.nlwH = hv; vars.innerHTML = hv; }
  }
  function avisarPanelAg(o) { if (wElegido === o.w && cajaAg()) { refrescarAg(); } }
  function aplicarAg(k, v) {
    clearTimeout(temporizadorAg);
    if (!wElegido) { return; }
    var g = Object.assign({}, ajustesDe(wElegido).agentes || {});
    if (v == null) { delete g[k]; } else { g[k] = v; }
    ponerAjuste(wElegido, 'agentes', g);
    refrescarAg();
  }
  // un clic en una variable: la añade al final (o la quita, si ya es una columna); «todas»: las del grupo que faltan
  function agVar(v, grupo) {
    var caja = cajaAg(), ta = caja && caja.querySelector('textarea[data-ag=cols]');
    if (!ta || !wElegido) { return; }
    var es = function (l) { return columnaDe(l.trim(), 0).e.trim().toLowerCase(); };
    var lineas = ta.value.split('\n');
    while (lineas.length && !lineas[lineas.length - 1].trim()) { lineas.pop(); }
    if (grupo != null) {
      var g = gruposAg[grupo], hay = lineas.map(es);
      if (!g) { return; }
      g.v.forEach(function (x) { if (hay.indexOf(x) < 0) { lineas.push(x); } });
    } else if (lineas.some(function (l) { return l.trim() && es(l) === v; })) {
      lineas = lineas.filter(function (l) { return !(l.trim() && es(l) === v); });
    } else { lineas.push(v); }
    ta.value = lineas.join('\n');
    aplicarAg('cols', ta.value);
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function activarEdicion(si) {
    editando = si;
    document.documentElement.classList.toggle('nlw-editando', si);
    if (!si) {
      elegir(null);
      document.querySelectorAll('.netlogo-widget-container > .netlogo-widget').forEach(function (el) { el.style.cursor = ''; });
    }
    pintarPanel();
  }

  // --- Iconos del panel -------------------------------------------------------
  // Botones con icono: el nombre va en title (lo que sale al pasar el ratón) y en un texto oculto (nlw-sr: lectores de
  // pantalla, y para que textContent siga dando el nombre). Los otros scripts los usan con nlwEditor.botonIcono().
  var ICONOS = {
    // controles de NetLogo
    button: '<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M9 12h6"/>',
    slider: '<path d="M3 12h18"/><circle cx="9" cy="12" r="3" fill="currentColor"/>',
    switch: '<rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="16" cy="12" r="2.6" fill="currentColor"/>',
    chooser: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.5 12h6M15 10.8l1.6 1.6 1.6-1.6"/>',
    inputBox: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 9v6M6.5 9h3M6.5 15h3"/>',
    monitor: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h4"/><path d="M7 14.5h9" stroke-width="2.6"/>',
    plot: '<path d="M4 4v16h16"/><path d="M7 15l4-5 3 3 5-6"/>',
    output: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>',
    textBox: '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8 12h8M8 16h6"/>',
    // contenedores
    pestanas: '<path d="M3 9h18v11H3z"/><path d="M3 9V5h7v4M10 9V6h6v3"/>',
    desplegable: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M14.5 6.2l1.5 1.6 1.5-1.6"/>',
    columnas: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
    'barra-h': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18"/><path d="M6 6.8h.01M9 6.8h.01M12 6.8h.01" stroke-width="2.6"/>',
    'barra-v': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9.5 4v16"/><path d="M6.2 8h.01M6.2 11h.01M6.2 14h.01" stroke-width="2.6"/>',
    // acciones
    restablecer: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5"/>',
    descargar: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
    cargar: '<path d="M12 15V4M7 9l5-5 5 5"/><path d="M5 20h14"/>',
    editar: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
    quitar: '<path d="M4 7h16M9.5 7V4h5v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    // secciones
    disposicion: '<path d="M12 3v18M3 12h18M9.5 5.5L12 3l2.5 2.5M9.5 18.5L12 21l2.5-2.5M5.5 9.5L3 12l2.5 2.5M18.5 9.5L21 12l-2.5 2.5"/>',
    temas: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.1-4-7.6-9-7.6z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="14.5" cy="7" r="1.2"/>',
    publicar: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
    contenedores: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="18" height="8" rx="1.5"/>',
    control: '<path d="M5 3l14 7-6 2-2 6z"/>',
    nuevos: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/>',
    cabecera: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><path d="M3 14.5h18M3 18.5h12" stroke-opacity=".45"/>',
    paneles: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16M16.5 8h2M16.5 11h2"/>',
    aspecto: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.3-1.7-.4-1.1.3-2.3 1.5-2.3H17a4 4 0 0 0 4-4c0-5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    mundo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.7 5.5 3.7 9s-1.2 6.5-3.7 9M12 3C9.5 5.5 8.3 8.5 8.3 12s1.2 6.5 3.7 9"/>',
    flecha: '<path d="M9 6l6 6-6 6"/>'
  };
  function icono(k, t) {
    return '<svg viewBox="0 0 24 24" width="' + (t || 18) + '" height="' + (t || 18) + '" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[k] || '') + '</svg>';
  }
  // atributos: {accion: 'x', tipo: 'slider'…} → data-accion="x" data-tipo="slider"
  function botonIcono(k, nombre, datos, clase) {
    var d = Object.keys(datos || {}).map(function (n) { return ' data-' + n + '="' + esc(datos[n]) + '"'; }).join('');
    return '<button type="button" class="nlw-icono-b' + (clase ? ' ' + clase : '') + '"' + d + ' data-tip="' + esc(nombre) + '">' +
      icono(k) + '<span class="nlw-sr">' + esc(nombre) + '</span></button>';
  }
  var filaIconos = function (botones) { return '<div class="nlw-iconos">' + botones.join('') + '</div>'; };
  var comoSeUsa = function (texto) { return '<details class="nlw-como"><summary>Cómo se usa</summary><div class="nlw-ayuda">' + texto + '</div></details>'; };

  // el nombre de un botón con icono (data-tip), enseguida y fuera del panel (que se desplaza y lo cortaría)
  var tip = null, plazoTip = null;
  function ponerTip(b) {
    clearTimeout(plazoTip);
    if (!b) { if (tip) { tip.style.display = 'none'; } return; }
    plazoTip = setTimeout(function () {
      if (!b.isConnected) { return; }
      if (!tip) { tip = document.createElement('div'); tip.className = 'nlw-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
      tip.textContent = b.dataset.tip; tip.style.display = 'block';
      var r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      var x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8)), y = r.bottom + 6;
      if (y + h > window.innerHeight - 8) { y = r.top - h - 6; }
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    }, 200);
  }
  document.addEventListener('mouseover', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-tip]');
    ponerTip(b && b.closest('.nlw-panel') ? b : null);
  });
  ['mousedown', 'scroll', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { ponerTip(null); }, true); });

  // --- Secciones plegables ------------------------------------------------------
  // Cada sección del panel (las de este fichero y las de los otros: <div class="nlw-sec"><div class="nlw-titulo">…)
  // se convierte, después de pintarlo, en una cabecera con icono y flecha y un cuerpo que se pliega. Cuáles están
  // abiertas es cosa de quien mira (localStorage nlw-panel), no del modelo.
  var SECCIONES = {
    'Disposición': 'disposicion', 'Contenedores': 'contenedores', 'Control elegido': 'control', 'Añadir un control': 'nuevos',
    'Cabecera': 'cabecera', 'Paneles de NetLogo': 'paneles', 'Aspecto': 'aspecto', 'Mundo': 'mundo', 'Publicar': 'publicar', 'Temas': 'temas'
  };
  var ABIERTAS_DE_INICIO = { disposicion: true, control: true };
  var prefPanel = (function () { try { return JSON.parse(localStorage.getItem('nlw-panel')) || {}; } catch (e) { return {}; } })();
  prefPanel.abiertas = prefPanel.abiertas || {};
  var abierta = function (k) { return k in prefPanel.abiertas ? prefPanel.abiertas[k] : !!ABIERTAS_DE_INICIO[k]; };
  function abrirSeccion(k, si) {
    prefPanel.abiertas[k] = si;
    try { localStorage.setItem('nlw-panel', JSON.stringify(prefPanel)); } catch (e) { }
  }
  function plegables() {
    panel.querySelectorAll('.nlw-sec').forEach(function (sec) {
      var tit = sec.firstElementChild;
      if (!tit || !tit.classList.contains('nlw-titulo')) { return; }
      var nombre = tit.textContent.trim(), k = SECCIONES[nombre] || nombre.toLowerCase().replace(/\s+/g, '-');
      var cuerpo = document.createElement('div');
      cuerpo.className = 'nlw-sec-cuerpo';
      while (tit.nextSibling) { cuerpo.appendChild(tit.nextSibling); }
      var cab = document.createElement('button');
      cab.type = 'button';
      cab.className = 'nlw-sec-cab';
      cab.dataset.sec = k;
      cab.setAttribute('aria-expanded', String(abierta(k)));
      cab.innerHTML = '<span class="nlw-sec-ico">' + icono(ICONOS[k] ? k : 'contenedores', 16) + '</span><span class="nlw-sec-nombre">' +
        esc(nombre) + '</span><span class="nlw-sec-flecha">' + icono('flecha', 14) + '</span>';
      tit.replaceWith(cab);
      sec.appendChild(cuerpo);
      sec.classList.add('nlw-plegable');
      sec.classList.toggle('nlw-plegada', !abierta(k));
    });
  }

  // --- Interfaz del editor ----------------------------------------------------
  var estilo = document.createElement('style');
  estilo.textContent = [
    '.nlw-boton{position:fixed;right:18px;bottom:18px;z-index:9999;display:flex;align-items:center;gap:8px;',
    ' padding:9px 14px;border-radius:999px;border:1px solid var(--pro-borde);background:var(--pro-panel);',
    ' color:var(--pro-texto);font:600 13px var(--pro-letra);box-shadow:0 4px 14px rgba(16,24,40,.14);cursor:pointer}',
    '.nlw-boton:hover{background:var(--pro-hover)}',
    '.nlw-boton svg{width:16px;height:16px}',
    '.nlw-panel{position:fixed;top:16px;right:16px;z-index:9999;width:292px;max-height:calc(100vh - 32px);overflow:auto;',
    ' background:var(--pro-panel);color:var(--pro-texto);border:1px solid var(--pro-borde);border-radius:12px;',
    ' box-shadow:0 12px 32px rgba(16,24,40,.18);font:13px/1.4 var(--pro-letra);display:none}',
    '.nlw-panel.abierto{display:block}',
    '.nlw-cab{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;font-weight:600;font-size:14px}',
    '.nlw-cerrar{border:0;background:none;color:var(--pro-texto-3);font-size:18px;cursor:pointer;line-height:1}',
    '.nlw-cab-der{display:flex;align-items:center;gap:8px}.nlw-cab-ed{font:500 12px var(--pro-letra);color:var(--pro-texto-2)}',
    '.nlw-cab .nlw-cerrar{margin-left:6px}',
    '.nlw-sec{padding:10px 16px 12px;border-top:1px solid var(--pro-borde)}',
    '.nlw-titulo{font-size:10.5px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--pro-texto-3);margin-bottom:8px}',
    // secciones plegables
    '.nlw-sec.nlw-plegable{padding:0}',
    '.nlw-sec-cab{display:flex;align-items:center;gap:9px;width:100%;box-sizing:border-box;padding:11px 12px 11px 16px;border:0;',
    ' background:none;color:var(--pro-texto);font:600 13px var(--pro-letra);text-align:left;cursor:pointer}',
    '.nlw-sec-cab:hover{background:var(--pro-hover)}',
    '.nlw-sec-ico{display:flex;color:var(--pro-acento)}.nlw-sec-nombre{flex:1}',
    '.nlw-sec-flecha{display:flex;color:var(--pro-texto-3);transform:rotate(90deg);transition:transform .15s}',
    '.nlw-plegada .nlw-sec-flecha{transform:none}',
    '.nlw-sec-cuerpo{padding:0 16px 12px}.nlw-sec-cuerpo > :first-child{margin-top:2px}',
    '.nlw-plegada .nlw-sec-cuerpo{display:none}',
    // botones con icono
    '.nlw-panel button svg,.nlw-panel button span{pointer-events:none}',
    '.nlw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '.nlw-iconos{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}',
    '.nlw-icono-b{display:grid;place-items:center;width:42px;height:34px;padding:0;border:1px solid var(--pro-borde-fuerte);border-radius:8px;',
    ' background:var(--pro-panel);color:var(--pro-texto-2);cursor:pointer}',
    '.nlw-icono-b:hover{border-color:var(--pro-acento);color:var(--pro-acento)}',
    '.nlw-icono-b.nlw-principal{background:var(--pro-acento);border-color:var(--pro-acento);color:#fff}',
    '.nlw-icono-b.nlw-principal:hover{background:var(--pro-acento-hover);color:#fff}',
    '.nlw-icono-b.nlw-peligro:hover{border-color:var(--pro-activo)}',
    '.nlw-fila .nlw-iconos{margin:0;gap:4px}.nlw-fila .nlw-icono-b{width:34px;height:28px}',
    '.nlw-como summary{margin-top:8px;font-size:11.5px;color:var(--pro-texto-3);cursor:pointer;user-select:none}',
    '.nlw-como summary:hover{color:var(--pro-acento)}.nlw-como .nlw-ayuda{margin-top:6px}',
    '.nlw-tip{position:fixed;z-index:10001;display:none;max-width:240px;padding:5px 9px;border-radius:6px;background:#111827;color:#fff;',
    ' font:500 12px/1.35 var(--pro-letra);box-shadow:0 4px 12px rgba(0,0,0,.25);pointer-events:none}',
    '.nlw-fila{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0}',
    '.nlw-fila > span{color:var(--pro-texto-2)}',
    '.nlw-ayuda{font-size:11.5px;color:var(--pro-texto-3);margin:4px 0 8px}',
    // el panel y sus etiquetas, siempre con la letra del sistema: no cambian con la letra ni la familia del modelo
    '.nlw-panel,.nlw-tip{--pro-letra:' + LETRAS.sistema + '}',
    '.nlw-sub{margin:2px 0 6px;font-size:11.5px;font-weight:600;color:var(--pro-texto-2)}',
    '.nlw-seg.nlw-familias{display:grid;grid-template-columns:repeat(3, 1fr);gap:6px;width:100%;box-sizing:border-box;margin-bottom:10px;padding:0;background:none}',
    '.nlw-familias button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px 5px !important;border:1px solid var(--pro-borde) !important;',
    ' border-radius:8px !important;background:var(--pro-panel) !important;font:500 11px var(--pro-letra) !important;color:var(--pro-texto-2) !important}',
    '.nlw-familias button:hover{border-color:var(--pro-borde-fuerte) !important}',
    '.nlw-familias button.si{border-color:var(--pro-acento) !important;box-shadow:0 0 0 2px var(--pro-acento-suave) !important;color:var(--pro-texto) !important}',
    '.nlw-familias svg,.nlw-familias span{pointer-events:none}',
    '.nlw-seg{display:inline-flex;background:var(--pro-campo-2);border-radius:7px;padding:2px}',
    '.nlw-seg button{border:0;background:none;color:var(--pro-texto-2);font:500 12px var(--pro-letra);padding:4px 9px;border-radius:5px;cursor:pointer}',
    '.nlw-seg button.si{background:var(--pro-panel);color:var(--pro-texto);box-shadow:0 1px 2px rgba(16,24,40,.12)}',
    '.nlw-muestras{display:flex;gap:6px;align-items:center}',
    '.nlw-muestras button{width:20px;height:20px;border-radius:50%;border:2px solid var(--pro-panel);cursor:pointer;box-shadow:0 0 0 1px var(--pro-borde-fuerte)}',
    '.nlw-muestras button.si{box-shadow:0 0 0 2px var(--pro-texto)}',
    '.nlw-muestras input{width:24px;height:24px;padding:0;border:0;background:none;cursor:pointer}',
    '.nlw-panel select{font:13px var(--pro-letra);color:var(--pro-texto);background:var(--pro-campo);border:1px solid var(--pro-borde-fuerte);border-radius:6px;padding:3px 6px}',
    '.nlw-panel input[type=range]{width:120px;accent-color:var(--pro-acento)}',
    '.nlw-int{position:relative;width:34px;height:20px;border-radius:10px;border:0;background:var(--pro-apagado);cursor:pointer;transition:background .15s}',
    '.nlw-int::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:left .15s}',
    '.nlw-int.si{background:var(--pro-acento)}.nlw-int.si::after{left:16px}',
    '.nlw-accion{width:100%;margin-top:6px;padding:7px 10px;border-radius:7px;border:1px solid var(--pro-borde-fuerte);background:var(--pro-panel);color:var(--pro-texto);font:600 12.5px var(--pro-letra);cursor:pointer}',
    '.nlw-accion:hover{background:var(--pro-hover)}',
    '.nlw-pie{padding:10px 16px 14px;border-top:1px solid var(--pro-borde);font-size:11px;color:var(--pro-texto-3)}',
    '.nlw-masop{margin-top:6px}',
    '.nlw-subtitulo{margin:12px 0 2px;font-size:11px;font-weight:600;color:var(--pro-texto-3)}',
    // la salida con Markdown: como una nota con Markdown (pro.css, sección 5)
    '.nlw-md{position:absolute;inset:0;overflow:auto;box-sizing:border-box;padding:calc(10px * var(--pro-densidad, 1)) calc(14px * var(--pro-densidad, 1));',
    ' font-family:var(--pro-letra);font-size:calc(12.5px * var(--pro-escala, 1));line-height:1.5;color:var(--pro-texto-2);white-space:normal}',
    '.nlw-md > :first-child{margin-top:0}',
    '.nlw-md:empty::before{content:"SALIDA";font-size:calc(10px * var(--pro-escala, 1));font-weight:600;letter-spacing:.08em;color:var(--pro-texto-3)}',
    '.nlw-md h1,.nlw-md h2,.nlw-md h3,.nlw-md h4{color:var(--pro-texto);font-weight:600;letter-spacing:-.01em;margin:.5em 0 .35em;line-height:1.25}',
    '.nlw-md h1{font-size:calc(17px * var(--pro-escala, 1))}.nlw-md h2{font-size:calc(15px * var(--pro-escala, 1))}',
    '.nlw-md h3{font-size:calc(13.5px * var(--pro-escala, 1))}',
    '.nlw-md h4{font-size:calc(12.5px * var(--pro-escala, 1));text-transform:uppercase;letter-spacing:.05em;color:var(--pro-texto-3)}',
    '.nlw-md p{margin:.35em 0}.nlw-md ul,.nlw-md ol{margin:.35em 0;padding-left:1.3em}.nlw-md li{margin:.15em 0}',
    '.nlw-md li::marker{color:var(--pro-acento);font-weight:600}',
    '.nlw-md strong{color:var(--pro-texto);font-weight:600}',
    '.nlw-md a{color:var(--pro-acento);text-decoration:none;border-bottom:1px solid var(--pro-acento-suave)}',
    '.nlw-md code{font-family:var(--pro-mono);font-size:.92em;background:var(--pro-campo-2);color:var(--pro-texto);padding:1px 5px;border-radius:4px}',
    '.nlw-md pre{background:var(--pro-campo-2);padding:8px 10px;border-radius:6px;overflow:auto}.nlw-md pre code{background:none;padding:0}',
    '.nlw-md blockquote{margin:.4em 0;padding:2px 0 2px 10px;border-left:3px solid var(--pro-acento-suave);color:var(--pro-texto-3)}',
    '.nlw-md hr{border:0;border-top:1px solid var(--pro-borde);margin:.6em 0}',
    '.nlw-md table{border-collapse:collapse;margin:.4em 0}.nlw-md th,.nlw-md td{border:1px solid var(--pro-borde);padding:2px 8px}',
    // la salida como tabla
    '.nlw-md .nlw-tx{white-space:pre-wrap;margin:.2em 0 .5em;color:var(--pro-texto-2)}',
    '.nlw-md table.nlw-tabla{width:100%;border-collapse:separate;border-spacing:0;margin:.2em 0 .4em;font-variant-numeric:tabular-nums;',
    ' font-size:calc(12px * var(--pro-escala, 1));line-height:1.35}',
    '.nlw-md .nlw-tabla th,.nlw-md .nlw-tabla td{border:0;border-bottom:1px solid var(--pro-borde);padding:calc(3px * var(--pro-densidad, 1)) 8px;text-align:left;white-space:nowrap}',
    '.nlw-md.nlw-md-t{padding-top:0}.nlw-md.nlw-md-t > :first-child{margin-top:calc(8px * var(--pro-densidad, 1))}.nlw-md.nlw-md-t > table:first-child{margin-top:0}',
    '.nlw-md .nlw-tabla th{position:sticky;top:0;z-index:1;background:var(--pro-panel);color:var(--pro-texto-3);',
    ' font-weight:600;font-size:calc(10.5px * var(--pro-escala, 1));letter-spacing:.04em;text-transform:uppercase;cursor:pointer;user-select:none;',
    ' border-bottom:1.5px solid var(--pro-borde-fuerte)}',
    'html.nlw-sin-versales .nlw-md .nlw-tabla th{text-transform:none;letter-spacing:0}',
    '.nlw-md .nlw-tabla th:hover{color:var(--pro-texto)}',
    '.nlw-md .nlw-tabla th[aria-sort]{color:var(--pro-acento)}',
    '.nlw-md .nlw-tabla .n{text-align:right}',
    '.nlw-md .nlw-tabla td.nlw-ag-conbarra{position:relative}',
    '.nlw-ag-barra{position:absolute;left:3px;top:4px;bottom:4px;min-width:2px;border-radius:3px;pointer-events:none;',
    ' background:color-mix(in srgb, var(--pro-acento) 26%, transparent)}',
    '.nlw-ag-v{position:relative}',
    '.nlw-md .nlw-tabla td{color:var(--pro-texto)}',
    '.nlw-md .nlw-tabla tbody tr:nth-child(even) td{background:color-mix(in srgb, var(--pro-texto) 3%, var(--pro-panel))}',
    '.nlw-md .nlw-tabla tbody tr:hover td{background:var(--pro-hover)}',
    '.nlw-md .nlw-tabla tr.nlw-ag-fila{cursor:pointer}',
    '.nlw-md .nlw-tabla tbody tr.nlw-ag-sel td{background:color-mix(in srgb, var(--pro-acento) 16%, var(--pro-panel));color:var(--pro-texto)}',
    '.nlw-md .nlw-tabla tbody tr.nlw-ag-sel td:first-child{box-shadow:inset 3px 0 0 var(--pro-acento)}',
    '.nlw-foco{position:absolute;pointer-events:none;z-index:5;box-sizing:border-box;border:3px solid var(--pro-acento, #2563eb);border-radius:50%;',
    'transform:translate(-50%, -50%);box-shadow:0 0 0 2px rgba(255,255,255,.9), 0 0 10px 2px rgba(0,0,0,.45);animation:nlw-foco 1.4s ease-in-out infinite}',
    '.nlw-foco.nlw-foco-p{border-radius:2px}',
    '@keyframes nlw-foco{50%{box-shadow:0 0 0 5px rgba(255,255,255,.55), 0 0 16px 4px rgba(0,0,0,.35)}}',
    'html.nlw-editando .nlw-foco{display:none}',
    '.nlw-ord{display:inline-block;width:1em;margin-left:2px;font-size:.8em}',
    '.nlw-tabla-nota{font-size:calc(10.5px * var(--pro-escala, 1));color:var(--pro-texto-3)}.nlw-tabla-nota:empty{display:none}',
    // la tabla de agentes (y su sección del panel)
    '.nlw-md .nlw-ag-n{margin:calc(6px * var(--pro-densidad, 1)) 0 calc(2px * var(--pro-densidad, 1));font-size:calc(10.5px * var(--pro-escala, 1));color:var(--pro-texto-3)}',
    '.nlw-ag-color{display:inline-block;width:.8em;height:.8em;border-radius:3px;margin-right:6px;vertical-align:-1px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}',
    '.nlw-md .nlw-ag-error{margin-top:8px;padding:6px 9px;border-radius:6px;background:color-mix(in srgb, #dc2626 10%, var(--pro-panel));color:#b91c1c;',
    ' font-size:calc(11.5px * var(--pro-escala, 1));white-space:normal}',
    '.nlw-ag{display:flex;flex-direction:column;gap:7px;margin:4px 0 8px;padding:9px 10px;border:1px solid var(--pro-borde);border-radius:8px;background:var(--pro-campo)}',
    '.nlw-ag label{display:flex;flex-direction:column;gap:3px;font-size:11.5px;font-weight:600;color:var(--pro-texto-2)}',
    '.nlw-ag input,.nlw-ag textarea{font:12px/1.4 var(--pro-mono);padding:5px 7px;border:1px solid var(--pro-borde-fuerte);border-radius:6px;',
    ' background:var(--pro-panel);color:var(--pro-texto);box-sizing:border-box;width:100%;resize:vertical}',
    '.nlw-ag input:focus,.nlw-ag textarea:focus{outline:none;border-color:var(--pro-acento);box-shadow:0 0 0 3px var(--pro-foco)}',
    '.nlw-ag .nlw-ag-dec{flex-direction:row;align-items:center;justify-content:space-between}.nlw-ag .nlw-ag-dec input{width:64px}',
    '.nlw-ag-ayuda{font-weight:400;color:var(--pro-texto-3)}',
    '.nlw-ag .nlw-ag-error{padding:6px 8px;border-radius:6px;background:color-mix(in srgb, #dc2626 10%, var(--pro-panel));color:#b91c1c;font-size:11.5px}',
    '.nlw-ag code{font-family:var(--pro-mono);font-size:.95em}',
    '.nlw-ag-ed{position:relative;margin-top:-4px}',
    // el campo crece con lo escrito (field-sizing; sin él, las filas del principio) y parte las líneas largas, igual que su fondo
    '.nlw-ag .nlw-ag-ed textarea{position:relative;z-index:1;display:block;background:transparent;white-space:pre-wrap;overflow-wrap:anywhere;',
    ' overflow-x:hidden;field-sizing:content;min-height:5.2em;max-height:24em;resize:none}',
    '.nlw-ag-fondo{position:absolute;inset:0;overflow:hidden;box-sizing:border-box;padding:5px 7px;border:1px solid transparent;border-radius:6px;',
    ' background:var(--pro-panel);font:12px/1.4 var(--pro-mono);color:transparent;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none}',

    '.nlw-ag-fondo .mal{margin:0 -7px;padding:0 7px;background:color-mix(in srgb, #dc2626 13%, transparent);box-shadow:inset 3px 0 0 #dc2626}',
    '.nlw-ag .nlw-campo-mal{border-color:#dc2626}',
    '.nlw-ag-mal{margin-top:-3px;font-size:11px;line-height:1.35;color:#b91c1c}.nlw-ag-mal:empty{display:none}',
    '.nlw-ag-mal > div + div{margin-top:2px}',
    '.nlw-ag-vars:empty{display:none}',
    '.nlw-ag-vtit{font-size:11.5px;font-weight:600;color:var(--pro-texto-2);margin-bottom:3px}',
    '.nlw-ag-grupo{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-top:4px}',
    '.nlw-ag-gt{flex:0 0 100%;font-size:10.5px;color:var(--pro-texto-3)}',
    '.nlw-ag-var{font:11px/1 var(--pro-mono);padding:4px 7px;border:1px solid var(--pro-borde-fuerte);border-radius:999px;background:var(--pro-panel);',
    ' color:var(--pro-texto-2);cursor:pointer}',
    '.nlw-ag-var:hover{border-color:var(--pro-acento);color:var(--pro-texto)}',
    '.nlw-ag-var.si{background:color-mix(in srgb, var(--pro-acento) 14%, var(--pro-panel));border-color:var(--pro-acento);color:var(--pro-acento)}',
    '.nlw-ag-var.nlw-ag-todas{font-family:inherit;border-style:dashed}',
    '.nlw-md .nlw-ag-avisos{margin:6px 0 4px;padding:5px 8px}.nlw-ag-avisos > div + div{margin-top:3px}',
    '.nlw-tbar{position:absolute;top:5px;right:5px;z-index:3;opacity:0;transition:opacity .15s}',
    '.netlogo-output-widget:hover > .nlw-tbar,.netlogo-text-box:hover > .nlw-tbar{opacity:1}html.nlw-editando .nlw-tbar{display:none}',
    '.nlw-tbar button{display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border-radius:6px;cursor:pointer;',
    ' border:1px solid var(--pro-borde);background:var(--pro-panel);color:var(--pro-texto-3);box-shadow:0 1px 2px rgba(16,24,40,.06)}',
    '.nlw-tbar button:hover{color:var(--pro-acento);border-color:var(--pro-acento)}',
    '.nlw-tam{display:flex;align-items:center;gap:6px}',
    '.nlw-tam input[type=range]{width:92px !important}',
    '.nlw-tam output{min-width:38px;text-align:right;font-variant-numeric:tabular-nums;color:var(--pro-texto-2);font-size:12px}',
    '.nlw-masop summary{cursor:pointer;color:var(--pro-acento);font-weight:600;font-size:12px;padding:4px 0;list-style-position:inside}',
    '.nlw-color{display:flex;align-items:center;gap:6px}',
    '.nlw-color input{width:34px;height:22px;padding:0;border:1px solid var(--pro-borde-fuerte);border-radius:5px;background:none;cursor:pointer}',
    '.nlw-quitar-color{border:0;background:none;color:var(--pro-texto-3);font-size:15px;line-height:1;cursor:pointer;padding:0 2px}',
    '.nlw-quitar-color:hover{color:var(--pro-activo)}',
    // «Más opciones»: botones, bordes y rótulos
    'html.nlw-parado .netlogo-forever-button:not(.netlogo-active):not(.netlogo-disabled){background:var(--pro-parado) !important;',
    ' border-color:color-mix(in srgb, var(--pro-parado) 62%, var(--pro-acento)) !important}',
    'html.nlw-parado .netlogo-forever-button:not(.netlogo-active):not(.netlogo-disabled):hover{',
    ' background:color-mix(in srgb, var(--pro-parado) 85%, var(--pro-acento)) !important}',
    'html.nlw-parado-claro .netlogo-forever-button:not(.netlogo-active):not(.netlogo-disabled),',
    'html.nlw-parado-claro .netlogo-forever-button:not(.netlogo-active):not(.netlogo-disabled) .netlogo-label{color:var(--pro-texto) !important}',
    'html.nlw-parado-claro .netlogo-forever-button:not(.netlogo-active):not(.netlogo-disabled) .netlogo-forever-icon{filter:none;opacity:.7}',
    '.nlw-botones-relleno .netlogo-button.netlogo-command:not(.netlogo-forever-button):not(.netlogo-disabled){',
    ' background:var(--pro-acento) !important;color:#fff !important;border-color:transparent !important}',
    '.nlw-botones-relleno .netlogo-button.netlogo-command:not(.netlogo-forever-button):not(.netlogo-disabled):hover{background:var(--pro-acento-hover) !important}',
    '.nlw-botones-suave .netlogo-button.netlogo-command:not(.netlogo-disabled):not(.netlogo-active){',
    ' background:var(--pro-acento-suave) !important;color:color-mix(in srgb, var(--pro-acento) 80%, var(--pro-texto)) !important;',
    ' border-color:transparent !important;box-shadow:none !important}',
    '.nlw-botones-suave .netlogo-button.netlogo-command:not(.netlogo-disabled):not(.netlogo-active):hover{',
    ' background:color-mix(in srgb, var(--pro-acento) 30%, var(--pro-panel)) !important}',
    '.nlw-sin-bordes .netlogo-slider,.nlw-sin-bordes .netlogo-monitor,.nlw-sin-bordes .netlogo-plot,.nlw-sin-bordes .netlogo-switcher,',
    '.nlw-sin-bordes .netlogo-chooser,.nlw-sin-bordes .netlogo-input-box,.nlw-sin-bordes .nlw-cont,.nlw-sin-bordes .nlw-cabecera,',
    '.nlw-sin-bordes .netlogo-output-widget,.nlw-sin-bordes .nlw-aspecto{border-color:transparent !important}',
    '.nlw-sin-versales .netlogo-label,.nlw-sin-versales .netlogo-speed-slider-layout > .netlogo-label,',
    '.nlw-sin-versales .nlw-aspecto .nlw-rot{text-transform:none !important;letter-spacing:0 !important}',
    // modo edición: rejilla de puntos, controles con contorno y una esquina para redimensionar
    '.nlw-editando .netlogo-widget-container{background-image:radial-gradient(var(--pro-borde-fuerte) 1px,transparent 1.2px);',
    ' background-size:10px 10px;outline:1px dashed var(--pro-borde-fuerte);outline-offset:4px;border-radius:4px}',
    '.nlw-editando body{user-select:none}',
    '.nlw-editando .netlogo-widget-container > .netlogo-widget[id]{outline:1.5px dashed color-mix(in srgb,var(--pro-acento) 60%,transparent);outline-offset:2px}',
    '.nlw-editando .netlogo-widget-container > .netlogo-widget[id]:hover,.nlw-editando .nlw-elegido{outline:2px solid var(--pro-acento) !important;outline-offset:2px}',
    '.nlw-editando .netlogo-widget-container > .netlogo-widget[id]:not(.netlogo-view-container)::after{content:"";position:absolute;right:2px;bottom:2px;',
    ' width:8px;height:8px;border-right:2px solid var(--pro-acento);border-bottom:2px solid var(--pro-acento);pointer-events:none;z-index:5}',
    '.nlw-num{width:62px;font:13px var(--pro-mono);color:var(--pro-texto);background:var(--pro-campo);border:1px solid var(--pro-borde-fuerte);border-radius:6px;padding:2px 6px}',
    '.nlw-aviso{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:10001;max-width:520px;padding:10px 16px;',
    ' border-radius:8px;background:#111827;color:#f9fafb;font:500 12.5px/1.45 var(--pro-letra);box-shadow:0 8px 24px rgba(16,24,40,.25);',
    ' transition:opacity .5s}',
    '.nlw-aviso.fuera{opacity:0}',
    '.nlw-medida{position:fixed;z-index:10000;padding:3px 7px;border-radius:5px;background:#111827;color:#f9fafb;',
    ' font:500 11px var(--pro-mono);pointer-events:none;display:none;white-space:nowrap}'
  ].join('\n');
  document.head.appendChild(estilo);

  var boton = document.createElement('button');
  boton.className = 'nlw-boton';
  boton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>Personalizar';
  var panel = document.createElement('div');
  panel.className = 'nlw-panel';
  var medida = document.createElement('div');
  medida.className = 'nlw-medida';
  function mostrarMedida(ev) {
    if (!arrastre) { return; }
    var w = arrastre.w;
    medida.textContent = arrastre.redim ? (w.width + ' × ' + w.height) : ('x ' + w.x + '   y ' + w.y);
    medida.style.left = (ev.clientX + 14) + 'px'; medida.style.top = (ev.clientY + 16) + 'px';
    medida.style.display = 'block';
  }

  function seg(clave, opciones, valor) {
    return '<div class="nlw-seg" data-clave="' + clave + '">' + opciones.map(function (o) {
      return '<button data-v="' + o[0] + '" class="' + (o[0] === valor ? 'si' : '') + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function pintarPanel() {
    var a = aspecto();
    panel.innerHTML =
      // el modo edición, en la cabecera: siempre a la vista, aunque las secciones estén plegadas
      '<div class="nlw-cab"><span>Personalizar</span><span class="nlw-cab-der"><span class="nlw-cab-ed">Edición</span>' +
      '<button class="nlw-int ' + (editando ? 'si' : '') + '" data-accion="editar" ' +
      'title="Modo edición: mover controles y editar marcos y pestañas. Apágalo para usar los controles sin cerrar el panel"></button>' +
      '<button class="nlw-cerrar" title="Cerrar">×</button></span></div>' +
      '<div class="nlw-sec"><div class="nlw-titulo">Disposición</div>' +
      '<div class="nlw-ayuda">' + (editando
        ? 'Arrastra un control para moverlo; su esquina inferior derecha cambia el tamaño. Flechas: ajuste fino (Mayús: de 10 en 10).'
        : 'Apagado: los controles funcionan con normalidad. Enciéndelo para mover controles y editar las pestañas.') + '</div>' +
      filaIconos([
        botonIcono('descargar', 'Descargar el modelo con esta disposición (.nlogox)', { accion: 'nlogox' }, 'nlw-principal'),
        botonIcono('restablecer', 'Restablecer disposición (la del modelo)', { accion: 'disposicion' })
      ]) + '</div>' +
      (window.nlwContenedores ? '<div class="nlw-sec"><div class="nlw-titulo">Contenedores</div>' +
        '<div class="nlw-ayuda">Añadir:</div>' +
        filaIconos([
          botonIcono('pestanas', 'Añadir un marco con pestañas', { accion: 'pestanas' }),
          botonIcono('desplegable', 'Añadir un desplegable', { accion: 'desplegable' }),
          botonIcono('columnas', 'Añadir columnas', { accion: 'columnas' }),
          botonIcono('barra-h', 'Añadir una barra de herramientas', { accion: 'barra-h' }),
          botonIcono('barra-v', 'Añadir una barra lateral', { accion: 'barra-v' })
        ]) +
        comoSeUsa('En modo edición: suelta un control dentro de un marco (va a la pestaña abierta) o sobre ' +
        'el nombre de una pestaña o la cabecera de un desplegable o de una columna. Doble clic en el nombre: cambiarlo; ' +
        '×: quitarla. Encima del marco: «+ Pestaña» o «+ Columna» y «Quitar marco». El marco se arrastra con sus controles. ' +
        'Un desplegable plegado se ve abierto mientras editas; al salir, lo de debajo sube. En unas columnas y en las ' +
        'barras los controles se colocan solos, en el orden en que los sueltes. Una barra fija se queda arriba de la ' +
        'ventana al bajar por la página; ⇤/⇥ en una barra lateral: hacia qué lado se pliega.') + '</div>' : '') +
      seccionControl() +
      (window.nlwNuevos ? nlwNuevos.seccion(editando) : '') +
      (window.nlwCabecera ? nlwCabecera.seccion() : '') +
      (window.nlwPaneles ? nlwPaneles.seccion() : '') +
      (window.nlwAbrir && nlwAbrir.seccion ? nlwAbrir.seccion() : '') +
      (window.nlwTemas ? nlwTemas.seccion() : '') +
      '<div class="nlw-sec"><div class="nlw-titulo">Aspecto</div>' +
      '<div class="nlw-sub">Controles</div><div class="nlw-seg nlw-familias" data-clave="familia">' + FAMILIAS.map(function (f) {
        return '<button data-v="' + f.k + '" class="' + (a.familia === f.k ? 'si' : '') + '" data-tip="' + esc(f.ayuda) + '">' +
          '<svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">' + f.svg + '</svg><span>' + f.nombre + '</span></button>';
      }).join('') + '</div>' +
      '<div class="nlw-fila"><span>Modo</span>' + seg('modo', [['claro', 'Claro'], ['oscuro', 'Oscuro']], a.modo) + '</div>' +
      '<div class="nlw-fila"><span>Acento</span><div class="nlw-muestras">' + ACENTOS.map(function (c) {
        return '<button data-acento="' + c + '" style="background:' + c + '" class="' + (c === a.acento ? 'si' : '') + '"></button>';
      }).join('') + '<input type="color" value="' + a.acento + '" title="Otro color"></div></div>' +
      '<div class="nlw-fila"><span>Esquinas</span><input type="range" min="0" max="16" step="1" value="' + a.radio + '" data-clave="radio"></div>' +
      '<div class="nlw-fila"><span>Letra</span><select data-clave="letra">' +
      [['sistema', 'Sistema'], ['serif', 'Con serifa'], ['codice', 'Del códice'], ['mono', 'Monoespaciada']].map(function (o) {
        return '<option value="' + o[0] + '"' + (o[0] === a.letra ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>' +
      '<div class="nlw-fila"><span>Tamaño de letra</span><span class="nlw-tam"><input type="range" min="85" max="125" step="5" value="' +
        a.tamano + '" data-clave="tamano" title="Doble clic: 100 %"><output>' + a.tamano + ' %</output></span></div>' +
      '<div class="nlw-fila"><span>Densidad</span>' + seg('densidad', [['compacta', 'Compacta'], ['normal', 'Normal'], ['amplia', 'Amplia']], a.densidad) + '</div>' +
      '<div class="nlw-fila"><span>Sombras</span><button class="nlw-int ' + (a.sombras ? 'si' : '') + '" data-accion="sombras"></button></div>' +
      '<details class="nlw-masop"' + (masAbierto ? ' open' : '') + '><summary>Más opciones</summary>' +
      COLORES.map(function (c) {
        return '<div class="nlw-fila"><span>' + c[1] + '</span><span class="nlw-color">' +
          (a[c[0]] ? '<button class="nlw-quitar-color" data-quitar="' + c[0] + '" title="Volver al del modo">×</button>' : '') +
          '<input type="color" data-clave="' + c[0] + '" value="' + (a[c[0]] || colorDe('--pro-' + c[0])) + '"></span></div>';
      }).join('') +
      '<div class="nlw-fila"><span>Cabecera</span>' + seg('cabecera', [['panel', 'Panel'], ['acento', 'Acento'], ['oscura', 'Oscura']], a.cabecera) + '</div>' +
      '<div class="nlw-fila"><span>Botones</span>' + seg('botones', [['contorno', 'Contorno'], ['relleno', 'Relleno'], ['suave', 'Suave']], a.botones) + '</div>' +
      '<div class="nlw-fila"><span>Gráficas</span>' + seg('graficas', [['lineas', 'Líneas'], ['areas', 'Áreas']], a.graficas) + '</div>' +
      (window.nlwGraficas && nlwGraficas.seccionPagina ? nlwGraficas.seccionPagina() : '') +
      '<div class="nlw-fila"><span>Bordes</span><button class="nlw-int ' + (a.bordes ? 'si' : '') + '" data-accion="bordes"></button></div>' +
      '<div class="nlw-fila"><span>Rótulos en versales</span><button class="nlw-int ' + (a.versales ? 'si' : '') + '" data-accion="versales"></button></div>' +
      '<div class="nlw-fila"><span>Estilo (.json)</span>' + filaIconos([
        botonIcono('descargar', 'Descargar el estilo (.json)', { accion: 'estilo-descargar' }),
        botonIcono('cargar', 'Cargar un estilo…', { accion: 'estilo-cargar' })
      ]) + '</div>' +
      '<div class="nlw-ayuda">El estilo lleva también el logotipo de la cabecera: sirve para dar a otro modelo el mismo aspecto.</div>' +
      '</details></div>' +
      '<div class="nlw-sec"><div class="nlw-titulo">Mundo</div>' +
      '<div class="nlw-fila"><span>Paleta</span>' + seg('paleta', [['pro', 'Actual'], ['codice', 'Códice'], ['netlogo', 'NetLogo']], a.paleta) + '</div>' +
      (window.nlwContenedores && nlwContenedores.seccionMundo ? nlwContenedores.seccionMundo() : '') + '</div>' +
      '<div class="nlw-sec"><button class="nlw-accion" data-accion="todo">Restablecer todo</button></div>' +
      '<div class="nlw-pie">' + (window.nlwContenedores
        ? 'Se guarda en este navegador, solo para este modelo, y va en el .nlogox al descargarlo.'
        : 'Se guarda en este navegador, solo para este modelo.') + '</div>';
    plegables();
    refrescarAg();
    var mas = panel.querySelector('.nlw-masop');
    if (mas) { mas.addEventListener('toggle', function () { masAbierto = mas.open; }); }
  }
  panel.addEventListener('click', function (ev) {
    var t = ev.target;
    var tb = t.closest && t.closest('button');   // un clic en el icono de un botón: el botón
    if (tb && panel.contains(tb)) { t = tb; }
    if (t.closest('.nlw-cerrar')) { panel.classList.remove('abierto'); boton.style.display = ''; activarEdicion(false); return; }
    var sc = t.closest('.nlw-sec-cab');
    if (sc) {   // plegar o desplegar, sin volver a pintar el panel
      var sec = sc.parentNode, si = sec.classList.contains('nlw-plegada');
      sec.classList.toggle('nlw-plegada', !si); sc.setAttribute('aria-expanded', String(si));
      abrirSeccion(sc.dataset.sec, si);
      return;
    }
    var s = t.closest('.nlw-seg');
    if (s && t.dataset.v) { cambiar(s.dataset.clave, t.dataset.v); return; }
    if (t.dataset.acento) { cambiar('acento', t.dataset.acento); return; }
    var acc = t.dataset.accion;
    if (t.dataset.quitar) { cambiar(t.dataset.quitar, ''); return; }
    if (t.dataset.ctlquitar && wElegido) { ponerAjuste(wElegido, t.dataset.ctlquitar, null); pintarPanel(); return; }
    if (acc === 'ag-var') { agVar(t.dataset.var); return; }
    if (acc === 'ag-todas') { agVar(null, +t.dataset.grupo); return; }
    if (acc && acc.indexOf('ctl-') === 0 && wElegido) {
      var aj = ajustesDe(wElegido);
      if (acc === 'ctl-marco') { ponerAjuste(wElegido, 'marco', aj.marco === false); }
      else if (acc === 'ctl-visible') { ponerAjuste(wElegido, 'visible', aj.visible === false); }
      else if (acc === 'ctl-md') { ponerAjuste(wElegido, 'md', aj.md ? null : true); }
      else if (acc === 'ctl-tabla') { ponerAjuste(wElegido, 'tabla', aj.tabla ? null : true); }
      else if (acc === 'ctl-agentes') { ponerAjuste(wElegido, 'agentes', aj.agentes ? null : { de: 'turtles', cols: 'who\ncolor\nxcor\nycor', dec: 2 }); }
      else if (acc === 'ctl-quitar') { delete ajustesAlmacen()[clave(wElegido)]; guardarAspecto(); pintarAjustes(); }
      pintarPanel();
      return;
    }
    if (acc === 'editar') { activarEdicion(!editando); }
    else if (acc === 'sombras' || acc === 'bordes' || acc === 'versales') { cambiar(acc, !aspecto()[acc]); }
    else if (acc === 'estilo-descargar') { descargarEstilo(); }
    else if (acc === 'estilo-cargar') {
      elegirFichero('.json,application/json', function (f) { f.text().then(cargarEstilo); });
    }
    else if (acc === 'disposicion') { restablecerDisposicion(); }
    else if (acc === 'pestanas') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir(); }
    else if (acc === 'desplegable') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir('desplegable'); }
    else if (acc === 'columnas') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir('columnas'); }
    else if (acc === 'barra-h' || acc === 'barra-v') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir(acc); }
    else if (acc === 'nlogox') { descargarNlogox(); }
    else if (acc && acc.indexOf('nuevo') === 0 && window.nlwNuevos) { nlwNuevos.accion(t.dataset, wElegido); }
    else if (acc && (acc.indexOf('graf-') === 0 || acc.indexOf('grafp-') === 0) && window.nlwGraficas) { nlwGraficas.accion(t.dataset, wElegido); pintarPanel(); }
    else if (acc && acc.indexOf('tema-') === 0 && window.nlwTemas) { nlwTemas.accion(t.dataset); pintarPanel(); }
    else if (acc && acc.indexOf('pub-') === 0 && window.nlwAbrir && nlwAbrir.accion) { nlwAbrir.accion(t.dataset); pintarPanel(); }
    else if (acc && acc.indexOf('caj-') === 0 && window.nlwPaneles) { nlwPaneles.accion(t.dataset); pintarPanel(); }
    else if (acc && acc.indexOf('mundo-') === 0 && window.nlwContenedores && nlwContenedores.accionMundo) { nlwContenedores.accionMundo(acc); pintarPanel(); }
    else if (acc === 'cab-corte' && window.nlwCabecera) { nlwCabecera.corte(t.dataset.corte); pintarPanel(); }
    else if (acc && acc.indexOf('cab-') === 0 && window.nlwCabecera) { nlwCabecera.accion(acc); pintarPanel(); }
    else if (acc === 'todo') {
      var s = almacen(); Object.keys(s).forEach(function (k) { delete s[k]; });
      guardado.aspecto = {}; guardar(); guardarAspecto(); restablecerDisposicion(); aplicarAspecto();
    }
  });
  panel.addEventListener('input', function (ev) {
    var t = ev.target;
    if ((t.dataset.ag === 'cols' || t.dataset.ag === 'de') && wElegido) {   // la tabla de agentes: se aplica al dejar de escribir
      if (t.dataset.ag === 'cols') { pintarFondoAg(cajaAg()); }
      clearTimeout(temporizadorAg);
      temporizadorAg = setTimeout(function () { aplicarAg(t.dataset.ag, t.value); }, 400);
    }
    else if (t.dataset.ctl && wElegido) {           // los ajustes del control elegido: sin volver a pintar el panel
      ponerAjuste(wElegido, t.dataset.ctl, t.dataset.ctl === 'letra' ? +t.value : t.value);
      if (t.dataset.ctl === 'letra') { t.nextElementSibling.textContent = t.value + ' %'; }
    }
    else if (t.type === 'color') { poner(t.dataset.clave || 'acento', t.value); aplicarAspecto(true); }
    else if (t.dataset.clave === 'tamano') {  // igual: sin volver a pintar el panel
      poner('tamano', +t.value); ponerEscala(+t.value);
      t.nextElementSibling.textContent = t.value + ' %';
    }
    else if (t.dataset.clave === 'radio') {   // sin volver a pintar el panel, para no soltar el deslizador
      poner('radio', +t.value);
      document.documentElement.style.setProperty('--pro-radio', t.value + 'px');
      document.documentElement.style.setProperty('--widget-inner-radius', Math.max(0, t.value - 2) + 'px');
    }
  });
  panel.addEventListener('scroll', function (ev) {   // el fondo de las columnas sigue al textarea
    if (ev.target.dataset && ev.target.dataset.ag === 'cols') { pintarFondoAg(cajaAg()); }
  }, true);
  panel.addEventListener('dblclick', function (ev) {
    if (ev.target.dataset.clave === 'tamano') { cambiar('tamano', 100); }
    if (ev.target.dataset.ctl === 'letra' && wElegido) { ponerAjuste(wElegido, 'letra', 100); pintarPanel(); }
  });
  panel.addEventListener('change', function (ev) {
    if (ev.target.type === 'color') { pintarPanel(); }
    if (ev.target.dataset.clave === 'caj-inicio' && window.nlwPaneles) { nlwPaneles.inicio(ev.target.value); }
    if (ev.target.dataset.clave === 'letra') { cambiar('letra', ev.target.value); }
    if ((ev.target.dataset.grafp || (ev.target.dataset.graf && wElegido)) && window.nlwGraficas) { nlwGraficas.cambio(ev.target, wElegido); pintarPanel(); }
    if (ev.target.dataset.ag && wElegido) {      // la tabla de agentes: sin volver a pintar el panel (los errores, en su sitio)
      var k = ev.target.dataset.ag;
      aplicarAg(k, k === 'dec' ? (ev.target.value === '' ? null : +ev.target.value) : ev.target.value);
    }
    if (ev.target.dataset.clave === 'aspecto-control' && wElegido) {
      // el elemento elegido cambia (el nativo se oculta, aparece la capa): se suelta, pero el control sigue elegido
      var w = wElegido;
      nlwAspectos.poner(w, ev.target.value);
      elegir(null); wElegido = w; pintarPanel();
    }
    if (/^ind-(min|max)$/.test(ev.target.dataset.clave || '') && wElegido) {
      var a = Object.assign({}, nlwAspectos.de(wElegido));
      var k = ev.target.dataset.clave.slice(4), v = ev.target.value.trim();
      if (v === '') { delete a[k]; } else { a[k] = +v; }
      nlwAspectos.poner(wElegido, a.tipo, a);
    }
  });
  // abrir el panel pone la página en modo edición; cerrarlo, la deja como estaba
  boton.addEventListener('click', function () {
    panel.classList.add('abierto'); boton.style.display = 'none'; activarEdicion(true);
  });

  // --- Arranque: cuando NetLogo Web haya creado los controles ------------------
  var intentos = 0;
  var t = setInterval(function () {
    var wc = window.session && session.widgetController;
    if (wc && wc.ractive && document.querySelector('.netlogo-widget-container > .netlogo-widget')) {
      clearInterval(t);
      ractive = wc.ractive;
      // la página publicada (publicado.js) no se personaliza: se aplica lo del modelo, sin el botón ni el panel
      if (!window.nlwPublicado) { document.body.appendChild(boton); document.body.appendChild(panel); document.body.appendChild(medida); }
      aplicarDisposicion();
      aplicarAspecto();
    } else if (++intentos > 300) { clearInterval(t); }
  }, 100);
})();
