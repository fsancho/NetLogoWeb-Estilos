// La PÁGINA PUBLICADA: la que exporta abrir.js con «Exportar página (.html)». Muestra el modelo con su diseño (lo
// que lleva su nota @interfaz) y no deja personalizarlo: sin «Personalizar», sin controles nuevos, sin editar la
// Información; el código, de solo lectura u oculto; la consola, si se quiere. Para demos y para insertar en otras
// páginas (<iframe>).
// Va como --pre, justo después del modelo. Solo hace algo si antes se ha puesto window.nlwPublicado (abrir.js lo
// escribe en la página exportada): {codigo: 'lectura' | 'oculto', consola: bool, info: bool, incrustada: bool,
// alAbrir: 'órdenes'}.
// En abrir.html va también (para poder copiarla al exportar), pero allí no hace nada.
//
// - Lo guardado en el navegador NO cuenta: manda siempre el modelo. Las claves van con 'publicado:<fichero>' y se
//   borran al cargar; también el «trabajo en curso» de NetLogo Web de ese fichero (abrir.html usa el mismo nombre).
// - Incrustada: sin fondo, con poco margen y la cabecera al ancho de la ventana (del iframe): sin barra horizontal
//   (en una estrecha, la velocidad sin rótulo y más corta, y en una de móvil, ≤ 440 px, sin velocidad; si los controles y el mundo no caben, se reducen con
//   zoom, hasta 0,38: ajustarAncho()). Dentro de un
//   <iframe>, avisa a la página que la contiene de su alto (con la barra horizontal, si la hay):
//   parent.postMessage({nlw: 'alto', alto, fichero}, '*') (abrir.js da el código para recibirlo).
// - alAbrir: las órdenes se ejecutan una vez, cuando el modelo está compilado (session.run('observer', …)). Así la
//   página empieza preparada sin poner un startup en el modelo (que también cambiaría el .nlogox descargable).
// - No es una protección: el modelo va en texto dentro del HTML (NetLogo Web lo compila al cargar).
(function () {
  var P = window.nlwPublicado;
  if (!P) { return; }
  if (P === true) { P = window.nlwPublicado = {}; }
  var raiz = document.documentElement, codigo = document.getElementById('nlogo-code');
  var fichero = (codigo && codigo.getAttribute('data-filename')) || 'modelo';
  window.nlwClaveModelo = 'publicado:' + fichero;

  // --- Nada de lo guardado en el navegador --------------------------------------------------------
  try {
    var marca = ':' + window.nlwClaveModelo;
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var k = localStorage.key(i);
      if (k && k.indexOf('nlw-') === 0 && (k.slice(-marca.length) === marca || k.indexOf(marca + ':') >= 0)) { localStorage.removeItem(k); }
    }
    var wip = JSON.parse(localStorage.getItem('netLogoWebWip')), fich = 'script-element://' + fichero;
    if (wip && typeof wip === 'object') {
      var quitadas = Object.keys(wip).filter(function (k) { return k.slice(-fich.length) === fich; });
      quitadas.forEach(function (k) { delete wip[k]; });
      if (quitadas.length) { localStorage.setItem('netLogoWebWip', JSON.stringify(wip)); }
    }
  } catch (e) { }

  // dentro de un iframe (para insertar), la cabecera y las barras no se fijan al bajar: lo que baja es la página de
  // fuera, y fijadas dentro del iframe quedarían tapando el modelo
  if (P.incrustada && window.parent !== window) { window.nlwSinFijar = true; }
  raiz.classList.add('nlw-publicado');
  raiz.classList.toggle('nlw-incrustada', !!P.incrustada);
  raiz.classList.toggle('nlw-solo-lectura', P.codigo !== 'oculto');

  var estilo = document.createElement('style');
  estilo.textContent = [
    // por si acaso: nada del editor
    '.nlw-publicado .nlw-boton,.nlw-publicado .nlw-panel,.nlw-publicado .nlw-cajon-editar{display:none !important}',
    // el código: sin «Recompile Code» ni «Auto Complete» (sí «Jump to Procedure», para leerlo); un rótulo «Solo lectura»
    '.nlw-publicado .netlogo-code-container .netlogo-recompilation-button,.nlw-publicado .netlogo-code-container .netlogo-autocomplete-checkbox,',
    '.nlw-publicado .netlogo-code-container .netlogo-autocomplete-label{display:none !important}',
    '.nlw-publicado .netlogo-codetab-widget-list{display:flex !important;align-items:center}',
    '.nlw-publicado .netlogo-codetab-widget-list::after{content:"Solo lectura";margin-left:auto;padding:3px 10px;border-radius:999px;',
    ' background:var(--pro-campo-2, #f3f4f6);color:var(--pro-texto-3, #6b7280);font:600 calc(11px * var(--pro-escala, 1)) var(--pro-letra, sans-serif)}',
    '.nlw-publicado .netlogo-code-container .CodeMirror-cursors{display:none !important}',
    // incrustada: sin fondo ni márgenes de página, poco margen alrededor del modelo y la cabecera (con la fila de la
    // velocidad, que va encima) como mucho del ancho de la ventana: su ancho mínimo (--nlw-cab-min, cabecera.js)
    // ensanchaba la página más que el iframe
    'html.nlw-incrustada,html.nlw-incrustada body{background:transparent !important}',
    '.nlw-incrustada body{margin:0 !important}',
    '.nlw-incrustada .netlogo-model{padding:6px 4px !important;min-width:0 !important}',
    '.nlw-incrustada .netlogo-tab-area{min-width:0 !important;max-width:calc(100vw - 8px)}',
    '.nlw-incrustada .nlw-cabecera,.nlw-incrustada .netlogo-display-horizontal{margin-left:0 !important;',
    ' min-width:min(var(--nlw-cab-min, 0px), calc(100vw - 8px)) !important;max-width:calc(100vw - 8px)}',
    '.nlw-incrustada .nlw-cab-textos{min-width:0;flex:1 1 auto}',
    '@media (max-width: 620px){',
    ' .nlw-incrustada .netlogo-speed-slider-layout > .netlogo-label:first-child{display:none !important}',
    ' html.nlw-incrustada .netlogo-speed-slider .netlogo-slider-bar.model-speed-slider-interface{width:64px !important;min-width:0 !important}',   // NetLogo Web: min-width 200px
    '}',
    // en un móvil no cabe con el título: sin velocidad (quedan el título y los botones del código y la Información)
    '@media (max-width: 440px){ html.nlw-incrustada .netlogo-speed-slider{display:none !important}',
    ' html.nlw-incrustada .nlw-cab-textos{max-width:none} }'
  ].join('\n');
  document.head.appendChild(estilo);

  // --- El código, de solo lectura (CodeMirror de NetLogo Web, que se crea al abrir su pestaña) -------------
  setInterval(function () {
    document.querySelectorAll('.netlogo-code-container .CodeMirror').forEach(function (e) {
      var cm = e.CodeMirror;
      if (cm && cm.getOption('readOnly') !== 'nocursor' && cm.getOption('readOnly') !== true) { cm.setOption('readOnly', true); }
    });
  }, 300);

  // --- Incrustada: el alto, a la página que la contiene ------------------------------------------------
  if (P.incrustada && window.parent !== window) {
    var ultimo = 0;
    var avisar = function () {
      var c = document.querySelector('.netlogo-model-container') || document.body;
      var r = c.getBoundingClientRect(), y = window.scrollY || document.body.scrollTop || 0;
      var barraH = window.innerHeight - document.documentElement.clientHeight;   // la barra horizontal, si la hay
      var alto = Math.ceil(r.bottom + y + 12 + (barraH > 0 && barraH < 30 ? barraH : 0));
      if (Math.abs(alto - ultimo) < 2) { return; }
      ultimo = alto;
      try { window.parent.postMessage({ nlw: 'alto', alto: alto, fichero: fichero }, '*'); } catch (e) { }
    };
    // los controles y el mundo (posiciones fijas del modelo), más anchos que el iframe: zoom (no a la cabecera)
    var zoomPuesto = 1;
    var ajustarAncho = function () {
      var wc = document.querySelector('.netlogo-widget-container');
      if (!wc || !wc.offsetWidth) { return; }
      var z = Math.max(0.38, Math.min(1, (document.documentElement.clientWidth - 8) / wc.offsetWidth));
      z = Math.floor(z * 100) / 100;
      if (z !== zoomPuesto) { zoomPuesto = z; wc.style.zoom = z === 1 ? '' : String(z); }
    };
    var arrancar = function () {
      if (window.ResizeObserver) { new ResizeObserver(function () { ajustarAncho(); avisar(); }).observe(document.body); }
      addEventListener('resize', function () { ajustarAncho(); avisar(); });
      setInterval(function () { ajustarAncho(); avisar(); }, 1000);
      ajustarAncho(); avisar();
    };
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', arrancar); } else { arrancar(); }
  }

  // --- Al abrir: unas órdenes, una vez, cuando el modelo ya está compilado ------------------------------
  if (P.alAbrir && String(P.alAbrir).trim()) {
    var intentos = 0;
    var alAbrir = setInterval(function () {
      var s = window.session;
      if (++intentos > 300) { clearInterval(alAbrir); return; }   // 60 s: no se compiló
      if (!s || typeof s.run !== 'function' || !window.world || !document.querySelector('.netlogo-widget')) { return; }
      clearInterval(alAbrir);
      try { s.run('observer', String(P.alAbrir)); } catch (e) { console.warn('publicado.js, al abrir:', e); }
    }, 200);
  }
})();
