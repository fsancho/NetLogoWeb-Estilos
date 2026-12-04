// Los paneles de NetLogo Web de debajo del modelo (Command Center, NetLogo Code, Model Info), como CAJONES que salen
// por la derecha. Va con el tema profesional, después de cabecera.js:
//   ... --js estilo/contenedores.js --js estilo/aspectos.js --js estilo/cabecera.js --js estilo/paneles.js
// - Sus pestañas se ocultan; en la cabecera (cabecera.js; sin ella, en una tira en el borde derecho) hay tres botones:
//   Consola, Código e Información (Alt+1, Alt+2, Alt+3). Abrir uno cierra el que hubiera. Se cierra con su ×, con
//   Esc o con su botón. No tapa la página con un velo ni se cierra al hacer clic fuera: se puede usar el modelo con
//   él abierto.
// - Encima de la página; con la chincheta, FIJADO: la página deja ese sitio (se puede desplazar hasta lo que quedaba
//   debajo, y contenedores.js apila las columnas que no quepan). El ancho se cambia arrastrando su borde izquierdo.
//   Chincheta y anchos: preferencias de quien mira (localStorage), no del modelo.
// - La Información se puede EDITAR (en modo edición de editor.js: botón «Editar» en su cabecera): un editor de
//   Markdown (el CodeMirror de NetLogo Web, modo markdown) arriba y la vista previa, la de NetLogo Web, debajo,
//   al momento (ractive.set('info')). Se guarda con nuevos.js (nlwNuevos.info): en el navegador y en el .nlogox.
// - Un error al compilar: NetLogo Web lo avisa en un diálogo (.alert-dialog .alert-text, «(Line N) …») pero no abre
//   el código; aquí se abre el cajón del Código en esa línea (salvo que el código esté oculto para este modelo).
// - Por modelo (cfg.cajones de contenedores.js, va al .nlogox): cuáles se ocultan y cuál se abre al cargar
//   («Paneles de NetLogo» en el panel de editor.js).
// - Los nodos de NetLogo Web no se mueven (los gestiona Ractive): cada pestaña es un <label class="netlogo-tab"> con
//   su casilla (#console-toggle, #code-tab-toggle, #info-toggle); marcada, NetLogo Web crea su contenido
//   (div.netlogo-tab-content) detrás. Aquí se marcan y desmarcan esas casillas, y el contenido se coloca con
//   position: fixed dentro del marco del cajón (div.nlw-cajon, propio).
(function () {
  var TIPOS = [
    { k: 'consola', casilla: 'console-toggle', clase: 'netlogo-command-center', titulo: 'Consola', ancho: 460,
      ayuda: 'Órdenes de NetLogo (Command Center)', icono: '<path d="M5 17l5-5-5-5M13 18h7"/>' },
    { k: 'codigo', casilla: 'code-tab-toggle', clase: 'netlogo-code-container', titulo: 'Código', ancho: 680,
      ayuda: 'El código del modelo (NetLogo Code)', icono: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>' },
    { k: 'info', casilla: 'info-toggle', clase: 'netlogo-info', titulo: 'Información', ancho: 540,
      ayuda: 'La información del modelo (Model Info)', icono: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>' }
  ];
  var CAB = 44, MIN = 320, BORDE = 8;
  var svg = function (d, t) { return '<svg viewBox="0 0 24 24" width="' + (t || 17) + '" height="' + (t || 17) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var CHINCHETA = '<path d="M9 3h6M10 3v6l-3 4h10l-3-4V3M12 13v8"/>';
  var LAPIZ = '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>';
  var raiz = document.documentElement;
  var PREF = 'nlw-cajones';
  var pref = (function () { try { return JSON.parse(localStorage.getItem(PREF)) || {}; } catch (e) { return {}; } })();
  pref.ancho = pref.ancho || {};
  function guardarPref() { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) { } }
  var tipo = function (k) { return TIPOS.find(function (t) { return t.k === k; }) || null; };
  var casilla = function (t) { return document.getElementById(t.casilla); };
  var cfg = function () { return window.nlwContenedores && nlwContenedores.listo && nlwContenedores.listo() ? nlwContenedores.config() : {}; };
  var conf = function () { return cfg().cajones || {}; };
  var oculto = function (t) { return (conf().ocultos || []).indexOf(t.k) >= 0; };
  var abierto = null, marco = null, botones = null, tira = null, marcoAntes = null;

  // --- Abrir y cerrar: las casillas de NetLogo Web ---------------------------------
  function abrir(k) {
    TIPOS.forEach(function (t) {
      var c = casilla(t);
      if (c && c.checked !== (t.k === k)) { c.click(); }
    });
    sincronizar();
  }
  function cerrar() { abrir(null); }
  function alternar(k) { abrir(abierto === k ? null : k); }
  // lo que está marcado manda (NetLogo Web también puede abrir uno: el código, si hay un error al compilar). Si hay
  // más de uno, se queda el nuevo
  function sincronizar() {
    var marcados = TIPOS.filter(function (t) { var c = casilla(t); return c && c.checked; }).map(function (t) { return t.k; });
    var k = marcados.length > 1 ? (marcados.find(function (x) { return x !== abierto; }) || marcados[0]) : (marcados[0] || null);
    if (marcados.length > 1) {
      TIPOS.forEach(function (t) { var c = casilla(t); if (c && c.checked && t.k !== k) { c.click(); } });
    }
    var cambia = k !== abierto;
    abierto = k;
    TIPOS.forEach(function (t) { raiz.classList.toggle('nlw-cajon-' + t.k, t.k === k); });
    raiz.classList.toggle('nlw-cajon-abierto', !!k);
    raiz.classList.toggle('nlw-cajon-fijo', !!pref.fijo);
    pintarMarco(); pintarBotones();
    if (k) { raiz.style.setProperty('--nlw-cajon-ancho', anchoDe(k) + 'px'); }
    if (cambia) { colocar(); reservar(); refrescar(); }
  }
  function anchoDe(k) {
    var a = pref.ancho[k] || tipo(k).ancho;
    return Math.max(MIN, Math.min(a, window.innerWidth - derecha() - 24));
  }
  var derecha = function () { return parseFloat(getComputedStyle(raiz).getPropertyValue('--nlw-cajon-der')) || BORDE; };
  // los editores de código (CodeMirror) no se dibujan bien si cambian de tamaño ocultos: que se rehagan
  function refrescar() {
    requestAnimationFrame(function () {
      document.querySelectorAll('.netlogo-tab-content .CodeMirror').forEach(function (e) { if (e.CodeMirror) { e.CodeMirror.refresh(); } });
    });
  }

  // --- El marco del cajón y su sitio --------------------------------------------------
  function pintarMarco() {
    if (!marco) {
      marco = document.createElement('div');
      marco.className = 'nlw-cajon';
      document.body.appendChild(marco);
    }
    var t = abierto && tipo(abierto);
    var html = !t ? '' : '<div class="nlw-cajon-cab"><span class="nlw-cajon-ico">' + svg(t.icono, 16) + '</span>' +
      '<span class="nlw-cajon-titulo">' + t.titulo + '</span>' +
      (t.k === 'info' && puedeEditarInfo() ? '<button class="nlw-cajon-editar' + (infoEd ? ' si' : '') + '" title="' + (infoEd
        ? 'Terminar de editar (Esc)' : 'Editar la información (Markdown)') + '">' + (infoEd ? 'Hecho' : svg(LAPIZ, 15) + 'Editar') + '</button>' : '') +
      '<button class="nlw-cajon-fijar' + (pref.fijo ? ' si' : '') + '" title="' + (pref.fijo
        ? 'Fijado: la página le deja sitio. Clic: encima de la página' : 'Encima de la página. Clic: fijarlo a un lado (la página le deja sitio)') +
      '">' + svg(CHINCHETA, 16) + '</button>' +
      '<button class="nlw-cajon-cerrar" title="Cerrar (Esc)">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 16) + '</button></div>' +
      '<div class="nlw-cajon-asa" title="Arrastra para cambiar el ancho"></div>';
    if (html !== marcoAntes) { marco.innerHTML = marcoAntes = html; }
  }
  // arriba: debajo de la cabecera mientras se vea; si no, junto al borde
  function colocar() {
    var c = document.querySelector('.nlw-cabecera'), top = BORDE;
    if (c && c.isConnected && getComputedStyle(c).display !== 'none') { top = Math.max(BORDE, c.getBoundingClientRect().bottom + BORDE); }
    raiz.style.setProperty('--nlw-cajon-top', Math.round(top) + 'px');
  }
  // fijado: lo que queda a la derecha de la página debe poder verse (un hueco al final que alarga el desplazamiento),
  // y contenedores.js lo descuenta del ancho de la ventana (nlwReserva)
  var hueco = null;
  function reservar() {
    var r = abierto && pref.fijo ? anchoDe(abierto) + derecha() + 16 : 0;
    if (r === (window.nlwReserva || 0) && (!r || (hueco && hueco.isConnected))) { return; }
    window.nlwReserva = r;
    if (!hueco) { hueco = document.createElement('div'); hueco.className = 'nlw-cajon-hueco'; }
    if (r) {
      var m = document.querySelector('.netlogo-widget-container') || document.body;
      var der = m.getBoundingClientRect().right + window.scrollX;
      hueco.style.cssText = 'left:' + Math.round(der) + 'px;width:' + r + 'px';
      document.body.appendChild(hueco);
    } else if (hueco.isConnected) { hueco.remove(); }
    window.dispatchEvent(new Event('resize'));
  }

  // --- Los botones: en la cabecera, o en una tira en el borde derecho --------------------
  function htmlBotones() {
    return TIPOS.filter(function (t) { return !oculto(t); }).map(function (t, i) {
      return '<button class="nlw-cab-cajon' + (abierto === t.k ? ' si' : '') + '" data-cajon="' + t.k + '" title="' + t.titulo + ' — ' +
        t.ayuda + ' (Alt+' + (TIPOS.indexOf(t) + 1) + ')" aria-label="' + t.titulo + '">' + svg(t.icono) + '</button>';
    }).join('');
  }
  // se compara con el último HTML puesto, no con innerHTML: el navegador lo reescribe (<path/> → <path></path>) y nunca
  // coincidiría; los botones se rehacían cada 500 ms y un clic que pillaba el cambio se perdía
  var botonesAntes = null, tiraAntes = null;
  function pintarBotones() {
    var html = htmlBotones();
    if (botones && botones.isConnected && html !== botonesAntes) { botones.innerHTML = botonesAntes = html; medir(); }
    if (tira && html !== tiraAntes) { tira.innerHTML = tiraAntes = html; tira.style.display = html ? '' : 'none'; }
  }
  // cabecera.js llama a esto cada vez que pinta su barra
  function enCabecera(barra) {
    botones = document.createElement('div');
    botones.className = 'nlw-cab-cajones';
    botones.innerHTML = botonesAntes = htmlBotones();
    barra.appendChild(botones);
    medir();
  }
  // la fila de la velocidad (NetLogo Web, subida a la barra) acaba antes de los botones
  function medir() {
    requestAnimationFrame(function () {
      var w = botones && botones.isConnected ? botones.offsetWidth : 0;
      raiz.style.setProperty('--nlw-cab-reserva', (w ? w + 14 : 0) + 'px');
    });
  }
  if (window.nlwCabecera && nlwCabecera.extra) { nlwCabecera.extra(enCabecera); }
  else {
    tira = document.createElement('div');
    tira.className = 'nlw-cajones-tira';
    document.body.appendChild(tira);
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-cajon]');
    if (b) { ev.preventDefault(); alternar(b.dataset.cajon); return; }
    if (ev.target.closest('.nlw-cajon-cerrar')) { cerrar(); return; }
    if (ev.target.closest('.nlw-cajon-editar')) { editarInfo(!infoEd); return; }
    if (ev.target.closest('.nlw-cajon-fijar')) {
      pref.fijo = !pref.fijo; guardarPref();
      raiz.classList.toggle('nlw-cajon-fijo', pref.fijo);
      pintarMarco(); window.nlwReserva = -1; reservar();
    }
  });

  // --- El ancho: arrastrando el borde izquierdo ------------------------------------------
  var arrastre = null;
  document.addEventListener('pointerdown', function (ev) {
    if (!ev.target.closest('.nlw-cajon-asa') || !abierto) { return; }
    ev.preventDefault();
    arrastre = { id: ev.pointerId };
    raiz.classList.add('nlw-cajon-arrastrando');
  });
  window.addEventListener('pointermove', function (ev) {
    if (!arrastre) { return; }
    var a = Math.round(window.innerWidth - derecha() - ev.clientX);
    a = Math.max(MIN, Math.min(a, window.innerWidth - derecha() - 24));
    pref.ancho[abierto] = a;
    raiz.style.setProperty('--nlw-cajon-ancho', a + 'px');
  });
  window.addEventListener('pointerup', function () {
    if (!arrastre) { return; }
    arrastre = null;
    raiz.classList.remove('nlw-cajon-arrastrando');
    guardarPref(); refrescar(); window.nlwReserva = -1; reservar();
  });

  // --- Teclado: Esc cierra (antes que el modo edición de editor.js); Alt+1/2/3 ------------
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && infoEd) { ev.stopPropagation(); ev.preventDefault(); editarInfo(false); return; }
    if (ev.key === 'Escape' && abierto) { ev.stopPropagation(); ev.preventDefault(); cerrar(); return; }
    var n = ev.altKey && !ev.ctrlKey && !ev.metaKey && /^Digit[1-3]$/.test(ev.code) ? +ev.code.slice(5) : 0;
    if (n && !oculto(TIPOS[n - 1])) { ev.preventDefault(); alternar(TIPOS[n - 1].k); }
  }, true);

  // --- Editar la Información ----------------------------------------------------------------
  var infoEd = false, editorInfo = null, cajaInfo = null, plazoVista = null, plazoGuardar = null;
  var editandoPagina = function () { return raiz.classList.contains('nlw-editando'); };
  var puedeEditarInfo = function () { return editandoPagina() && !!window.CodeMirror && !!(window.session && session.widgetController); };
  function editarInfo(si) {
    if (si === infoEd) { return; }
    infoEd = si;
    raiz.classList.toggle('nlw-info-editando', si);
    if (si) {
      cajaInfo = document.createElement('div');
      cajaInfo.className = 'nlw-info-editor';
      cajaInfo.innerHTML = '<div class="nlw-info-aviso">Markdown: # título, **negrita**, *cursiva*, - listas, [enlace](https://…). ' +
        'Debajo, cómo queda.' + (window.nlwNuevos && nlwNuevos.info ? '' : ' <b>No se guarda</b> (falta nuevos.js).') + '</div>';
      document.body.appendChild(cajaInfo);
      var r = session.widgetController.ractive;
      editorInfo = CodeMirror(cajaInfo, { value: r.get('info') || '', mode: 'markdown', theme: 'netlogo-default', lineWrapping: true });
      editorInfo.on('change', function () {
        clearTimeout(plazoVista); clearTimeout(plazoGuardar);
        plazoVista = setTimeout(function () { r.set('info', editorInfo.getValue()); }, 150);
        plazoGuardar = setTimeout(guardarInfo, 600);
      });
      setTimeout(function () { editorInfo.refresh(); editorInfo.focus(); }, 30);
    } else {
      clearTimeout(plazoVista);
      if (editorInfo) { session.widgetController.ractive.set('info', editorInfo.getValue()); guardarInfo(); }
      if (cajaInfo) { cajaInfo.remove(); }
      cajaInfo = editorInfo = null;
    }
    pintarMarco();
  }
  function guardarInfo() {
    clearTimeout(plazoGuardar);
    if (editorInfo && window.nlwNuevos && nlwNuevos.info) { nlwNuevos.info(editorInfo.getValue()); }
  }
  // al salir del modo edición o al cerrar la Información, se termina
  new MutationObserver(function () {
    if (infoEd && (!editandoPagina() || abierto !== 'info')) { editarInfo(false); } else { pintarMarco(); }
  }).observe(raiz, { attributes: true, attributeFilter: ['class'] });

  // --- Un error al compilar: el código, en su línea ------------------------------------------
  var avisado = '';
  function mirarErrores() {
    var a = document.querySelector('.alert-dialog .alert-text'), txt = a && a.offsetParent ? a.textContent : '';
    if (txt === avisado) { return; }
    avisado = txt;
    var m = /\(Line (\d+)\)/.exec(txt);
    if (!m || oculto(tipo('codigo'))) { return; }
    abrir('codigo');
    setTimeout(function () {
      var e = document.querySelector('.netlogo-code-container .CodeMirror'), cm = e && e.CodeMirror;
      if (!cm) { return; }
      var n = +m[1] - 1;
      cm.refresh(); cm.setCursor(n, 0);
      cm.scrollIntoView({ line: n, ch: 0 }, 120);
      cm.addLineClass(n, 'background', 'nlw-linea-error');
      setTimeout(function () { cm.removeLineClass(n, 'background', 'nlw-linea-error'); }, 4000);
    }, 120);
  }

  // --- Lo que usa editor.js (la sección del panel) -----------------------------------------
  function guardarConf(cambios) {
    var c = cfg(); if (!window.nlwContenedores) { return; }
    var n = Object.assign({}, c.cajones || {}, cambios);
    if (!n.ocultos || !n.ocultos.length) { delete n.ocultos; }
    if (!n.inicio) { delete n.inicio; }
    if (Object.keys(n).length) { c.cajones = n; } else { delete c.cajones; }
    nlwContenedores.guardar();
    if (abierto && oculto(tipo(abierto))) { cerrar(); }
    pintarBotones();
  }
  window.nlwPaneles = {
    seccion: function () {
      if (!window.nlwContenedores) { return ''; }
      var c = conf();
      return '<div class="nlw-sec"><div class="nlw-titulo">Paneles de NetLogo</div>' +
        TIPOS.map(function (t) {
          return '<div class="nlw-fila"><span>' + t.titulo + '</span><button class="nlw-int ' + (oculto(t) ? '' : 'si') +
            '" data-accion="caj-ver" data-cajonver="' + t.k + '" title="Su botón se ve en la cabecera"></button></div>';
        }).join('') +
        '<div class="nlw-fila"><span>Abierto al cargar</span><select data-clave="caj-inicio">' +
        [['', 'Ninguno']].concat(TIPOS.filter(function (t) { return !oculto(t); }).map(function (t) { return [t.k, t.titulo]; }))
          .map(function (o) { return '<option value="' + o[0] + '"' + ((c.inicio || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="nlw-ayuda">Se abren con los botones de la cabecera o con Alt+1, Alt+2 y Alt+3. Un panel oculto no tiene ' +
        'botón para quien use la página (por ejemplo, el código para los alumnos).</div></div>';
    },
    accion: function (d) {
      if (d.accion === 'caj-ver') {
        var o = (conf().ocultos || []).slice(), i = o.indexOf(d.cajonver);
        if (i >= 0) { o.splice(i, 1); } else { o.push(d.cajonver); }
        guardarConf({ ocultos: o, inicio: o.indexOf(conf().inicio) >= 0 ? null : conf().inicio });
      }
    },
    inicio: function (v) { guardarConf({ inicio: v || null }); },
    abrir: abrir, cerrar: cerrar, abierto: function () { return abierto; }
  };

  // --- Estilo ------------------------------------------------------------------------------
  var C = '.nlw-cajones';   // en <html> cuando todo está listo
  var estilo = document.createElement('style');
  estilo.textContent = [
    ':root{--nlw-cajon-der:' + BORDE + 'px;--nlw-cajon-top:' + BORDE + 'px;--nlw-cajon-ancho:480px}',
    // con el panel de editor.js abierto (también a la derecha), el cajón va a su izquierda
    'html:has(.nlw-panel.abierto){--nlw-cajon-der:316px}',
    // las pestañas de NetLogo Web, fuera; su zona, sin marco
    C + ' .netlogo-tab{display:none !important}',
    C + ' .netlogo-tab-area{box-shadow:none !important;border:0 !important;background:none !important;overflow:visible !important;margin:0 !important}',
    // el marco
    '.nlw-cajon{display:none;position:fixed;z-index:60;top:var(--nlw-cajon-top);right:var(--nlw-cajon-der);bottom:' + BORDE + 'px;',
    ' width:var(--nlw-cajon-ancho);box-sizing:border-box;background:var(--pro-panel);border:1px solid var(--pro-borde);',
    ' border-radius:calc(var(--pro-radio) + 2px);box-shadow:0 12px 40px -8px rgba(15,23,42,.28),0 2px 6px rgba(15,23,42,.08)}',
    '.nlw-cajon-abierto .nlw-cajon{display:block;animation:nlw-cajon-entra .16s ease-out}',
    '@keyframes nlw-cajon-entra{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}',
    '.nlw-cajon-cab{display:flex;align-items:center;gap:8px;height:' + CAB + 'px;padding:0 8px 0 14px;box-sizing:border-box;',
    ' border-bottom:1px solid var(--pro-borde);color:var(--pro-texto)}',
    '.nlw-cajon-ico{display:flex;color:var(--pro-acento)}',
    '.nlw-cajon-titulo{flex:1;font:600 calc(13.5px * var(--pro-escala, 1)) var(--pro-letra)}',
    '.nlw-cajon-cab button{display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:6px;background:none;',
    ' color:var(--pro-texto-3);cursor:pointer}',
    '.nlw-cajon-cab button:hover{background:var(--pro-hover);color:var(--pro-texto)}',
    '.nlw-cajon-fijar.si{color:var(--pro-acento);background:var(--pro-acento-suave)}',
    '.nlw-cajon-asa{position:absolute;left:-4px;top:0;bottom:0;width:8px;cursor:ew-resize}',
    '.nlw-cajon-asa:hover,.nlw-cajon-arrastrando .nlw-cajon-asa{background:linear-gradient(90deg,transparent 3px,var(--pro-acento) 3px,var(--pro-acento) 5px,transparent 5px)}',
    '.nlw-cajon-arrastrando{cursor:ew-resize;user-select:none}',
    '.nlw-cajon-hueco{position:absolute;top:0;height:1px;pointer-events:none}',
    '.nlw-cajon-cab .nlw-cajon-editar{width:auto;padding:0 10px;gap:5px;display:flex;align-items:center;font:600 12px var(--pro-letra);',
    ' color:var(--pro-texto-2);border:1px solid var(--pro-borde-fuerte)}',
    '.nlw-cajon-cab .nlw-cajon-editar.si{background:var(--pro-acento);color:#fff;border-color:transparent}',
    // editando la Información: el editor arriba (la mitad), la vista de NetLogo Web debajo
    ':root{--nlw-info-ed:calc((100vh - var(--nlw-cajon-top) - ' + (CAB + 2 * BORDE) + 'px) * .5)}',
    '.nlw-info-editor{display:none;position:fixed;z-index:62;top:calc(var(--nlw-cajon-top) + ' + (CAB + 1) + 'px);',
    ' right:calc(var(--nlw-cajon-der) + 1px);width:calc(var(--nlw-cajon-ancho) - 2px);height:var(--nlw-info-ed);box-sizing:border-box;',
    ' flex-direction:column;background:var(--pro-campo-2);border-bottom:2px solid var(--pro-acento)}',
    '.nlw-info-editando.nlw-cajon-info .nlw-info-editor{display:flex}',
    '.nlw-info-aviso{flex:none;padding:6px 12px;font:11.5px var(--pro-letra);color:var(--pro-texto-3)}',
    '.nlw-info-editor .CodeMirror{flex:1;min-height:0;height:auto;margin:0 8px 8px;border:1px solid var(--pro-borde-fuerte);border-radius:6px;',
    ' font:12.5px/1.5 var(--pro-mono)}',
    '.nlw-info-editando' + C + ' .netlogo-info{top:calc(var(--nlw-cajon-top) + ' + (CAB + 1) + 'px + var(--nlw-info-ed)) !important}',
    '.nlw-linea-error{background:color-mix(in srgb, var(--pro-activo) 18%, transparent)}',
    // el contenido de NetLogo Web, colocado dentro del marco
    C + ' .netlogo-tab-content{position:fixed !important;z-index:61;margin:0 !important;box-sizing:border-box;',
    ' top:calc(var(--nlw-cajon-top) + ' + (CAB + 1) + 'px);right:calc(var(--nlw-cajon-der) + 1px);bottom:' + (BORDE + 1) + 'px;',
    ' width:calc(var(--nlw-cajon-ancho) - 2px) !important;height:auto !important;overflow:auto;border:0 !important;',
    ' border-radius:0 0 calc(var(--pro-radio) + 1px) calc(var(--pro-radio) + 1px);background:var(--pro-panel)}',
    C + ' .netlogo-codeusage-popup{z-index:62}',
    // consola: la salida oscura arriba, la orden abajo
    C + ' .netlogo-command-center{display:flex !important;flex-direction:column;gap:8px;padding:10px !important;background:var(--pro-panel) !important}',
    C + ' .netlogo-command-center .netlogo-output-area{flex:1;min-height:0;overflow:auto;margin:0 !important;border-radius:var(--pro-radio);',
    ' background:var(--pro-oscuro) !important;color:#d1d5db !important;border:0 !important}',
    C + ' .netlogo-command-center .netlogo-output-area::before{content:none}',
    C + ' .netlogo-command-center-input{display:flex !important;align-items:center;gap:6px;margin:0 !important;flex:none}',
    C + ' .netlogo-command-center-input > label{flex:none}',
    C + ' .netlogo-command-center-select{width:auto !important;max-width:120px;height:30px;border:1px solid var(--pro-borde-fuerte);border-radius:6px;background:var(--pro-campo);',
    ' color:var(--pro-texto);font:13px var(--pro-letra);padding:0 6px}',
    C + ' .netlogo-command-center-editor .CodeMirror{height:28px !important;padding:0 4px;border:0 !important;font-size:12.5px;background:transparent}',
    C + ' .netlogo-command-center-editor .CodeMirror-lines{padding:6px 0 !important}',
    C + ' .netlogo-command-center-editor{flex:1 1 0 !important;min-width:0;width:auto !important;height:30px !important;box-sizing:border-box;border:1px solid var(--pro-borde-fuerte) !important;border-radius:6px;overflow:hidden;background:var(--pro-campo)}',
    C + ' .netlogo-command-center-editor:focus-within{border-color:var(--pro-acento) !important;box-shadow:0 0 0 3px var(--pro-foco)}',
    C + ' .netlogo-command-center-button{flex:none !important;width:auto !important;margin:0 !important;height:30px;padding:0 12px;border:1px solid var(--pro-borde-fuerte) !important;border-radius:6px !important;',
    ' background:var(--pro-panel) !important;color:var(--pro-texto-2) !important;font:600 12px var(--pro-letra) !important;box-shadow:none !important;cursor:pointer}',
    C + ' .netlogo-command-center-button:hover{background:var(--pro-hover) !important}',
    // código: la fila de arriba (ir a un procedimiento, compilar) y el editor hasta abajo
    C + ' .netlogo-code-container{display:flex !important;flex-direction:column;overflow:hidden !important}',
    C + ' .netlogo-codetab-widget-list{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 10px;margin:0 !important;flex:none;',
    ' border-bottom:1px solid var(--pro-borde);font:12.5px var(--pro-letra);color:var(--pro-texto-2)}',
    C + ' .netlogo-codetab-widget-list > *{margin:0 !important}',
    C + ' .netlogo-codetab-widget-listitem{list-style:none;padding:0 !important;width:auto !important;height:auto !important;display:flex;align-items:center;gap:6px}',
    C + ' .netlogo-codetab-widget-list .chosen-container{width:220px !important}',
    C + ' .netlogo-codetab-widget-list .chosen-single{height:28px !important;line-height:26px !important;box-sizing:border-box;border:1px solid var(--pro-borde-fuerte) !important;',
    ' border-radius:6px !important;background:var(--pro-campo) !important;box-shadow:none !important;color:var(--pro-texto-2) !important;font:12.5px var(--pro-letra) !important}',
    C + ' .netlogo-recompilation-button{width:auto !important;white-space:nowrap;margin:0 !important}',
    C + ' .netlogo-autocomplete-label{font:12.5px var(--pro-letra) !important;color:var(--pro-texto-2)}',
    C + ' .netlogo-autocomplete-checkbox{margin:0 !important;accent-color:var(--pro-acento)}',
    C + ' .netlogo-codetab-widget-list input[type=text],' + C + ' .netlogo-codetab-widget-list input:not([type]){height:28px;box-sizing:border-box;',
    ' border:1px solid var(--pro-borde-fuerte);border-radius:6px;padding:0 8px;background:var(--pro-campo);color:var(--pro-texto);font:12.5px var(--pro-letra)}',
    C + ' .netlogo-codetab-widget-list button{height:28px;padding:0 12px;border-radius:6px !important;border:1px solid transparent !important;',
    ' background:var(--pro-acento) !important;color:#fff !important;font:600 12px var(--pro-letra) !important;cursor:pointer;box-shadow:none !important}',
    C + ' .netlogo-codetab-widget-list button:disabled{background:var(--pro-campo-2) !important;color:var(--pro-texto-3) !important;cursor:default}',
    C + ' .netlogo-code-container .netlogo-code-tab{flex:1;min-height:0;height:auto !important;border:0 !important;margin:0 !important}',
    C + ' .netlogo-code-container .CodeMirror{height:100% !important;font-size:12.5px}',
    // información: como una nota con Markdown, para leerla
    C + ' .netlogo-info{padding:16px 22px !important;font-family:var(--pro-letra) !important;font-size:calc(13.5px * var(--pro-escala, 1)) !important;',
    ' line-height:1.6;color:var(--pro-texto-2)}',
    C + ' .netlogo-info h1,' + C + ' .netlogo-info h2,' + C + ' .netlogo-info h3{background:none !important;color:var(--pro-texto) !important;',
    ' padding:0 !important;margin:.9em 0 .4em !important;font-family:var(--pro-letra) !important;font-weight:650;letter-spacing:-.01em;line-height:1.25;border:0 !important}',
    C + ' .netlogo-info h1{font-size:calc(20px * var(--pro-escala, 1)) !important;margin-top:.1em !important}',
    C + ' .netlogo-info h2{font-size:calc(16px * var(--pro-escala, 1)) !important;text-transform:none !important}',
    C + ' .netlogo-info h3{font-size:calc(14px * var(--pro-escala, 1)) !important}',
    C + ' .netlogo-info a{color:var(--pro-acento)}',
    C + ' .netlogo-info code{font-family:var(--pro-mono);font-size:.9em;background:var(--pro-campo-2);color:var(--pro-texto);padding:1px 5px;border-radius:4px}',
    C + ' .netlogo-info pre{background:var(--pro-campo-2) !important;border:0 !important;border-radius:6px;padding:8px 12px !important}',
    C + ' .netlogo-info pre code{background:none;padding:0}',
    C + ' .netlogo-info li::marker{color:var(--pro-acento)}',
    // los botones de la cabecera
    '.nlw-cab-cajones{display:flex;align-items:center;gap:2px;margin-left:auto;padding-left:12px;border-left:1px solid var(--pro-borde);flex:none;',
    ' position:relative;z-index:42}',
    '.nlw-cab-cajones:empty{display:none}',
    '.nlw-cab-cajon,.nlw-cajones-tira button{display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:8px;background:none;',
    ' color:var(--pro-texto-3);cursor:pointer;transition:background .12s,color .12s}',
    '.nlw-cab-cajon:hover,.nlw-cajones-tira button:hover{background:var(--pro-hover);color:var(--pro-texto)}',
    '.nlw-cab-cajon.si,.nlw-cajones-tira button.si{background:var(--pro-acento-suave);color:var(--pro-acento)}',
    '.nlw-cab-acento .nlw-cab-cajones,.nlw-cab-oscura .nlw-cab-cajones{border-left-color:rgba(255,255,255,.25)}',
    '.nlw-cab-acento .nlw-cab-cajon,.nlw-cab-oscura .nlw-cab-cajon{color:rgba(255,255,255,.8)}',
    '.nlw-cab-acento .nlw-cab-cajon:hover,.nlw-cab-oscura .nlw-cab-cajon:hover,.nlw-cab-acento .nlw-cab-cajon.si,.nlw-cab-oscura .nlw-cab-cajon.si{background:rgba(255,255,255,.18);color:#fff}',
    // sin cabecera: una tira en el borde derecho
    '.nlw-cajones-tira{position:fixed;z-index:59;right:0;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:2px;padding:4px;',
    ' background:var(--pro-panel);border:1px solid var(--pro-borde);border-right:0;border-radius:10px 0 0 10px;box-shadow:var(--pro-sombra)}',
    '.nlw-cajon-abierto .nlw-cajones-tira{right:calc(var(--nlw-cajon-der) + var(--nlw-cajon-ancho) + 6px);border-right:1px solid var(--pro-borde);border-radius:10px}',
    // el botón «Personalizar» de editor.js (abajo a la derecha), a la izquierda del cajón abierto
    '.nlw-cajon-abierto .nlw-boton{right:calc(var(--nlw-cajon-der) + var(--nlw-cajon-ancho) + 12px) !important}',
    // ventana estrecha: el cajón, a todo lo ancho
    '@media (max-width: 720px){:root{--nlw-cajon-ancho:calc(100vw - 16px) !important}}'
  ].join('\n');
  document.head.appendChild(estilo);

  // --- Arranque: cuando estén las pestañas de NetLogo Web --------------------------------
  var intentos = 0;
  var t = setInterval(function () {
    var area = document.querySelector('.netlogo-tab-area');
    if (area && casilla(TIPOS[0]) && (!window.nlwContenedores || nlwContenedores.listo())) {
      clearInterval(t);
      raiz.classList.add('nlw-cajones');
      new MutationObserver(function () { requestAnimationFrame(sincronizar); })
        .observe(area, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      document.addEventListener('scroll', colocar, { capture: true, passive: true });
      window.addEventListener('resize', function () { colocar(); if (abierto) { raiz.style.setProperty('--nlw-cajon-ancho', anchoDe(abierto) + 'px'); } });
      sincronizar(); colocar();
      var ini = conf().inicio;
      if (ini && tipo(ini) && !oculto(tipo(ini))) { abrir(ini); }
      // si cambia la configuración desde fuera («Restablecer disposición»), los botones
      setInterval(pintarBotones, 500);
      setInterval(mirarErrores, 400);
    } else if (++intentos > 300) { clearInterval(t); }
  }, 100);
})();
