// La cabecera del tema profesional: una barra con el título (y, si se quiere, un subtítulo) a la izquierda, y
// la velocidad y los ticks de NetLogo Web a la derecha.
// - Editable: en modo edición (editor.js), un clic en el título o en el subtítulo los cambia en su sitio (Intro
//   o salir del campo: guardar; Esc: dejarlo). Un título vacío vuelve al del modelo; un subtítulo vacío se quita.
//   En el panel, «Cabecera»: si se ven la velocidad y los ticks, y si es fija.
// - Fija (si no se apaga): al bajar por la página se queda arriba de la ventana (position: sticky, en la barra y
//   en la fila de la velocidad), con sombra al quedar pegada. Las barras fijas de contenedores.js se pegan debajo
//   (nlwCabecera.abajo()).
// - Logotipo (cfg.cabecera.logo): una imagen a la izquierda del título. Se elige en el panel o, en modo edición,
//   con un clic en él; se reduce (como mucho LOGO_ALTO × LOGO_ANCHO px) y se guarda como data: URL (PNG o WebP,
//   el que ocupe menos), así va dentro del .nlogox.
// - Icono de la pestaña: el logotipo en un cuadrado de ICONO px, como <link rel="icon">: entero (encajado) o solo su
//   parte izquierda (un cuadrado de su alto, donde suele ir el símbolo de un logotipo apaisado). Sin elegir
//   (cfg.cabecera.iconoCorte), entero si es casi cuadrado y la izquierda si es más ancho que APAISADO veces su alto.
//   Se apaga con cfg.cabecera.icono = false («Icono de la pestaña» en el panel). Sin logotipo, no hay icono (la
//   exportación de NetLogo Web no trae ninguno).
// - Color (editor.js, «Más opciones» → Cabecera): la del panel, la del acento o oscura (clases nlw-cab-acento y
//   nlw-cab-oscura en <html>).
// - Se guarda en la configuración de contenedores.js (cfg.cabecera = {titulo, subtitulo, logo, velocidad, ticks, fija}): en
//   el navegador y en la nota @interfaz del .nlogox al descargarlo.
// - Los nodos de NetLogo Web no se mueven (los gestiona Ractive): su título se oculta, la barra es propia y la
//   fila de la velocidad (.netlogo-display-horizontal) se sube con CSS hasta quedar dentro de la barra.
// Va con el tema profesional, después de editor.js y contenedores.js:
//   ... --js estilo/editor.js --js estilo/contenedores.js --js estilo/cabecera.js
(function () {
  // ALTO: el alto con la densidad normal (con otra, --pro-densidad lo multiplica). MARGEN: los controles de un modelo
  // suelen empezar en x = 10
  var ALTO = 64, MARGEN = 10;
  var alto = 'calc(' + ALTO + 'px * var(--pro-densidad, 1))';
  var LOGO_ALTO = 96, LOGO_ANCHO = 320, ICONO = 64, APAISADO = 1.5;   // el logotipo se ve a 40 px de alto: así queda nítido en pantallas densas
  var barra = null, original = '', ultimo = '';
  var extras = [];   // lo que otros scripts añaden a la barra cada vez que se pinta (paneles.js: sus botones)
  var editando = function () { return document.documentElement.classList.contains('nlw-editando'); };
  var cfg = function () { return window.nlwContenedores ? nlwContenedores.config() : {}; };
  var cab = function () { return cfg().cabecera || {}; };
  // fija al bajar (salvo window.nlwSinFijar: publicado.js, dentro de un iframe)
  var fija = function () { return !window.nlwSinFijar && cab().fija !== false; };
  function guardar(cambios) {
    var c = cfg(), n = Object.assign({}, c.cabecera || {}, cambios);
    Object.keys(n).forEach(function (k) { if (n[k] == null || n[k] === '') { delete n[k]; } });
    if (Object.keys(n).length) { c.cabecera = n; } else { delete c.cabecera; }
    if (window.nlwContenedores) { nlwContenedores.guardar(); }
    pintar();
  }
  function escapa(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // --- La barra --------------------------------------------------------------------
  function pintar() {
    var cabNL = document.querySelector('.netlogo-header');
    if (!cabNL) { return; }
    if (!original) { var h = document.querySelector('.netlogo-model-title'); original = h ? h.textContent.trim() : ''; }
    if (!barra || !barra.isConnected) {
      barra = document.createElement('div');
      barra.className = 'nlw-cabecera';
      cabNL.parentNode.insertBefore(barra, cabNL);
    }
    var c = cab(), titulo = c.titulo || original, ed = editando();
    barra.innerHTML = (c.logo ? '<img class="nlw-cab-logo" alt="" src="' + escapa(c.logo) + '"' +
        (ed ? ' title="Clic: cambiar el logotipo"' : '') + '>' : '') +
      '<div class="nlw-cab-textos">' +
      '<div class="nlw-cab-titulo" data-campo="titulo"' + (ed ? ' title="Clic: cambiar el título"' : '') + '>' + escapa(titulo) + '</div>' +
      (c.subtitulo || ed ? '<div class="nlw-cab-sub' + (c.subtitulo ? '' : ' nlw-vacio') + '" data-campo="subtitulo"' +
        (ed ? ' title="Clic: cambiar el subtítulo"' : '') + '>' + escapa(c.subtitulo || 'Añadir un subtítulo') + '</div>' : '') +
      '</div>';
    var raiz = document.documentElement.classList;
    raiz.add('nlw-con-cabecera');
    raiz.toggle('nlw-sin-velocidad', c.velocidad === false);
    raiz.toggle('nlw-sin-ticks', c.ticks === false);
    raiz.toggle('nlw-cab-fija', fija());
    sombra();
    icono(c.icono !== false ? c.logo : null, c.iconoCorte);
    document.title = titulo;
    ultimo = JSON.stringify(c) + ed;
    extras.forEach(function (f) { try { f(barra); } catch (e) { console.warn('cabecera.js:', e); } });
    ajustar();
  }

  // Tras pintar o cambiar los botones de la derecha:
  // - la fila de la velocidad (de NetLogo Web, subida a la barra) acaba antes de los grupos de botones de la derecha
  //   (.nlw-cab-grupo: los de paneles.js y abrir.js): --nlw-cab-reserva;
  // - la barra (y esa fila, debajo) mide al menos lo que ocupan logotipo, título (hasta 320 px), velocidad y botones:
  //   --nlw-cab-min. Mide lo que el modelo; con uno estrecho, la velocidad tapaba el título.
  function ajustar() {
    requestAnimationFrame(function () {
      if (!barra || !barra.isConnected) { return; }
      var raiz = document.documentElement.style, izq = Infinity, botones = 0;
      barra.querySelectorAll('.nlw-cab-grupo').forEach(function (g) {
        if (g.offsetWidth) { izq = Math.min(izq, g.getBoundingClientRect().left); }
      });
      var r = barra.getBoundingClientRect(), cs = getComputedStyle(barra), pd = parseFloat(cs.paddingRight) || 0;
      if (isFinite(izq)) { botones = Math.round(r.right - pd - izq + 14); }
      raiz.setProperty('--nlw-cab-reserva', botones + 'px');
      var logo = barra.querySelector('.nlw-cab-logo'), textos = barra.querySelectorAll('.nlw-cab-textos > *');
      var titulo = 0;
      textos.forEach(function (t) { titulo = Math.max(titulo, t.scrollWidth); });
      var vel = document.querySelector('.nlw-con-cabecera .netlogo-speed-slider');
      var min = (parseFloat(cs.paddingLeft) || 0) + pd + (logo ? logo.offsetWidth + 14 : 0) + Math.min(titulo, 320) + 24 +
        (vel && vel.offsetWidth ? vel.offsetWidth + 18 : 0) + botones;
      raiz.setProperty('--nlw-cab-min', Math.ceil(min) + 'px');
    });
  }

  // pegada arriba (fija y ya en su tope): con sombra
  var TOPE = 8;
  function sombra() {
    if (!barra) { return; }
    barra.classList.toggle('nlw-pegada', fija() && window.scrollY > 0 && barra.getBoundingClientRect().top <= TOPE + 0.5);
  }
  document.addEventListener('scroll', sombra, { capture: true, passive: true });

  // el icono de la pestaña: el logotipo en un cuadrado (centrado, sin recortar); se rehace solo si cambia
  var iconoDe = null, enlace = null, corteAuto = null;
  function icono(logo, corte) {
    var clave = logo ? logo + '|' + (corte || '') : null;
    if (clave === iconoDe) { return; }
    iconoDe = clave;
    if (!logo) { if (enlace) { enlace.remove(); enlace = null; } return; }
    var img = new Image();
    img.onload = function () {
      if (iconoDe !== clave) { return; }          // ya ha cambiado otra vez
      var w = img.naturalWidth || ICONO, h = img.naturalHeight || ICONO;
      corteAuto = w > APAISADO * h ? 'izquierda' : 'entero';
      if ((corte || corteAuto) === 'izquierda' && w > h) { w = h; }   // solo el cuadrado de la izquierda
      var f = Math.min(ICONO / w, ICONO / h);
      var lienzo = document.createElement('canvas'), g = lienzo.getContext('2d');
      lienzo.width = lienzo.height = ICONO;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, w, h, (ICONO - w * f) / 2, (ICONO - h * f) / 2, w * f, h * f);
      if (!enlace || !enlace.isConnected) {
        enlace = document.createElement('link');
        enlace.rel = 'icon'; enlace.id = 'nlw-icono';
        document.head.appendChild(enlace);
      }
      enlace.type = 'image/png';
      enlace.href = lienzo.toDataURL('image/png');
      var vista = document.querySelector('.nlw-icono-vista');   // la muestra del panel
      if (vista) { vista.src = enlace.href; }
      if (window.nlwEditor && nlwEditor.repintarPanel && document.querySelector('.nlw-icono-corte:not([data-auto="' + corteAuto + '"])')) {
        nlwEditor.repintarPanel();
      }
    };
    img.src = logo;
  }

  // el logotipo: la imagen, reducida, como data: URL
  function reducir(fichero) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(fichero), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || 300, h = img.naturalHeight || 150;
        var f = Math.min(1, LOGO_ALTO / h, LOGO_ANCHO / w), lienzo = document.createElement('canvas');
        lienzo.width = Math.max(1, Math.round(w * f)); lienzo.height = Math.max(1, Math.round(h * f));
        var g = lienzo.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, lienzo.width, lienzo.height);
        URL.revokeObjectURL(url);
        var png = lienzo.toDataURL('image/png'), webp = lienzo.toDataURL('image/webp', 0.9);
        ok(webp.indexOf('data:image/webp') === 0 && webp.length < png.length ? webp : png);
      };
      img.onerror = function () { URL.revokeObjectURL(url); mal(new Error('No es una imagen')); };
      img.src = url;
    });
  }
  function ponerLogo(fichero) {
    return reducir(fichero).then(function (d) { guardar({ logo: d }); return d; }, function (e) {
      if (window.nlwEditor) { nlwEditor.aviso('No se ha podido usar ese fichero como logotipo: ' + e.message + '.'); }
    });
  }
  function elegirLogo() {
    if (window.nlwEditor && nlwEditor.elegirFichero) { nlwEditor.elegirFichero('image/*', ponerLogo); }
  }

  // el título o el subtítulo, en su sitio; el logotipo, otro
  document.addEventListener('click', function (ev) {
    if (ev.target.closest('.nlw-cabecera .nlw-cab-logo') && editando()) { elegirLogo(); return; }
    var campo = ev.target.closest('.nlw-cabecera [data-campo]');
    if (!campo || !editando()) { return; }
    var clave = campo.dataset.campo, c = cab();
    var entrada = document.createElement('input');
    entrada.className = 'nlw-cab-entrada' + (clave === 'subtitulo' ? ' nlw-cab-entrada-sub' : '');
    entrada.value = clave === 'titulo' ? (c.titulo || original) : (c.subtitulo || '');
    entrada.placeholder = clave === 'titulo' ? original : 'Subtítulo';
    campo.replaceWith(entrada);
    entrada.focus(); entrada.select();
    var hecho = false;
    function terminar(guarda) {
      if (hecho) { return; }
      hecho = true;
      var v = entrada.value.trim(), cambio = {};
      if (guarda) {
        cambio[clave] = clave === 'titulo' && v === original ? '' : v;
        guardar(cambio);
      } else { pintar(); }
    }
    entrada.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { terminar(true); } else if (e.key === 'Escape') { terminar(false); }
    });
    entrada.addEventListener('blur', function () { terminar(true); });
  });

  // --- Lo que usa editor.js (la sección del panel) ----------------------------------
  window.nlwCabecera = {
    seccion: function () {
      var c = cab();
      return '<div class="nlw-sec"><div class="nlw-titulo">Cabecera</div>' +
        '<div class="nlw-fila"><span>Logotipo</span><span>' +
        (c.logo ? '<button class="nlw-mini" data-accion="cab-logo-quitar">Quitar</button> ' : '') +
        '<button class="nlw-mini" data-accion="cab-logo">' + (c.logo ? 'Cambiar…' : 'Elegir…') + '</button></span></div>' +
        (c.logo ? '<div class="nlw-fila"><span>Icono de la pestaña</span><span class="nlw-icono-fila">' +
          (c.icono === false || !enlace ? '' : '<img class="nlw-icono-vista" alt="" src="' + enlace.href + '">') +
          '<button class="nlw-int ' + (c.icono === false ? '' : 'si') +
          '" data-accion="cab-icono" title="El logotipo, también en la pestaña del navegador"></button></span></div>' : '') +
        (c.logo && c.icono !== false ? '<div class="nlw-fila nlw-icono-corte" data-auto="' + (corteAuto || '') + '"><span>Del logotipo</span>' +
          '<div class="nlw-seg">' + [['entero', 'Entero'], ['izquierda', 'Izquierda']].map(function (o) {
            return '<button data-accion="cab-corte" data-corte="' + o[0] + '" class="' + ((c.iconoCorte || corteAuto) === o[0] ? 'si' : '') + '">' + o[1] + '</button>';
          }).join('') + '</div></div>' : '') +
        '<div class="nlw-fila"><span>Velocidad</span><button class="nlw-int ' + (c.velocidad === false ? '' : 'si') +
        '" data-accion="cab-velocidad"></button></div>' +
        '<div class="nlw-fila"><span>Ticks</span><button class="nlw-int ' + (c.ticks === false ? '' : 'si') +
        '" data-accion="cab-ticks"></button></div>' +
        '<div class="nlw-fila"><span>Fija al bajar</span><button class="nlw-int ' + (c.fija === false ? '' : 'si') +
        '" data-accion="cab-fija" title="Al bajar por la página, se queda arriba de la ventana"></button></div>' +
        '<div class="nlw-ayuda">En modo edición, un clic en el título o en el subtítulo los cambia.</div>' +
        (c.titulo || c.subtitulo ? '<button class="nlw-accion" data-accion="cab-restablecer">Volver al título del modelo</button>' : '') +
        '</div>';
    },
    accion: function (acc) {
      var c = cab();
      if (acc === 'cab-velocidad') { guardar({ velocidad: c.velocidad === false ? null : false }); }
      else if (acc === 'cab-ticks') { guardar({ ticks: c.ticks === false ? null : false }); }
      else if (acc === 'cab-fija') { guardar({ fija: c.fija === false ? null : false }); }
      else if (acc === 'cab-restablecer') { guardar({ titulo: null, subtitulo: null }); }
      else if (acc === 'cab-logo') { elegirLogo(); }
      else if (acc === 'cab-logo-quitar') { guardar({ logo: null, icono: null, iconoCorte: null }); }
      else if (acc === 'cab-icono') { guardar({ icono: c.icono === false ? null : false }); }
    },
    // el corte del icono (data-corte del botón pulsado); el automático no se guarda
    corte: function (v) { guardar({ iconoCorte: v === corteAuto ? null : v }); },
    pintar: pintar,
    // f(barra) se llama cada vez que se pinta la barra (también ahora, si ya está)
    extra: function (f) { extras.push(f); if (barra && barra.isConnected) { f(barra); } },
    // la fila de la velocidad (de NetLogo Web, subida a la barra) acaba antes de los grupos de botones de la derecha
    // (.nlw-cab-grupo: los de paneles.js y abrir.js)
    reservar: function () { ajustar(); },
    // poner el logotipo: un fichero o un Blob (se reduce; da una promesa) o ya un data: URL; null lo quita
    logo: function (x) {
      if (x == null || typeof x === 'string') { guardar({ logo: x || null }); return Promise.resolve(x); }
      return ponerLogo(x);
    },
    // dónde acaba (en la ventana) si es fija; si no, 0. Para que las barras fijas se peguen debajo
    abajo: function () { return barra && barra.isConnected && fija() ? barra.getBoundingClientRect().bottom : 0; }
  };

  // --- Estilo ---------------------------------------------------------------------------
  var estilo = document.createElement('style');
  estilo.textContent = [
    '.nlw-con-cabecera .netlogo-header{display:none !important}',
    '.nlw-cabecera{box-sizing:border-box;min-width:var(--nlw-cab-min, 0px);height:' + alto + ';margin:0 0 0 ' + MARGEN + 'px;padding:0 calc(20px * var(--pro-densidad, 1));display:flex;align-items:center;',
    ' background:var(--pro-panel);border:1px solid var(--pro-borde);border-radius:calc(var(--pro-radio) + 2px);box-shadow:var(--pro-sombra)}',
    '.nlw-cab-textos{display:flex;flex-direction:column;justify-content:center;min-width:0;max-width:55%;gap:2px}',
    '.nlw-cab-logo{flex:none;height:calc(40px * var(--pro-densidad, 1));max-width:160px;object-fit:contain;margin-right:calc(14px * var(--pro-densidad, 1))}',
    '.nlw-editando .nlw-cab-logo{cursor:pointer;border-radius:4px;outline:1.5px dashed transparent;outline-offset:2px}',
    '.nlw-editando .nlw-cab-logo:hover{outline-color:var(--pro-acento)}',
    '.nlw-mini{height:22px;padding:0 8px;border:1px solid var(--pro-borde-fuerte);border-radius:6px;background:var(--pro-panel);',
    ' color:var(--pro-texto);font:600 11.5px var(--pro-letra);cursor:pointer}',
    '.nlw-mini:hover{background:var(--pro-hover)}',
    '.nlw-icono-fila{display:flex;align-items:center;gap:8px}',
    '.nlw-icono-vista{width:20px;height:20px;border-radius:3px;box-shadow:0 0 0 1px var(--pro-borde)}',
    // de color: la del acento o la oscura, con los textos claros
    '.nlw-cab-acento .nlw-cabecera{background:var(--pro-acento);border-color:transparent}',
    '.nlw-cab-oscura .nlw-cabecera{background:var(--pro-oscuro);border-color:transparent}',
    '.nlw-cab-acento .nlw-cab-titulo,.nlw-cab-oscura .nlw-cab-titulo{color:#fff}',
    '.nlw-cab-acento .nlw-cab-sub,.nlw-cab-oscura .nlw-cab-sub{color:rgba(255,255,255,.75)}',
    '.nlw-cab-acento.nlw-editando .nlw-cab-titulo:hover,.nlw-cab-acento.nlw-editando .nlw-cab-sub:hover,',
    '.nlw-cab-acento.nlw-editando .nlw-cab-logo:hover{outline-color:#fff}',
    '.nlw-cab-acento .netlogo-speed-slider-layout > .netlogo-label,.nlw-cab-oscura .netlogo-speed-slider-layout > .netlogo-label{color:rgba(255,255,255,.85) !important}',
    '.nlw-cab-acento .netlogo-speed-slider-layout > .netlogo-label:last-child,.nlw-cab-oscura .netlogo-speed-slider-layout > .netlogo-label:last-child{',
    ' background:rgba(255,255,255,.16) !important;color:#fff !important}',
    // con el acento de fondo, el deslizador de la velocidad en blanco (su parte llena es del color del acento)
    '.nlw-cab-acento .model-speed-slider-interface{background:rgba(255,255,255,.3) !important}',
    '.nlw-cab-acento .model-speed-slider-interface > .netlogo-slider-bar-fill{background:#fff !important}',
    '.nlw-cab-titulo{font:600 calc(17px * var(--pro-escala, 1)) var(--pro-letra-titulos, var(--pro-letra));letter-spacing:-.01em;color:var(--pro-texto);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.nlw-cab-sub{font:400 calc(12.5px * var(--pro-escala, 1)) var(--pro-letra);color:var(--pro-texto-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.nlw-cab-sub.nlw-vacio{font-style:italic;opacity:.7}',
    '.nlw-editando .nlw-cab-titulo,.nlw-editando .nlw-cab-sub{cursor:text;border-radius:4px;outline:1.5px dashed transparent;outline-offset:2px}',
    '.nlw-editando .nlw-cab-titulo:hover,.nlw-editando .nlw-cab-sub:hover{outline-color:var(--pro-acento)}',
    '.nlw-cab-entrada{height:26px;width:300px;max-width:100%;padding:0 8px;box-sizing:border-box;border:1px solid var(--pro-acento);border-radius:6px;',
    ' outline:none;box-shadow:0 0 0 3px var(--pro-foco);background:var(--pro-campo);color:var(--pro-texto);font:600 calc(15px * var(--pro-escala, 1)) var(--pro-letra)}',
    '.nlw-cab-entrada-sub{height:22px;font:400 calc(12.5px * var(--pro-escala, 1)) var(--pro-letra)}',
    // la fila de la velocidad, subida dentro de la barra, a la derecha
    '.nlw-con-cabecera .netlogo-display-horizontal{box-sizing:border-box;min-width:var(--nlw-cab-min, 0px);height:' + alto + ';margin:calc(-1 * ' + alto + ') 0 0 ' + MARGEN + 'px;',
    // a la derecha deja sitio para lo que otros añaden a la barra (--nlw-cab-reserva: los botones de paneles.js)
    ' padding:0 calc(18px * var(--pro-densidad, 1) + var(--nlw-cab-reserva, 0px)) 0 calc(18px * var(--pro-densidad, 1));display:flex;align-items:center;justify-content:flex-end;pointer-events:none;position:relative}',
    // en modo edición, sitio debajo para los botones que van encima de los marcos («+ Pestaña», «Quitar marco»)
    '.nlw-editando.nlw-con-cabecera .netlogo-display-horizontal{margin-bottom:34px}',
    '.nlw-con-cabecera .netlogo-speed-slider{pointer-events:auto;margin:0 !important;padding:0 !important;flex:none !important;width:auto !important}',
    '.nlw-con-cabecera .netlogo-speed-slider-layout{display:flex !important;flex-direction:row !important;align-items:center;gap:12px}',
    '.nlw-con-cabecera .model-speed-input{display:flex;align-items:center;gap:6px}',
    '.nlw-con-cabecera .model-speed-slider-interface{width:120px !important}',
    '.nlw-con-cabecera .netlogo-speed-slider-layout > .netlogo-label{margin:0 !important;letter-spacing:.06em;text-transform:uppercase;font-weight:600}',
    '.nlw-con-cabecera .netlogo-speed-slider-layout > .netlogo-label:first-child{font-size:0}',
    '.nlw-con-cabecera .netlogo-speed-slider-layout > .netlogo-label:first-child::before{content:"Velocidad";font-size:calc(11px * var(--pro-escala, 1))}',
    '.nlw-con-cabecera .netlogo-speed-slider-layout > .netlogo-label:last-child{min-width:84px;box-sizing:border-box;padding:4px 10px;border-radius:999px;',
    ' background:var(--pro-campo-2);color:var(--pro-texto-2);text-align:center;font-variant-numeric:tabular-nums}',
    '.nlw-sin-velocidad .netlogo-speed-slider-layout > .netlogo-label:first-child,.nlw-sin-velocidad .model-speed-input{display:none !important}',
    '.nlw-sin-ticks .netlogo-speed-slider-layout > .netlogo-label:last-child{display:none !important}',
    // fija: la barra y, encima, la fila de la velocidad, pegadas a la vez
    '.nlw-cab-fija .nlw-cabecera{position:sticky;top:' + TOPE + 'px;z-index:40;transition:box-shadow .15s}',
    '.nlw-cab-fija.nlw-con-cabecera .netlogo-display-horizontal{position:sticky;top:' + TOPE + 'px;z-index:41}',
    '.nlw-cabecera.nlw-pegada{box-shadow:0 8px 24px -6px rgba(15,23,42,.25)}'
  ].join('\n');
  document.head.appendChild(estilo);

  // --- Arranque: cuando estén NetLogo Web y contenedores.js; después, si algo cambia (restablecer, otra
  // pintura de NetLogo Web, el modo edición), se vuelve a pintar ---------------------------------------
  var intentos = 0;
  var t = setInterval(function () {
    if (document.querySelector('.netlogo-header .netlogo-model-title') && window.nlwContenedores) {
      clearInterval(t);
      pintar();
      setInterval(function () {
        if (!barra || !barra.isConnected || (JSON.stringify(cab()) + editando()) !== ultimo) {
          if (!document.querySelector('.nlw-cab-entrada')) { pintar(); }
        }
      }, 300);
    } else if (++intentos > 300) { clearInterval(t); }
  }, 100);
})();
