// La PÁGINA PUBLICADA: la que exporta abrir.js con «Exportar página (.html)». Muestra el modelo con su diseño (lo
// que lleva su nota @interfaz) y no deja personalizarlo: sin «Personalizar», sin controles nuevos, sin editar la
// Información; el código, de solo lectura u oculto; la consola, si se quiere. Para demos y para insertar en otras
// páginas (<iframe>).
// Va como --pre, justo después del modelo. Solo hace algo si antes se ha puesto window.nlwPublicado (abrir.js lo
// escribe en la página exportada): {codigo: 'lectura' | 'oculto', consola: bool, info: bool, incrustada: bool}.
// En abrir.html va también (para poder copiarla al exportar), pero allí no hace nada.
//
// - Lo guardado en el navegador NO cuenta: manda siempre el modelo. Las claves van con 'publicado:<fichero>' y se
//   borran al cargar; también el «trabajo en curso» de NetLogo Web de ese fichero (abrir.html usa el mismo nombre).
// - Incrustada: sin fondo ni márgenes de página y, dentro de un <iframe>, avisa a la página que la contiene de su
//   alto: parent.postMessage({nlw: 'alto', alto, fichero}, '*') (abrir.js da el código para recibirlo).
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
    // incrustada: sin fondo ni márgenes de página
    'html.nlw-incrustada,html.nlw-incrustada body{background:transparent !important}',
    '.nlw-incrustada body{margin:0 !important}'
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
      var alto = Math.ceil(r.bottom + y + 12);
      if (Math.abs(alto - ultimo) < 2) { return; }
      ultimo = alto;
      try { window.parent.postMessage({ nlw: 'alto', alto: alto, fichero: fichero }, '*'); } catch (e) { }
    };
    var arrancar = function () {
      if (window.ResizeObserver) { new ResizeObserver(avisar).observe(document.body); }
      setInterval(avisar, 1000);
      avisar();
    };
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', arrancar); } else { arrancar(); }
  }
})();
