// Controles NUEVOS: crear, editar y quitar controles NATIVOS de NetLogo desde la página, con los diálogos del
// propio NetLogo Web. Lo creado es un control de NetLogo de verdad: entra en el modelo (<widgets>) y, con
// «Descargar el modelo», en el .nlogox. También el código, si se cambia en «NetLogo Code».
// Se guarda en el navegador (nlw-nuevos:<fichero>) con la huella del modelo tal como viene.
// Va ANTES del cargador de NetLogo Web, para meter lo guardado en el modelo antes de que se compile:
//   node herramientas/estilizar.mjs … --pre estilo/nuevos.js --js estilo/editor.js …
// El resto (panel, diálogos) espera a editor.js.
(function () {
  var codigo = document.getElementById('nlogo-code');
  // sin modelo, o con un .nlogo que abrir.js está pasando a .nlogox (lo vuelve a abrir enseguida)
  if (!codigo || document.documentElement.classList.contains('nlw-convirtiendo')) { return; }
  var ORIGINAL = codigo.textContent;
  window.nlwModeloOriginal = ORIGINAL;      // editor.js calcula su huella sobre el modelo tal como viene
  var CLAVE = 'nlw-nuevos:' + (window.nlwClaveModelo || codigo.getAttribute('data-filename') || 'modelo');
  var HUELLA = (function (t) {
    var x = 5381;
    for (var i = 0; i < t.length; i++) { x = ((x << 5) + x + t.charCodeAt(i)) | 0; }
    return (x >>> 0).toString(16);
  })(ORIGINAL);

  // --- El texto del modelo: se cambia por trozos, el resto queda igual letra por letra -----------
  // [inicio, fin] de cada control de <widgets> en el texto
  function trozos(xml) {
    var a = xml.indexOf('<widgets>'), b = xml.lastIndexOf('</widgets>');
    if (a < 0 || b < 0) { return null; }
    a += '<widgets>'.length;
    var re = /<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<(\/?)([A-Za-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
    re.lastIndex = a;
    var nivel = 0, hijos = [], ini = 0, m;
    while ((m = re.exec(xml)) && m.index < b) {
      if (!m[2]) { continue; }                                   // CDATA o comentario
      if (m[1]) { if (--nivel === 0) { hijos.push([ini, re.lastIndex]); } continue; }
      if (nivel === 0) { ini = m.index; }
      if (m[4]) { if (nivel === 0) { hijos.push([ini, re.lastIndex]); } } else { nivel++; }
    }
    return { a: a, b: b, hijos: hijos };
  }
  var RE_CODIGO = /(<code>\s*<!\[CDATA\[)([\s\S]*?)(\]\]>\s*<\/code>)/;
  function codigoDe(xml) { var m = xml.match(RE_CODIGO); return m ? m[2] : null; }
  function conCodigo(xml, c) { return xml.replace(RE_CODIGO, function (t, x, y, z) { return x + c + z; }); }
  // la Información (<info>): NetLogo 7 la guarda con CDATA o con el texto escapado; se respeta la forma que tenga
  var RE_INFO = /(<info>)([\s\S]*?)(<\/info>)/;
  function infoDe(xml) {
    var m = xml.match(RE_INFO);
    if (!m) { return null; }
    var c = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(m[2]);
    return c ? c[1] : m[2].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  }
  function conInfo(xml, texto) {
    var m = xml.match(RE_INFO);
    if (!m) { return xml.replace(/(<\/widgets>)/, '$1\n  <info></info>').replace(RE_INFO, function (t, a, b, z) { return a + escapaXml(texto) + z; }); }
    var cdata = /^\s*<!\[CDATA\[/.test(m[2]) && texto.indexOf(']]>') < 0;
    return xml.replace(RE_INFO, function (t, a, b, z) { return a + (cdata ? '<![CDATA[' + texto + ']]>' : escapaXml(texto)) + z; });
  }
  function escapaXml(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function controlesDe(xml) { var t = trozos(xml); return t ? xml.slice(t.a, t.b) : null; }
  function conControles(xml, dentro) { var t = trozos(xml); return xml.slice(0, t.a) + dentro + xml.slice(t.b); }

  // --- NetLogo Web tiene su propia copia del «trabajo en curso» (localStorage.netLogoWebWip, una entrada
  // «script-element://<fichero>»): la guarda al crear o editar un control y, al recargar, carga ESA en vez
  // del modelo de la página (rehecha con session.getNlogo(): otro formato), con un aviso «Revert to
  // Original». Aquí manda lo guardado por este script, así que la suya se borra antes de que la lea.
  try {
    var wip = JSON.parse(localStorage.getItem('netLogoWebWip'));
    var fich = 'script-element://' + (codigo.getAttribute('data-filename') || '');
    if (wip && typeof wip === 'object') {
      var quitadas = Object.keys(wip).filter(function (k) { return k.slice(-fich.length) === fich; });
      quitadas.forEach(function (k) { delete wip[k]; });
      if (quitadas.length) { localStorage.setItem('netLogoWebWip', JSON.stringify(wip)); }
    }
  } catch (e) { }

  // --- Al cargar: lo guardado entra en el modelo antes de que NetLogo Web lo compile ---------------
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { return null; } }
  var descartado = false;
  var g = leer();
  if (g && g.huella !== HUELLA) { descartado = true; try { localStorage.removeItem(CLAVE); } catch (e) { } }
  else if (g) {
    var xml = ORIGINAL;
    if (g.codigo != null) { xml = conCodigo(xml, g.codigo); }
    if (g.controles != null) { xml = conControles(xml, g.controles); }
    if (g.info != null) { xml = conInfo(xml, g.info); }
    codigo.textContent = xml;
  }
  function guardar() {
    var xml = codigo.textContent;
    var c = controlesDe(xml), k = codigoDe(xml), inf = infoDe(xml);
    var d = { huella: HUELLA, controles: c !== controlesDe(ORIGINAL) ? c : null, codigo: k !== codigoDe(ORIGINAL) ? k : null,
              info: inf !== infoDe(ORIGINAL) ? inf : null };
    try {
      if (d.controles == null && d.codigo == null && d.info == null) { localStorage.removeItem(CLAVE); }
      else { localStorage.setItem(CLAVE, JSON.stringify(d)); }
      return true;
    } catch (e) { return false; }   // no cabe (unos 5 MB, compartidos por todas las páginas file://): quien llama avisa
  }

  // --- Con la página en marcha -----------------------------------------------------------------
  var wc = function () { return session.widgetController; };
  var sucios = {};   // id → true: su texto se rehace con session.getNlogo()
  var ids = null;    // el id del control de cada trozo de <widgets>
  // pone en el texto del modelo los controles y el código de la página. Los que no han cambiado conservan su
  // texto; los nuevos o editados salen de session.getNlogo() (en el mismo orden que widgets())
  function rehacer() {
    var xml = codigo.textContent, t = trozos(xml), lista = wc().widgets();
    var cambia = lista.length !== ids.length || lista.some(function (w, i) { return sucios[w.id] || ids[i] !== w.id; });
    if (cambia) {
      var nuevo = null;
      var partes = lista.map(function (w) {
        var i = ids.indexOf(w.id);
        if (!sucios[w.id] && i >= 0) { return xml.slice(t.hijos[i][0], t.hijos[i][1]); }
        if (!nuevo) {
          var r = session.getNlogo();
          if (!r.success) { throw new Error(String(r.result)); }
          nuevo = { xml: r.result, t: trozos(r.result) };
        }
        var h = nuevo.t.hijos[lista.indexOf(w)];
        return nuevo.xml.slice(h[0], h[1]);
      });
      // los mismos espacios que había: antes del primero, entre dos y después del último
      var h0 = t.hijos[0], h1 = t.hijos[1], hn = t.hijos[t.hijos.length - 1];
      var antes = h0 ? xml.slice(t.a, h0[0]) : '\n    ', entre = h1 ? xml.slice(h0[1], h1[0]) : '\n    ',
        despues = hn ? xml.slice(hn[1], t.b) : '\n  ';
      xml = xml.slice(0, t.a) + antes + partes.join(entre) + despues + xml.slice(t.b);
    }
    var c = wc().code();
    if (typeof c === 'string' && c !== codigoDe(xml)) { xml = conCodigo(xml, c); }
    codigo.textContent = xml;
    ids = lista.map(function (w) { return w.id; });
    sucios = {};
    guardar();
  }

  // espera a que se cierre el diálogo de NetLogo Web (Aceptar o Cancelar)
  function formularioAbierto() {
    return Array.prototype.some.call(document.querySelectorAll('.widget-edit-form'), function (f) { return f.offsetParent !== null; });
  }
  function alCerrar(fn) {
    var visto = false, n = 0;
    var t = setInterval(function () {
      var abierto = formularioAbierto();
      if (abierto) { visto = true; }
      if ((visto && !abierto) || (!visto && ++n > 20)) { clearInterval(t); fn(); }
    }, 150);
  }

  // el nombre estable de un control (editor.js) cambia si cambia su variable o su rótulo: que lo sigan sus
  // pestañas, su aspecto, sus ajustes y su posición guardada
  function renombrar(viejo, nuevo) {
    if (viejo === nuevo) { return; }
    var co = window.nlwContenedores, cfg = co && co.config();
    if (cfg) {
      cfg.contenedores.forEach(function (c) {
        c.pestañas.forEach(function (p) {
          p.controles = p.controles.map(function (k) { return k === viejo ? nuevo : k; }).filter(Boolean);
        });
      });
      ['aspectos', 'controles'].forEach(function (k) {     // su aspecto (aspectos.js) y sus ajustes (editor.js)
        if (cfg[k] && cfg[k][viejo]) {
          if (nuevo) { cfg[k][nuevo] = cfg[k][viejo]; }
          delete cfg[k][viejo];
        }
      });
      if (window.nlwEditor && nlwEditor.aplicarAspecto) { nlwEditor.aplicarAspecto(); }
      co.guardar(); co.refrescar();
    }
    nlwEditor.renombrarPos(viejo, nuevo);
  }

  var NOMBRES = [['button', 'Botón'], ['slider', 'Deslizador'], ['switch', 'Interruptor'], ['chooser', 'Selector'],
                 ['inputBox', 'Entrada'], ['monitor', 'Monitor'], ['plot', 'Gráfica'], ['output', 'Salida'], ['textBox', 'Nota']];
  function crear(tipo) {
    var lista = wc().widgets(), co = window.nlwContenedores;
    // de momento, debajo de todo; al aceptar, a la pestaña abierta del primer marco, si lo hay
    var abajo = Math.max.apply(Math, [0].concat(lista.filter(function (w) { return !(co && co.excluido(w)); })
      .map(function (w) { return w.y + w.height; })).concat(co ? [co.extension().height] : []));
    var r = document.querySelector('.netlogo-widget-container').getBoundingClientRect();
    // Un botón recién creado aún no tiene «compilation» y, fuera del modo de edición de NetLogo Web, su
    // plantilla la lee en cada fotograma (TypeError … reading 'success'): se crea con ese modo puesto y se le
    // da una provisional; al aceptar el diálogo, NetLogo Web lo compila y pone la suya.
    var rc = wc().ractive;
    rc.set('isEditing', true);
    try { wc().createWidget(tipo, r.left + window.scrollX + 20, r.top + window.scrollY + Math.ceil((abajo + 10) / 10) * 10); }
    finally {
      lista = wc().widgets();
      var w = lista[lista.length - 1];
      if (w && !w.compilation) { w.compilation = { success: false, messages: [] }; }
      rc.set('isEditing', false);
    }
    alCerrar(function () {
      if (wc().widgets().indexOf(w) < 0) { return; }       // cancelado: NetLogo Web ya lo ha quitado
      var pest = document.querySelector('.nlw-cont .nlw-pest.si');
      if (pest && co) {
        var b = pest.getBoundingClientRect();
        co.soltado(w, { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 });
      }
      nlwEditor.guardarPos(w);
      sucios[w.id] = true;
      rehacer();
      nlwEditor.actualizar();
      nlwEditor.elegir(w);
    });
  }
  function editar(w) {
    var comp = wc().ractive.findAllComponents('').find(function (c) { return c.get('widget') === w; });
    if (!comp) { return; }
    var antes = nlwEditor.clave(w);
    // al aceptar, NetLogo Web le pone su tamaño estándar (un monitor de 100 de alto vuelve a 60): el sitio y el
    // tamaño son cosa de la disposición, así que se conservan
    var caja = { x: w.x, y: w.y, width: w.width, height: w.height };
    comp.fire('edit-widget');
    alCerrar(function () {
      Object.assign(w, caja);
      sucios[w.id] = true;
      rehacer();
      renombrar(antes, nlwEditor.clave(w));
      nlwEditor.actualizar();
      nlwEditor.pintar();
    });
  }
  function quitar(w) {
    var k = nlwEditor.clave(w);
    nlwEditor.elegir(null);
    // como «Delete» en el menú de NetLogo Web (removeWidgetById pide además los argumentos del aviso)
    var comp = wc().ractive.findAllComponents('').find(function (c) { return c.get('widget') === w; });
    if (comp) { comp.fire('unregister-widget', w.id, false, comp.getExtraNotificationArgs()); }
    else { wc().removeWidgetById(w.id, false, []); }
    renombrar(k, null);
    rehacer();
    nlwEditor.actualizar();
  }

  // --- Para editor.js: su sección del panel y sus botones en «Control elegido» ----------------------
  var confirmar = null;   // id del control que espera la segunda pulsación de «Quitar»
  window.nlwNuevos = {
    seccion: function (editando) {
      if (!editando) { return ''; }
      var E = window.nlwEditor;
      var botones = NOMBRES.map(function (n) {
        return E && E.botonIcono ? E.botonIcono(n[0], n[1], { accion: 'nuevo', tipo: n[0] })
          : '<button data-accion="nuevo" data-tipo="' + n[0] + '">' + n[1] + '</button>';
      }).join('');
      var ayuda = 'Se abre el diálogo de NetLogo. El control va a la pestaña abierta o debajo de todo; después se mueve ' +
        'como los demás. Si usa procedimientos nuevos, escríbelos en el Código y pulsa «Recompile Code».';
      return '<div class="nlw-sec"><div class="nlw-titulo">Añadir un control</div>' +
        '<div class="' + (E && E.botonIcono ? 'nlw-iconos' : 'nlw-nuevos') + '">' + botones + '</div>' +
        '<details class="nlw-como"><summary>Cómo se usa</summary><div class="nlw-ayuda">' + ayuda + '</div></details>' +
        (this.cambiado() ? '<button class="nlw-accion" data-accion="nuevo-restablecer">' +
        'Volver a los controles, el código y la información del modelo</button>' : '') + '</div>';
    },
    botones: function (w) {
      if (w.type === 'view') { return ''; }
      var E = window.nlwEditor;
      if (E && E.botonIcono && confirmar !== w.id) {
        return '<div class="nlw-fila"><span>El control</span><div class="nlw-iconos">' +
          E.botonIcono('editar', 'Editar en el diálogo de NetLogo…', { accion: 'nuevo-editar' }) +
          E.botonIcono('quitar', 'Quitar el control del modelo', { accion: 'nuevo-quitar' }, 'nlw-peligro') + '</div></div>';
      }
      return '<div class="nlw-fila nlw-dos"><button class="nlw-accion" data-accion="nuevo-editar" title="Abre el diálogo de NetLogo">Editar…</button>' +
        '<button class="nlw-accion nlw-peligro" data-accion="nuevo-quitar">' +
        (confirmar === w.id ? '¿Seguro? Quitar' : 'Quitar') + '</button></div>' +
        (confirmar === w.id ? '<div class="nlw-ayuda">Si el código usa su variable, el modelo dejará de compilar.</div>' : '');
    },
    accion: function (d, w) {
      if (d.accion === 'nuevo') { crear(d.tipo); }
      else if (d.accion === 'nuevo-restablecer') { this.restablecer(); }
      else if (d.accion === 'nuevo-editar' && w) { editar(w); }
      else if (d.accion === 'nuevo-quitar' && w) {
        if (confirmar === w.id) { confirmar = null; quitar(w); }
        else { confirmar = w.id; nlwEditor.pintar(); }
      }
    },
    rehacer: function () { if (ids) { rehacer(); } },     // antes de descargar el .nlogox
    restablecer: function () {                         // vuelve al modelo tal como viene (recarga la página)
      try { localStorage.removeItem(CLAVE); } catch (e) { }
      location.reload();
    },
    cambiado: function () { return !!leer(); },
    // la Información editada en la página (paneles.js): al texto del modelo y al navegador
    // devuelve false si no ha cabido en el navegador (en el texto del modelo sí está: se puede descargar)
    info: function (texto) { codigo.textContent = conInfo(codigo.textContent, texto); return guardar(); },
    infoOriginal: function () { return infoDe(ORIGINAL); }
  };
  // el código que se cambie en «NetLogo Code» se guarda al salir de la página
  window.addEventListener('pagehide', function () { if (ids) { try { rehacer(); } catch (e) { } } });

  // --- Estilo: el diálogo de NetLogo Web con las variables del tema profesional --------------------
  var estilo = document.createElement('style');
  estilo.textContent = [
    '.nlw-nuevos{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px}',
    '.nlw-nuevos button{padding:6px 4px;border-radius:7px;border:1px solid var(--pro-borde-fuerte);background:var(--pro-panel);',
    ' color:var(--pro-texto);font:500 12px var(--pro-letra);cursor:pointer}',
    '.nlw-nuevos button:hover{border-color:var(--pro-acento);color:var(--pro-acento)}',
    '.nlw-dos{gap:6px}.nlw-dos .nlw-accion{margin-top:0}',
    '.nlw-peligro{color:var(--pro-activo) !important}',
    // el diálogo
    '.widget-edit-form-overlay{background:rgba(15,23,42,.35) !important;backdrop-filter:blur(1px)}',
    '.widget-edit-popup{background:var(--pro-panel) !important;color:var(--pro-texto) !important;border:1px solid var(--pro-borde) !important;',
    ' border-radius:12px !important;box-shadow:0 20px 48px rgba(16,24,40,.28) !important;padding:6px 8px 4px !important}',
    '.widget-edit-form{background:none !important;color:var(--pro-texto) !important;border:0 !important;font:13px/1.4 var(--pro-letra) !important;padding:12px 14px 12px !important}',
    '.widget-edit-closer{font:400 20px var(--pro-letra) !important;color:var(--pro-texto-3) !important;top:10px !important;right:14px !important}',
    '.widget-edit-closer:hover{color:var(--pro-texto) !important}',
    '.widget-edit-hint-text{font-size:11.5px !important;color:var(--pro-texto-3) !important;margin-top:4px}',
    '.widget-edit-form .netlogo-code{border:1px solid var(--pro-borde-fuerte) !important;border-radius:7px !important;overflow:hidden;background:var(--pro-campo)}',
    '.widget-edit-form .netlogo-code:focus-within{border-color:var(--pro-acento) !important;box-shadow:0 0 0 3px var(--pro-foco)}',
    '.widget-edit-form *{font-family:var(--pro-letra)}',
    '.widget-edit-form-title{font-size:15px !important;font-weight:600 !important;text-align:left !important;margin-bottom:12px}',
    '.widget-edit-form label{font-size:12.5px !important;color:var(--pro-texto-2) !important}',
    '.widget-edit-form .expander-text{font-size:11px !important;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--pro-texto-3) !important}',
    '.widget-edit-form input[type=text],.widget-edit-form input[type=number],.widget-edit-form select,.widget-edit-form textarea.widget-edit-textbox{',
    ' font:13px var(--pro-letra) !important;color:var(--pro-texto) !important;background:var(--pro-campo) !important;',
    ' border:1px solid var(--pro-borde-fuerte) !important;border-radius:7px !important;padding:5px 8px !important;box-shadow:none !important;outline:none}',
    '.widget-edit-form input[type=text]:focus,.widget-edit-form input[type=number]:focus,.widget-edit-form select:focus,.widget-edit-form textarea.widget-edit-textbox:focus{',
    ' border-color:var(--pro-acento) !important;box-shadow:0 0 0 3px var(--pro-foco) !important}',
    '.widget-edit-form .CodeMirror{font:13px/1.45 var(--pro-mono) !important;background:var(--pro-campo) !important;color:var(--pro-texto);',
    ' border:0 !important;border-radius:0 !important}',
    '.widget-edit-form input[type=checkbox]{accent-color:var(--pro-acento)}',
    '.widget-edit-form input[type=submit],.widget-edit-form input[type=button]{font:600 13px var(--pro-letra) !important;padding:7px 16px !important;',
    ' border-radius:7px !important;border:1px solid var(--pro-borde-fuerte) !important;background:var(--pro-panel) !important;',
    ' color:var(--pro-texto) !important;cursor:pointer;margin:0 4px}',
    '.widget-edit-form input[type=submit]{background:var(--pro-acento) !important;border-color:var(--pro-acento) !important;color:#fff !important}',
    '.widget-edit-form input[type=submit]:hover{background:var(--pro-acento-hover) !important}',
    '.widget-edit-form-button-container{margin-top:14px !important}',
    '.widget-edit-form .widget-edit-checkbox-wrapper label{color:var(--pro-texto) !important}'
  ].join('\n');

  // --- Arranque: cuando estén NetLogo Web y editor.js ---------------------------------------------
  var intentos = 0;
  var t = setInterval(function () {
    var listo = window.session && session.widgetController && session.widgetController.ractive && window.nlwEditor &&
      document.querySelector('.netlogo-widget-container > .netlogo-widget');
    if (listo) {
      clearInterval(t);
      document.head.appendChild(estilo);
      ids = wc().widgets().map(function (w) { return w.id; });
      var n = (trozos(codigo.textContent) || { hijos: [] }).hijos.length;
      if (n !== ids.length) { console.warn('nuevos.js: el modelo tiene ' + n + ' controles y la página ' + ids.length); ids = null; }
      if (descartado) { nlwEditor.aviso('El modelo ha cambiado: los controles añadidos y el código cambiado en este navegador para la versión anterior se han descartado.'); }
      nlwEditor.pintar();
    } else if (++intentos > 300) { clearInterval(t); }
  }, 100);
})();
