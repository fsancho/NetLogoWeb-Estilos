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
//   Encima, una BARRA DE MARKDOWN (títulos, negrita, cursiva, código, enlace, imagen, listas, cita, bloque de código,
//   línea, deshacer) que escribe solo lo que entiende el intérprete de NetLogo Web (markdown-js; ver BARRA_MD), con
//   atajos (Ctrl+B, I, E, K), Intro que continúa una lista y una chuleta («?»). El editor tiene colores con un modo
//   propio (nlw-markdown): NetLogo Web solo trae el de NetLogo.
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
  // en la página publicada (publicado.js) mandan además sus opciones: consola (oculta si no se pide), código, información
  var PUB = window.nlwPublicado || null;
  var ocultoAlPublicar = function (t) {
    return !!PUB && ((t.k === 'consola' && !PUB.consola) || (t.k === 'codigo' && PUB.codigo === 'oculto') || (t.k === 'info' && PUB.info === false));
  };
  var oculto = function (t) { return ocultoAlPublicar(t) || (conf().ocultos || []).indexOf(t.k) >= 0; };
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
    botones.className = 'nlw-cab-cajones nlw-cab-grupo';
    botones.innerHTML = botonesAntes = htmlBotones();
    barra.appendChild(botones);
    medir();
  }
  // la fila de la velocidad (NetLogo Web, subida a la barra) acaba antes de los botones
  function medir() {
    if (window.nlwCabecera && nlwCabecera.reservar) { nlwCabecera.reservar(); return; }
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
    var md = ev.target.closest('.nlw-md-barra [data-md]');
    if (md) { accionMd(md.dataset.md); return; }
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
    var chuleta = cajaInfo && cajaInfo.querySelector('.nlw-md-ayuda');
    if (ev.key === 'Escape' && chuleta && !chuleta.hidden) { ev.stopPropagation(); ev.preventDefault(); chuleta.hidden = true; estadoBarraMd(); return; }
    if (ev.key === 'Escape' && infoEd) { ev.stopPropagation(); ev.preventDefault(); editarInfo(false); return; }
    if (ev.key === 'Escape' && abierto) { ev.stopPropagation(); ev.preventDefault(); cerrar(); return; }
    var n = ev.altKey && !ev.ctrlKey && !ev.metaKey && /^Digit[1-3]$/.test(ev.code) ? +ev.code.slice(5) : 0;
    if (n && !oculto(TIPOS[n - 1])) { ev.preventDefault(); alternar(TIPOS[n - 1].k); }
  }, true);

  // --- Editar la Información ----------------------------------------------------------------
  var infoEd = false, editorInfo = null, cajaInfo = null, plazoVista = null, plazoGuardar = null, plazoMarcar = null;
  var editandoPagina = function () { return raiz.classList.contains('nlw-editando'); };
  var puedeEditarInfo = function () { return editandoPagina() && !!window.CodeMirror && !!(window.session && session.widgetController); };
  function editarInfo(si) {
    if (si === infoEd) { return; }
    infoEd = si;
    raiz.classList.toggle('nlw-info-editando', si);
    if (si) {
      cajaInfo = document.createElement('div');
      cajaInfo.className = 'nlw-info-editor';
      cajaInfo.innerHTML = htmlBarraMd() + '<div class="nlw-md-ayuda" hidden>' + AYUDA_MD + '</div>';
      document.body.appendChild(cajaInfo);
      // que la barra no le quite el foco al editor
      cajaInfo.addEventListener('mousedown', function (ev) { if (ev.target.closest('.nlw-md-barra')) { ev.preventDefault(); } });
      var r = session.widgetController.ractive;
      definirModoMd();
      var atajo = function (k) { return function () { accionMd(k); }; };
      editorInfo = CodeMirror(cajaInfo, { value: r.get('info') || '', mode: 'nlw-markdown', theme: 'netlogo-default', lineWrapping: true,
        extraKeys: { 'Ctrl-B': atajo('negrita'), 'Cmd-B': atajo('negrita'), 'Ctrl-I': atajo('cursiva'), 'Cmd-I': atajo('cursiva'),
                     'Ctrl-E': atajo('codigo'), 'Cmd-E': atajo('codigo'), 'Ctrl-K': atajo('enlace'), 'Cmd-K': atajo('enlace'), Enter: intro } });
      editorInfo.on('change', function () {
        clearTimeout(plazoVista); clearTimeout(plazoGuardar);
        plazoVista = setTimeout(function () { r.set('info', editorInfo.getValue()); ponerImagenes(); }, 150);
        plazoGuardar = setTimeout(guardarInfo, 600);
      });
      editorInfo.on('cursorActivity', estadoBarraMd);
      editorInfo.on('changes', function () { estadoBarraMd(); clearTimeout(plazoMarcar); plazoMarcar = setTimeout(marcarImagenes, 120); });
      // una imagen arrastrada o pegada: se sube como con el botón
      editorInfo.on('drop', function (cm, ev) {
        var f = imagenDe(ev.dataTransfer);
        if (!f) { return; }
        ev.preventDefault();
        cm.setCursor(cm.coordsChar({ left: ev.clientX, top: ev.clientY }, 'window'));
        subirImagen(f);
      });
      editorInfo.on('paste', function (cm, ev) {
        var f = imagenDe(ev.clipboardData);
        if (f) { ev.preventDefault(); subirImagen(f); }
      });
      marcarImagenes();
      estadoBarraMd();
      setTimeout(function () { editorInfo.refresh(); editorInfo.focus(); }, 30);
    } else {
      clearTimeout(plazoVista);
      if (editorInfo) {   // al terminar, fuera las imágenes que ya no se usan
        var t = sinImagenesSobrantes(editorInfo.getValue());
        session.widgetController.ractive.set('info', t); ponerImagenes();
        guardarInfo(t);
      }
      if (cajaInfo) { cajaInfo.remove(); }
      cajaInfo = editorInfo = null;
    }
    pintarMarco();
  }
  var avisadoLleno = false;
  function guardarInfo(texto) {
    clearTimeout(plazoGuardar);
    if (typeof texto !== 'string') { texto = editorInfo ? editorInfo.getValue() : null; }
    if (texto == null || !window.nlwNuevos || !nlwNuevos.info) { return; }
    var cabe = nlwNuevos.info(texto) !== false;
    if (!cabe && !avisadoLleno && window.nlwEditor) {
      nlwEditor.aviso('La información, con sus imágenes, ya no cabe en el navegador: descarga el modelo (.nlogox) para no perderla.');
    }
    avisadoLleno = !cabe;
  }
  // al salir del modo edición o al cerrar la Información, se termina
  new MutationObserver(function () {
    if (infoEd && (!editandoPagina() || abierto !== 'info')) { editarInfo(false); } else { pintarMarco(); }
  }).observe(raiz, { attributes: true, attributeFilter: ['class'] });

  // --- La barra de Markdown ---------------------------------------------------------------------
  // El intérprete de la Información es el de NetLogo Web (markdown-js). Probado (04-12-2026): entiende # títulos,
  // **negrita**, _cursiva_, `código`, [enlaces](…), ![imágenes](…), listas, > citas, --- y el bloque de código
  // SANGRADO con 4 espacios. NO entiende ``` (sale como código en la línea), tablas, ~~tachado~~ ni ***las dos***
  // (sale roto; **_así_** sí). Una lista o una cita necesitan una línea en blanco delante y otra detrás (si no, el
  // párrafo de después se une al último punto), y --- detrás de un párrafo lo hace título: también en blanco delante.
  // Por eso la cursiva se escribe con _ y los botones de bloque dejan esas líneas en blanco.
  var Pos = function (l, c) { return CodeMirror.Pos(l, c); };
  var BARRA_MD = [
    { k: 'h1', t: 'Título (#)', x: 'T1' }, { k: 'h2', t: 'Título de sección (##)', x: 'T2' }, { k: 'h3', t: 'Subtítulo (###)', x: 'T3' }, '|',
    { k: 'negrita', t: 'Negrita: **así** (Ctrl+B)', x: '<b>B</b>' }, { k: 'cursiva', t: 'Cursiva: _así_ (Ctrl+I)', x: '<i>I</i>' },
    { k: 'codigo', t: 'Código en la línea: `así` (Ctrl+E)', d: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>' },
    { k: 'enlace', t: 'Enlace: [texto](https://…) (Ctrl+K)', d: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>' },
    { k: 'imagen', t: 'Imagen de la web: ![texto](https://…/imagen.png)', d: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>' },
    { k: 'subir', t: 'Subir una imagen tuya (también se puede arrastrar o pegar aquí). Se reduce y va dentro del modelo',
      d: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>' }, '|',
    { k: 'lista', t: 'Lista (- …)', d: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="3"/>' },
    { k: 'num', t: 'Lista numerada (1. …)', d: '<path d="M10 6h10M10 12h10M10 18h10M4 4.5h1.5V9M4 9h3M4 14.5c.5-.7 2.8-.9 2.8.6 0 1-2.8 2-2.8 3.4h3"/>' },
    { k: 'cita', t: 'Cita (> …)', d: '<path d="M4 5v14M9 8h11M9 12h11M9 16h7"/>' },
    { k: 'bloque', t: 'Bloque de código (sangrado con 4 espacios)', d: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 10l-2 2 2 2M14 10l2 2-2 2"/>' },
    { k: 'linea', t: 'Línea de separación (---)', d: '<path d="M3 12h18"/><path d="M7 7h10M7 17h10" stroke-opacity=".35"/>' }, '|',
    { k: 'deshacer', t: 'Deshacer (Ctrl+Z)', d: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>' },
    { k: 'rehacer', t: 'Rehacer (Ctrl+Y)', d: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>' },
    { k: 'ayuda', t: 'Qué se puede escribir', x: '?' }
  ];
  var AYUDA_MD = '<table>' + [
    ['# Título', 'título; ## y ### más pequeños'], ['**negrita**', 'negrita'], ['_cursiva_', 'cursiva (**_las dos_**)'],
    ['`código`', 'código en la línea'], ['[texto](https://…)', 'enlace'], ['![texto](https://…)', 'imagen de la web'],
    ['![texto][img-1]', 'imagen tuya: botón de subir, o arrástrala o pégala; va al final, dentro del modelo'],
    ['- punto<br>1. punto', 'listas: con una línea en blanco antes y después'], ['&gt; texto', 'cita'],
    ['····código', 'bloque de código: 4 espacios delante'], ['---', 'línea (con una línea en blanco antes)']
  ].map(function (f) { return '<tr><td><code>' + f[0] + '</code></td><td>' + f[1] + '</td></tr>'; }).join('') + '</table>' +
    '<p>No funcionan: tablas, ~~tachado~~, bloques con ``` ni ***negrita y cursiva*** con asteriscos.</p>' +
    '<p>Intro dentro de una lista sigue la lista; en un punto vacío, la acaba.</p>';
  function htmlBarraMd() {
    return '<div class="nlw-md-barra">' + BARRA_MD.map(function (b) {
      if (b === '|') { return '<span class="nlw-md-sep"></span>'; }
      return '<button type="button" data-md="' + b.k + '" title="' + b.t + '" aria-label="' + b.t + '">' + (b.d ? svg(b.d, 16) : b.x) + '</button>';
    }).join('') + (window.nlwNuevos && nlwNuevos.info ? '' : '<span class="nlw-md-nota"><b>No se guarda</b> (falta nuevos.js)</span>') + '</div>';
  }

  // colores en el editor: un modo sencillo, línea a línea
  function definirModoMd() {
    if (CodeMirror.modes['nlw-markdown']) { return; }
    CodeMirror.defineMode('nlw-markdown', function () {
      return {
        startState: function () { return { vacia: true, lista: false, cita: false, bloque: false }; },
        copyState: function (s) { return { vacia: s.vacia, lista: s.lista, cita: s.cita, bloque: s.bloque }; },
        blankLine: function (s) { s.vacia = true; s.lista = false; s.cita = false; },
        token: function (st, s) {
          var m;
          if (st.sol()) {
            var vacia = s.vacia; s.vacia = false; s.cita = false;
            if ((vacia || s.bloque) && !s.lista && st.match(/^( {4}|\t)/, false)) { st.skipToEnd(); s.bloque = true; return 'nlwmd-bloque'; }
            s.bloque = false;
            if ((m = st.match(/^(#{1,6})\s.*$/))) { return 'nlwmd-titulo nlwmd-t' + Math.min(m[1].length, 3); }
            if (st.match(/^(?:-{3,}|\*{3,}|_{3,})\s*$/)) { return 'nlwmd-linea'; }
            if (st.match(/^>\s?/)) { s.cita = true; return 'nlwmd-marca'; }
            if (st.match(/^\s*(?:[-*+]|\d+[.)])\s+/)) { s.lista = true; return 'nlwmd-marca'; }
          }
          var c = s.cita ? ' nlwmd-cita' : '';
          if (st.match(/^`[^`]+`/)) { return 'nlwmd-codigo' + c; }
          if (st.match(/^(\*\*|__)(?=\S)(.*?\S)\1/)) { return 'nlwmd-negrita' + c; }
          if (st.match(/^(\*|_)(?=[^\s*_])(.*?[^\s*_])?\1(?!\w)/)) { return 'nlwmd-cursiva' + c; }
          if (st.match(/^!?\[[^\]]*\]\([^)\s]*\)/) || st.match(/^!?\[[^\]]*\]\[[^\]]*\]/) || st.match(/^<https?:\/\/[^>\s]+>/)) { return 'nlwmd-enlace' + c; }
          st.next(); st.eatWhile(/[^`*_!\[<]/);
          return s.cita ? 'nlwmd-cita' : null;
        }
      };
    });
  }

  // negrita, cursiva, código: se pone o se quita alrededor de lo elegido (sin nada elegido, de la palabra del cursor)
  function envolver(cm, m) {
    var desde = cm.getCursor('from'), hasta = cm.getCursor('to'), L = m.length;
    if (!cm.somethingSelected()) {
      var p = cm.findWordAt(desde), w = cm.getRange(p.anchor, p.head);
      if (/[\p{L}\p{N}]/u.test(w)) { desde = p.anchor; hasta = p.head; }
    }
    var una = desde.line === hasta.line;
    if (una) {   // sin los espacios de los bordes: «**así **» no es negrita
      var s = cm.getLine(desde.line);
      while (desde.ch < hasta.ch && /\s/.test(s.charAt(desde.ch))) { desde = Pos(desde.line, desde.ch + 1); }
      while (hasta.ch > desde.ch && /\s/.test(s.charAt(hasta.ch - 1))) { hasta = Pos(hasta.line, hasta.ch - 1); }
    }
    var antes = cm.getRange(Pos(desde.line, Math.max(0, desde.ch - L)), desde), despues = cm.getRange(hasta, Pos(hasta.line, hasta.ch + L));
    if (antes === m && despues === m) {          // ya lo tiene alrededor: se quita
      cm.replaceRange('', hasta, Pos(hasta.line, hasta.ch + L));
      cm.replaceRange('', Pos(desde.line, desde.ch - L), desde);
      cm.setSelection(Pos(desde.line, desde.ch - L), Pos(hasta.line, hasta.ch - (una ? L : 0)));
      return;
    }
    var t = cm.getRange(desde, hasta);
    if (t.length >= 2 * L && t.slice(0, L) === m && t.slice(-L) === m) {   // lo elegido ya lo incluye: se quita
      cm.replaceRange(t.slice(L, -L), desde, hasta);
      cm.setSelection(desde, Pos(hasta.line, hasta.ch - (una ? 2 * L : L)));
      return;
    }
    cm.replaceRange(m + t + m, desde, hasta);
    cm.setSelection(Pos(desde.line, desde.ch + L), Pos(hasta.line, hasta.ch + (una ? L : 0)));
  }

  // títulos, listas, cita y bloque: al principio de cada línea elegida (si todas lo tienen, se quita)
  var FAMILIA = { h1: 'titulo', h2: 'titulo', h3: 'titulo', lista: 'lista', num: 'lista', cita: 'cita', bloque: 'bloque' };
  var QUITAR = { titulo: /^#{1,6}\s+/, lista: /^\s*(?:[-*+]|\d+[.)])\s+/, cita: /^>\s?/, bloque: /^(?: {4}|\t)/ };
  var nivel = function (l) { var m = /^(#{1,6})\s/.exec(l); return m ? m[1].length : 0; };
  function tiene(k, l) {
    switch (k) {
      case 'h1': return nivel(l) === 1;
      case 'h2': return nivel(l) === 2;
      case 'h3': return nivel(l) === 3;
      case 'lista': return /^\s*[-*+]\s+/.test(l);
      case 'num': return /^\s*\d+[.)]\s+/.test(l);
      case 'cita': return /^>/.test(l);
      case 'bloque': return /^(?: {4}|\t)/.test(l);
    }
    return false;
  }
  function prefijar(cm, k) {
    var fam = FAMILIA[k], elegido = cm.somethingSelected();
    var a = cm.getCursor('from').line, b = cm.getCursor('to').line;
    if (b > a && cm.getCursor('to').ch === 0) { b--; }
    var lineas = [];
    for (var i = a; i <= b; i++) { lineas.push(cm.getLine(i)); }
    var llenas = lineas.filter(function (l) { return l.trim(); });
    var quitar = llenas.length > 0 && llenas.every(function (l) { return tiene(k, l); });
    var n = 0;
    var nuevas = lineas.map(function (l) {
      if (!l.trim() && lineas.length > 1) { return l; }
      if (quitar) { return l.replace(QUITAR[fam], ''); }
      if (fam === 'bloque') { return '    ' + l; }
      n++;
      return (k === 'num' ? n + '. ' : { h1: '# ', h2: '## ', h3: '### ', lista: '- ', cita: '> ' }[k]) + l.replace(QUITAR[fam], '');
    });
    cm.replaceRange(nuevas.join('\n'), Pos(a, 0), Pos(b, cm.getLine(b).length));
    if (!quitar && fam !== 'titulo') {   // una línea en blanco delante y otra detrás, si hace falta
      var ajena = function (l) { return l != null && l.trim() && !QUITAR[fam].test(l); };
      if (b + 1 < cm.lineCount() && ajena(cm.getLine(b + 1))) { cm.replaceRange('\n', Pos(b, cm.getLine(b).length)); }
      if (a > 0 && ajena(cm.getLine(a - 1))) { cm.replaceRange('\n', Pos(a, 0)); a++; b++; }
    }
    if (elegido) { cm.setSelection(Pos(a, 0), Pos(b, cm.getLine(b).length)); } else { cm.setCursor(Pos(b, cm.getLine(b).length)); }
  }

  // enlace o imagen: lo elegido es el texto (o la dirección, si lo parece); queda elegido lo que falta
  function enlace(cm, img) {
    var t = cm.getSelection(), d = cm.getCursor('from'), pre = img ? '!' : '';
    if (/^(https?:\/\/|www\.)\S+$/.test(t.trim())) {
      var texto = img ? 'imagen' : 'texto';
      cm.replaceSelection(pre + '[' + texto + '](' + t.trim() + ')');
      cm.setSelection(Pos(d.line, d.ch + pre.length + 1), Pos(d.line, d.ch + pre.length + 1 + texto.length));
      return;
    }
    t = t.replace(/\s*\n\s*/g, ' ');
    if (!t) { t = img ? 'imagen' : 'enlace'; }
    cm.replaceSelection(pre + '[' + t + '](https://)');
    var ini = d.ch + pre.length + t.length + 3;
    cm.setSelection(Pos(d.line, ini), Pos(d.line, ini + 8));   // «https://», para pegar encima la dirección
  }

  // línea de separación, debajo de la línea del cursor (con las líneas en blanco que hagan falta)
  function linea(cm) {
    var l = cm.getCursor('to').line, llena = !!cm.getLine(l).trim(), ultima = l + 1 >= cm.lineCount();
    var antes = llena ? '\n\n' : (l > 0 && cm.getLine(l - 1).trim() ? '\n' : '');   // detrás de un párrafo, sería un título
    var sigue = !ultima && !!cm.getLine(l + 1).trim();
    cm.replaceRange(antes + '---' + (sigue || ultima ? '\n' : ''), Pos(l, cm.getLine(l).length));
    cm.setCursor(Pos(l + antes.length + 1, 0));
  }

  // Intro en una lista o una cita: la sigue (en un punto vacío, la acaba)
  function intro(cm) {
    if (cm.somethingSelected()) { return CodeMirror.Pass; }
    var c = cm.getCursor(), l = cm.getLine(c.line);
    var m = /^(\s*)(?:([-*+])|(\d+)([.)]))(\s+)/.exec(l), q = !m && /^>\s?/.exec(l), p = m || q;
    if (!p || c.ch < p[0].length) { return CodeMirror.Pass; }
    if (!l.slice(p[0].length).trim()) { cm.replaceRange('', Pos(c.line, 0), Pos(c.line, l.length)); return; }
    cm.replaceSelection('\n' + (q ? '> ' : m[1] + (m[2] || (+m[3] + 1) + m[4]) + m[5]));
  }

  function accionMd(k) {
    var cm = editorInfo;
    if (!cm) { return; }
    if (k === 'ayuda') {
      var a = cajaInfo.querySelector('.nlw-md-ayuda');
      a.hidden = !a.hidden; estadoBarraMd(); return;
    }
    if (k === 'subir') {
      if (window.nlwEditor && nlwEditor.elegirFichero) { nlwEditor.elegirFichero('image/*', subirImagen); }
      return;
    }
    cm.operation(function () {
      if (k === 'negrita') { envolver(cm, '**'); }
      else if (k === 'cursiva') { envolver(cm, '_'); }
      else if (k === 'codigo') { envolver(cm, '`'); }
      else if (k === 'enlace' || k === 'imagen') { enlace(cm, k === 'imagen'); }
      else if (k === 'linea') { linea(cm); }
      else if (k === 'deshacer') { cm.undo(); }
      else if (k === 'rehacer') { cm.redo(); }
      else if (FAMILIA[k]) { prefijar(cm, k); }
    });
    cm.focus();
  }
  // los botones marcados: lo que hay donde está el cursor
  var MARCA_MD = { negrita: /nlwmd-negrita/, cursiva: /nlwmd-cursiva/, codigo: /nlwmd-codigo/, enlace: /nlwmd-enlace/ };
  function estadoBarraMd() {
    if (!editorInfo || !cajaInfo) { return; }
    var cm = editorInfo, c = cm.getCursor(), l = cm.getLine(c.line) || '', h = cm.historySize();
    var tok = (cm.getTokenTypeAt(c) || '') + ' ' + (cm.getTokenTypeAt(Pos(c.line, c.ch + 1)) || '');
    var ayuda = !cajaInfo.querySelector('.nlw-md-ayuda').hidden;
    cajaInfo.querySelectorAll('.nlw-md-barra [data-md]').forEach(function (b) {
      var k = b.dataset.md;
      var si = FAMILIA[k] ? tiene(k, l) : MARCA_MD[k] ? MARCA_MD[k].test(tok) : k === 'ayuda' && ayuda;
      b.classList.toggle('si', !!si);
      if (k === 'deshacer') { b.disabled = !h.undo; }
      if (k === 'rehacer') { b.disabled = !h.redo; }
    });
  }

  // --- Imágenes propias en la Información ------------------------------------------------------------
  // El filtro de NetLogo Web (html_sanitize) QUITA las imágenes data: (el <img> queda sin src, aunque se le pase un
  // permiso propio). Por eso, en el texto: una referencia de Markdown, ![gato][img-1], y al final su definición,
  // [img-1]: data:image/webp;base64,… (markdown-js las entiende). Cuando NetLogo Web pinta la Información,
  // ponerImagenes() le pone el src a cada <img> (en el orden del texto, comprobando el alt). Solo
  // data:image/(png|jpeg|webp|gif). En el editor, cada definición se ve como una pastilla (markText), no como el
  // texto larguísimo; al terminar de editar se quitan las que ya no se usan.
  var IMG_MAX = 1000, GIF_TAL_CUAL = 300 * 1024;   // lado mayor; un GIF pequeño va tal cual (si no, pierde la animación)
  var DATA_IMG = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
  var RE_DEF = /^\[([^\]]+)\]:[ \t]*(data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+)[ \t]*$/gm;
  var RE_USO = /!\[([^\]]*)\](?:\(\s*([^)\s]*)[^)]*\)|\[([^\]]*)\])/g;
  function definiciones(texto) {
    var d = {}, m;
    RE_DEF.lastIndex = 0;
    while ((m = RE_DEF.exec(texto))) { d[m[1].toLowerCase()] = m[2]; }
    return d;
  }
  var usosAntes = { texto: null, usos: [] };
  function usosImagenes(texto) {   // cada imagen del texto, en orden: {alt, src} (src: el data: si es nuestra)
    if (texto === usosAntes.texto) { return usosAntes.usos; }
    var d = definiciones(texto), usos = [], m;
    RE_USO.lastIndex = 0;
    while ((m = RE_USO.exec(texto))) {
      var src = m[2] != null ? m[2] : d[(m[3] || m[1]).toLowerCase()];
      usos.push({ alt: m[1], src: DATA_IMG.test(src || '') ? src : null });
    }
    usosAntes = { texto: texto, usos: usos };
    return usos;
  }
  function ponerImagenes() {
    var cont = document.querySelector('.netlogo-info .netlogo-info-markdown') || document.querySelector('.netlogo-info');
    if (!cont || !window.session || !session.widgetController) { return; }
    var imgs = cont.querySelectorAll('img');
    if (!imgs.length) { return; }
    var usos = usosImagenes(session.widgetController.ractive.get('info') || ''), j = 0;
    imgs.forEach(function (img) {
      var alt = img.getAttribute('alt') || '';
      while (j < usos.length && usos[j].alt !== alt) { j++; }
      if (j >= usos.length) { return; }
      var src = usos[j++].src;
      if (src && img.getAttribute('src') !== src) { img.setAttribute('src', src); img.classList.add('nlw-img-propia'); }
    });
  }
  function sinImagenesSobrantes(texto) {
    var usadas = {}, m;
    RE_USO.lastIndex = 0;
    while ((m = RE_USO.exec(texto))) { if (m[2] == null) { usadas[(m[3] || m[1]).toLowerCase()] = true; } }
    var quitadas = 0;
    var t = texto.replace(RE_DEF, function (linea, ref) { if (usadas[ref.toLowerCase()]) { return linea; } quitadas++; return '\u0000'; });
    return quitadas ? t.replace(/\n?\u0000/g, '').replace(/\s+$/, '') : texto;
  }

  // un fichero de imagen: reducida a IMG_MAX px de lado como mucho, en WebP o PNG (la que ocupe menos)
  function reducirImagen(fichero) {
    return new Promise(function (ok, mal) {
      if (fichero.type === 'image/gif' && fichero.size <= GIF_TAL_CUAL) {
        var lector = new FileReader();
        lector.onload = function () { var i = new Image(); i.onload = function () { ok({ url: lector.result, ancho: i.naturalWidth, alto: i.naturalHeight }); }; i.onerror = function () { mal(new Error('no es una imagen')); }; i.src = lector.result; };
        lector.onerror = function () { mal(new Error('no se ha podido leer')); };
        lector.readAsDataURL(fichero);
        return;
      }
      var url = URL.createObjectURL(fichero), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 300, h = img.naturalHeight || 150, f = Math.min(1, IMG_MAX / w, IMG_MAX / h);
        var lienzo = document.createElement('canvas');
        lienzo.width = Math.max(1, Math.round(w * f)); lienzo.height = Math.max(1, Math.round(h * f));
        var g = lienzo.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, lienzo.width, lienzo.height);
        URL.revokeObjectURL(url);
        var png = lienzo.toDataURL('image/png'), otra = lienzo.toDataURL('image/webp', 0.85);
        if (otra.indexOf('data:image/webp') !== 0) {   // sin WebP (Safari antiguo): JPEG sobre blanco
          g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, lienzo.width, lienzo.height);
          otra = lienzo.toDataURL('image/jpeg', 0.85);
        }
        ok({ url: otra.length < png.length ? otra : png, ancho: lienzo.width, alto: lienzo.height });
      };
      img.onerror = function () { URL.revokeObjectURL(url); mal(new Error('no es una imagen que el navegador sepa abrir')); };
      img.src = url;
    });
  }
  var kb = function (dataUrl) { return Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75 / 1024); };
  function imagenDe(dt) {
    if (!dt) { return null; }
    var f = Array.prototype.find.call(dt.files || [], function (x) { return /^image\//.test(x.type); });
    if (f) { return f; }
    var it = Array.prototype.find.call(dt.items || [], function (x) { return x.kind === 'file' && /^image\//.test(x.type); });
    return it ? it.getAsFile() : null;
  }
  // en el cursor, ![nombre][img-N]; al final, la definición (con una línea en blanco delante si hace falta)
  function subirImagen(fichero) {
    if (!editorInfo) { return; }
    reducirImagen(fichero).then(function (r) {
      var cm = editorInfo;
      if (!cm) { return; }
      var d = definiciones(cm.getValue()), n = 1;
      while (d['img-' + n]) { n++; }
      var ref = 'img-' + n, alt = (fichero.name || '').replace(/\.[^.]+$/, '').replace(/[\[\]\n]/g, '').trim() || 'imagen';
      cm.operation(function () {
        // en su propio párrafo: si en la línea hay texto delante o detrás, líneas en blanco en medio
        var c0 = cm.getCursor('from'), c1 = cm.getCursor('to');
        if (/^#{1,6}\s/.test(cm.getLine(c1.line))) { c0 = c1 = Pos(c1.line, cm.getLine(c1.line).length); }   // un título no se parte: debajo
        var delante = cm.getLine(c0.line).slice(0, c0.ch), detras = cm.getLine(c1.line).slice(c1.ch);
        var pre = delante.trim() ? '\n\n' : (c0.line > 0 && cm.getLine(c0.line - 1).trim() ? '\n' : '');          // un párrafo arriba
        var post = detras.trim() ? '\n\n' : (c1.line < cm.lastLine() && cm.getLine(c1.line + 1).trim() ? '\n' : '');  // o abajo
        var md = '![' + alt + '][' + ref + ']';
        cm.replaceRange(pre + md + post, c0, c1);
        var cursor = Pos(c0.line + pre.length, (pre ? 0 : c0.ch) + md.length);
        var fin = cm.lastLine(), ult = cm.getLine(fin);
        RE_DEF.lastIndex = 0;
        var esDef = function (l) { RE_DEF.lastIndex = 0; return RE_DEF.test(l); };
        var antes = esDef(ult) ? '\n' : ult.trim() ? '\n\n' : (fin > 0 && cm.getLine(fin - 1).trim() && !esDef(cm.getLine(fin - 1)) ? '\n' : '');
        cm.replaceRange(antes + '[' + ref + ']: ' + r.url, Pos(fin, ult.length));
        cm.setCursor(cursor);
      });
      marcarImagenes();
      cm.focus();
      var t = kb(r.url);
      if (window.nlwEditor) {
        nlwEditor.aviso('Imagen añadida: ' + r.ancho + ' × ' + r.alto + ' px, ' + t + ' KB. Va dentro del modelo (.nlogox)' +
          (t > 400 ? '; es grande: el modelo pesará más.' : '.'));
      }
    }, function (e) {
      if (window.nlwEditor) { nlwEditor.aviso('No se ha podido usar ese fichero: ' + e.message + '.'); }
    });
  }
  // en el editor, cada definición se ve como una pastilla (miniatura, nombre y tamaño)
  function marcarImagenes() {
    var cm = editorInfo;
    if (!cm) { return; }
    for (var i = 0; i < cm.lineCount(); i++) {
      var l = cm.getLine(i);
      if (l.charAt(0) !== '[' || l.indexOf(']: data:image/') < 0) { continue; }
      RE_DEF.lastIndex = 0;
      var m = RE_DEF.exec(l);
      if (!m) { continue; }
      var ya = cm.findMarks(Pos(i, 0), Pos(i, l.length)).some(function (k) { return k.nlwImagen; });
      if (ya) { continue; }
      var el = document.createElement('span');
      el.className = 'nlw-img-pastilla';
      el.title = 'La imagen ' + m[1] + ', dentro del modelo. Se quita sola al terminar si ya no se usa (o bórrala con la tecla de borrar)';
      el.innerHTML = '<img alt="">' + '<b></b> · ' + kb(m[2]) + ' KB';
      el.querySelector('img').src = m[2];
      el.querySelector('b').textContent = '[' + m[1] + ']';
      var marca = cm.markText(Pos(i, 0), Pos(i, l.length), { replacedWith: el, atomic: true, handleMouseEvents: true });
      marca.nlwImagen = true;
    }
  }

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
    '.nlw-md-barra{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:1px;padding:6px 8px}',
    '.nlw-md-barra button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:28px;height:28px;',
    ' padding:0 5px;margin:0;border:0;border-radius:6px;background:none;color:var(--pro-texto-2);font:600 12.5px var(--pro-letra);cursor:pointer}',
    '.nlw-md-barra button b{font-weight:800;font-size:14px}.nlw-md-barra button i{font:italic 600 15px Georgia,serif}',
    '.nlw-md-barra button:hover{background:var(--pro-hover);color:var(--pro-texto)}',
    '.nlw-md-barra button.si{background:var(--pro-acento-suave);color:var(--pro-acento)}',
    '.nlw-md-barra button:disabled{opacity:.35;cursor:default;background:none}',
    '.nlw-md-barra [data-md=ayuda]{margin-left:auto;border:1px solid var(--pro-borde-fuerte);border-radius:50%;min-width:22px;height:22px;font-size:11.5px}',
    '.nlw-md-sep{width:1px;height:18px;background:var(--pro-borde);margin:0 5px}',
    '.nlw-md-nota{margin-left:8px;font:11.5px var(--pro-letra);color:var(--pro-texto-3)}',
    // la chuleta: encima del editor, a la derecha
    '.nlw-md-ayuda{position:absolute;z-index:3;top:42px;right:10px;width:min(360px, calc(100% - 20px));max-height:calc(100% - 52px);overflow:auto;',
    ' box-sizing:border-box;padding:10px 12px;background:var(--pro-panel);border:1px solid var(--pro-borde-fuerte);border-radius:8px;',
    ' box-shadow:0 10px 28px -8px rgba(15,23,42,.3);font:12px/1.45 var(--pro-letra);color:var(--pro-texto-2)}',
    '.nlw-md-ayuda[hidden]{display:none}',
    '.nlw-md-ayuda table{border-collapse:collapse;width:100%}',
    '.nlw-md-ayuda td{padding:3px 4px;vertical-align:top;font:12px/1.4 var(--pro-letra);color:var(--pro-texto-2);border:0}',
    '.nlw-md-ayuda td:first-child{white-space:nowrap}.nlw-md-ayuda code{font:11.5px var(--pro-mono);color:var(--pro-texto)}',
    '.nlw-md-ayuda p{margin:8px 0 0;color:var(--pro-texto-3)}',
    // la definición de una imagen propia, como pastilla
    '.nlw-img-pastilla{display:inline-flex;align-items:center;gap:6px;padding:1px 8px 1px 2px;border:1px solid var(--pro-borde-fuerte);',
    ' border-radius:6px;background:var(--pro-panel);font:11.5px var(--pro-letra);color:var(--pro-texto-3);cursor:default;vertical-align:middle}',
    '.nlw-img-pastilla img{height:20px;max-width:40px;object-fit:cover;border-radius:4px;background:var(--pro-campo-2)}',
    '.nlw-img-pastilla b{font:600 11.5px var(--pro-mono);color:var(--pro-texto-2)}',
    // los colores del modo nlw-markdown
    '.nlw-info-editor .cm-nlwmd-titulo{color:var(--pro-acento);font-weight:700}',
    '.nlw-info-editor .cm-nlwmd-negrita{font-weight:700;color:var(--pro-texto)}.nlw-info-editor .cm-nlwmd-cursiva{font-style:italic}',
    '.nlw-info-editor .cm-nlwmd-codigo,.nlw-info-editor .cm-nlwmd-bloque{background:var(--pro-campo-2);color:#b45309;border-radius:3px}',
    '.nlw-info-editor .cm-nlwmd-enlace{color:var(--pro-acento);text-decoration:underline;text-decoration-color:var(--pro-acento-suave)}',
    '.nlw-info-editor .cm-nlwmd-marca{color:var(--pro-acento);font-weight:700}',
    '.nlw-info-editor .cm-nlwmd-cita{color:var(--pro-texto-3);font-style:italic}.nlw-info-editor .cm-nlwmd-linea{color:var(--pro-texto-3)}',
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
    // la cita: NetLogo Web la pinta como una barra gris oscura; aquí, como en las notas
    C + ' .netlogo-info blockquote{background:none !important;margin:.6em 0 .6em 2px !important;padding:2px 0 2px 12px !important;',
    ' border-left:3px solid var(--pro-acento-suave)}',
    C + ' .netlogo-info blockquote div{background:none !important;padding:0 !important}',
    C + ' .netlogo-info blockquote p{color:var(--pro-texto-3) !important;font-style:italic;margin:.2em 0}',
    C + ' .netlogo-info hr{border:0;border-top:1px solid var(--pro-borde);margin:1em 0}',
    C + ' .netlogo-info img{max-width:100%;border-radius:6px}',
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
      new MutationObserver(function () { requestAnimationFrame(function () { sincronizar(); ponerImagenes(); }); })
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
