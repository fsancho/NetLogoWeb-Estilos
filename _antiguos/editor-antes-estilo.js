// Personalizar la interfaz desde la propia página: mover y redimensionar los controles y cambiar el
// aspecto (claro/oscuro, acento, esquinas, letra, sombras, paleta del mundo). Todo se guarda en el
// navegador (localStorage), por modelo. Va con el tema profesional, DESPUÉS de los demás scripts:
//   --css estilo/pro.css --js estilo/tema-pro.js --js estilo/graficas.js --js estilo/mundo.js --js estilo/editor.js
//
// Cómo mueve los controles: cada control de NetLogo Web es un componente de Ractive cuya posición sale
// del objeto `widget` (x, y, width, height: lo mismo que guarda el .nlogox). Se cambia ese objeto y se
// llama a ractive.update(); NetLogo Web lo vuelve a pintar en su sitio (el contenedor lo agranda ajustarContenedor).
// Mientras se edita, los clics no llegan a los controles (se paran en la fase de captura).
(function () {
  var codigo = document.getElementById('nlogo-code');
  var CLAVE = 'nlw-estilo:' + ((codigo && codigo.getAttribute('data-filename')) || location.pathname);
  var REJILLA = 10, ESQUINA = 14;
  var guardado = leer();
  var ractive = null, original = {}, editando = false, arrastre = null, elegido = null;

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
    mono: '"Cascadia Mono", "JetBrains Mono", Consolas, Menlo, monospace'
  };
  var ACENTOS = ['#2563eb', '#7c3aed', '#0d9488', '#16a34a', '#ea580c', '#e11d48', '#475569'];
  var PALETAS = {
    pro: window.PALETA_MUNDO ? JSON.parse(JSON.stringify(window.PALETA_MUNDO)) : {},
    codice: { 0: [251, 248, 241], 15: [176, 65, 46], 105: [29, 58, 95], 55: [74, 124, 89], 45: [214, 168, 52],
              35: [139, 101, 66], 9.9: [43, 43, 43] },
    netlogo: {}
  };
  var POR_DEFECTO = { modo: 'claro', acento: '#2563eb', radio: 8, letra: 'sistema', sombras: true, paleta: 'pro' };

  function aspecto() { return Object.assign({}, POR_DEFECTO, guardado.aspecto); }
  function aplicarAspecto() {
    var a = aspecto(), raiz = document.documentElement.style;
    Object.keys(OSCURO).forEach(function (k) { raiz.removeProperty(k); });
    if (a.modo === 'oscuro') { Object.keys(OSCURO).forEach(function (k) { raiz.setProperty(k, OSCURO[k]); }); }
    raiz.setProperty('--pro-acento', a.acento);
    raiz.setProperty('--pro-acento-hover', 'color-mix(in srgb, ' + a.acento + ' 82%, black)');
    raiz.setProperty('--pro-acento-suave', 'color-mix(in srgb, ' + a.acento + ' 22%, var(--pro-panel))');
    raiz.setProperty('--pro-radio', a.radio + 'px');
    raiz.setProperty('--widget-inner-radius', Math.max(0, a.radio - 2) + 'px');
    raiz.setProperty('--pro-letra', LETRAS[a.letra] || LETRAS.sistema);
    if (!a.sombras) { raiz.setProperty('--pro-sombra', 'none'); }
    else if (a.modo !== 'oscuro') { raiz.removeProperty('--pro-sombra'); }
    document.documentElement.classList.toggle('nlw-oscuro', a.modo === 'oscuro');
    if (window.estiloMundo) { window.estiloMundo.paleta(PALETAS[a.paleta] || PALETAS.pro); }
    if (window.Highcharts) { Highcharts.charts.forEach(function (g) { if (g) { g.redraw(false); } }); }
    pintarPanel();
  }
  function cambiar(k, v) { guardado.aspecto[k] = v; guardar(); aplicarAspecto(); }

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
    clave: clave, huella: huellaModelo, aviso: function (t) { aviso(t); }, AVISO_MODELO: AVISO_MODELO,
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
    if (w !== wElegido) { wElegido = w; pintarPanel(); }
  }
  function seccionControl() {
    var A = window.nlwAspectos, N = window.nlwNuevos;
    if (!(A || N) || !wElegido || !editando) { return ''; }
    var w = wElegido, ops = A ? A.opciones(w) : [], a = (A && A.de(w)) || {};
    var nombre = esc(w.display || w.variable || w.type);
    var pie = (N ? N.botones(w) : '') + '</div>';     // nuevos.js: editar en NetLogo, quitar
    if (!ops.length) {
      return '<div class="nlw-sec"><div class="nlw-titulo">Control elegido</div><div class="nlw-ayuda"><b>' + nombre + '</b>' +
        (A ? ': este tipo de control no tiene otros aspectos (por ahora).' : '') + '</div>' + pie;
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
    '.nlw-sec{padding:10px 16px 12px;border-top:1px solid var(--pro-borde)}',
    '.nlw-titulo{font-size:10.5px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--pro-texto-3);margin-bottom:8px}',
    '.nlw-fila{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0}',
    '.nlw-fila > span{color:var(--pro-texto-2)}',
    '.nlw-ayuda{font-size:11.5px;color:var(--pro-texto-3);margin:4px 0 8px}',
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
      '<div class="nlw-cab">Personalizar<button class="nlw-cerrar" title="Cerrar">×</button></div>' +
      '<div class="nlw-sec"><div class="nlw-titulo">Disposición</div>' +
      '<div class="nlw-fila"><span>Modo edición</span><button class="nlw-int ' + (editando ? 'si' : '') + '" data-accion="editar" ' +
      'title="Apágalo para usar los controles sin cerrar el panel"></button></div>' +
      '<div class="nlw-ayuda">' + (editando
        ? 'Arrastra un control para moverlo; su esquina inferior derecha cambia el tamaño. Flechas: ajuste fino (Mayús: de 10 en 10).'
        : 'Apagado: los controles funcionan con normalidad. Enciéndelo para mover controles y editar las pestañas.') + '</div>' +
      '<button class="nlw-accion" data-accion="disposicion">Restablecer disposición</button>' +
      '<button class="nlw-accion" data-accion="nlogox">Descargar el modelo con esta disposición (.nlogox)</button></div>' +
      (window.nlwContenedores ? '<div class="nlw-sec"><div class="nlw-titulo">Contenedores</div>' +
        '<div class="nlw-ayuda">En modo edición: suelta un control dentro de un marco (va a la pestaña abierta) o sobre ' +
        'el nombre de una pestaña o la cabecera de un desplegable o de una columna. Doble clic en el nombre: cambiarlo; ' +
        '×: quitarla. Encima del marco: «+ Pestaña» o «+ Columna» y «Quitar marco». El marco se arrastra con sus controles. ' +
        'Un desplegable plegado se ve abierto mientras editas; al salir, lo de debajo sube. En unas columnas y en las ' +
        'barras los controles se colocan solos, en el orden en que los sueltes. Una barra fija se queda arriba de la ' +
        'ventana al bajar por la página; ⇤/⇥ en una barra lateral: hacia qué lado se pliega.</div>' +
        '<button class="nlw-accion" data-accion="pestanas">Añadir un marco con pestañas</button>' +
        '<button class="nlw-accion" data-accion="desplegable">Añadir un desplegable</button>' +
        '<button class="nlw-accion" data-accion="columnas">Añadir columnas</button>' +
        '<button class="nlw-accion" data-accion="barra-h">Añadir una barra de herramientas</button>' +
        '<button class="nlw-accion" data-accion="barra-v">Añadir una barra lateral</button></div>' : '') +
      seccionControl() +
      (window.nlwNuevos ? nlwNuevos.seccion(editando) : '') +
      (window.nlwCabecera ? nlwCabecera.seccion() : '') +
      '<div class="nlw-sec"><div class="nlw-titulo">Aspecto</div>' +
      '<div class="nlw-fila"><span>Modo</span>' + seg('modo', [['claro', 'Claro'], ['oscuro', 'Oscuro']], a.modo) + '</div>' +
      '<div class="nlw-fila"><span>Acento</span><div class="nlw-muestras">' + ACENTOS.map(function (c) {
        return '<button data-acento="' + c + '" style="background:' + c + '" class="' + (c === a.acento ? 'si' : '') + '"></button>';
      }).join('') + '<input type="color" value="' + a.acento + '" title="Otro color"></div></div>' +
      '<div class="nlw-fila"><span>Esquinas</span><input type="range" min="0" max="16" step="1" value="' + a.radio + '" data-clave="radio"></div>' +
      '<div class="nlw-fila"><span>Letra</span><select data-clave="letra">' +
      [['sistema', 'Sistema'], ['serif', 'Con serifa'], ['mono', 'Monoespaciada']].map(function (o) {
        return '<option value="' + o[0] + '"' + (o[0] === a.letra ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>' +
      '<div class="nlw-fila"><span>Sombras</span><button class="nlw-int ' + (a.sombras ? 'si' : '') + '" data-accion="sombras"></button></div></div>' +
      '<div class="nlw-sec"><div class="nlw-titulo">Mundo</div>' +
      '<div class="nlw-fila"><span>Paleta</span>' + seg('paleta', [['pro', 'Actual'], ['codice', 'Códice'], ['netlogo', 'NetLogo']], a.paleta) + '</div></div>' +
      '<div class="nlw-sec"><button class="nlw-accion" data-accion="todo">Restablecer todo</button></div>' +
      '<div class="nlw-pie">Se guarda en este navegador, solo para este modelo.</div>';
  }
  panel.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t.closest('.nlw-cerrar')) { panel.classList.remove('abierto'); boton.style.display = ''; activarEdicion(false); return; }
    var s = t.closest('.nlw-seg');
    if (s && t.dataset.v) { cambiar(s.dataset.clave, t.dataset.v); return; }
    if (t.dataset.acento) { cambiar('acento', t.dataset.acento); return; }
    var acc = t.dataset.accion;
    if (acc === 'editar') { activarEdicion(!editando); }
    else if (acc === 'sombras') { cambiar('sombras', !aspecto().sombras); }
    else if (acc === 'disposicion') { restablecerDisposicion(); }
    else if (acc === 'pestanas') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir(); }
    else if (acc === 'desplegable') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir('desplegable'); }
    else if (acc === 'columnas') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir('columnas'); }
    else if (acc === 'barra-h' || acc === 'barra-v') { if (!editando) { activarEdicion(true); } nlwContenedores.añadir(acc); }
    else if (acc === 'nlogox') { descargarNlogox(); }
    else if (acc && acc.indexOf('nuevo') === 0 && window.nlwNuevos) { nlwNuevos.accion(t.dataset, wElegido); }
    else if (acc && acc.indexOf('cab-') === 0 && window.nlwCabecera) { nlwCabecera.accion(acc); pintarPanel(); }
    else if (acc === 'todo') { guardado.aspecto = {}; guardar(); restablecerDisposicion(); aplicarAspecto(); }
  });
  panel.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.type === 'color') { guardado.aspecto.acento = t.value; guardar(); aplicarAspecto(); }
    else if (t.dataset.clave === 'radio') {   // sin volver a pintar el panel, para no soltar el deslizador
      guardado.aspecto.radio = +t.value; guardar();
      document.documentElement.style.setProperty('--pro-radio', t.value + 'px');
      document.documentElement.style.setProperty('--widget-inner-radius', Math.max(0, t.value - 2) + 'px');
    }
  });
  panel.addEventListener('change', function (ev) {
    if (ev.target.dataset.clave === 'letra') { cambiar('letra', ev.target.value); }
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
      document.body.appendChild(boton); document.body.appendChild(panel); document.body.appendChild(medida);
      aplicarDisposicion();
      aplicarAspecto();
    } else if (++intentos > 300) { clearInterval(t); }
  }, 100);
})();
