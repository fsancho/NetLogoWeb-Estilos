// La PÁGINA PARA ABRIR MODELOS: se abre vacía; se elige o se arrastra un .nlogox (NetLogo 7) o un .nlogo (NetLogo 6.4),
// se cambia con el resto de scripts (editor, contenedores, controles nuevos, Información…) y se guarda con otro nombre.
// Va la PRIMERA de los --pre, con el modelo vacío:
//   node herramientas/estilizar.mjs exportados/rumor.html estilizados/abrir.html --modelo modelos/vacio.nlogox
//     --pre estilo/abrir.js --pre estilo/nuevos.js --css estilo/pro.css --js … --js estilo/paneles.js --sin-fuentes
//
// Cómo: al abrir un fichero, su texto va a sessionStorage (nlw-abrir) y la página se RECARGA; este script, que va antes
// del cargador de NetLogo Web (un <script type="module">, que espera al final de la página), lo pone en
// <script id="nlogo-code"> antes de que se compile. Así los demás scripts arrancan como siempre, con ese modelo.
// - Lo que los demás guardan en el navegador va con una SESIÓN (window.nlwClaveModelo = 'abrir:<id>'), no con el
//   nombre del fichero: abrir un fichero empieza otra (manda el fichero); recargar sigue en la misma (no se pierde
//   nada); «Guardar como» solo cambia el nombre. Las sesiones de más de 14 días se borran.
// - Un .nlogo se carga una vez y se vuelve a abrir con lo que da session.getNlogo() (NetLogo Web lo pasa a .nlogox).
// - Cambios sin guardar: se compara (con un resumen, FNV-1a) el .nlogox de ahora (nlwEditor.nlogox()) con el último
//   abierto o guardado. Un punto en «Guardar como» y en el título de la pestaña, y un aviso al cerrar.
// - Guardar como: showSaveFilePicker (Chrome, Edge) para elegir nombre y carpeta; si no, un nombre y una descarga.
// - Teclas: Ctrl+O abrir, Ctrl+S guardar como.
(function () {
  var ALMACEN = 'nlw-abrir', REGISTRO = 'nlw-abrir-sesiones', DIAS = 14;
  var raiz = document.documentElement, codigo = document.getElementById('nlogo-code');
  var yo = document.currentScript;

  // --- La página tal como viene, para «Exportar página»: lo ya leído (cabecera y lo de <body> hasta aquí), ANTES de
  // que nada lo cambie. Lo que viene detrás son scripts y hojas (se toman al exportar: su texto no cambia).
  var FUENTE = (function () {
    var esc = function (t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    var cuerpo = [];
    document.body.childNodes.forEach(function (n) {
      if (n === yo) { return; }
      if (n === codigo) { cuerpo.push(null); return; }     // aquí va el modelo
      cuerpo.push(n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 ? esc(n.textContent) : n.nodeType === 8 ? '<!--' + n.data + '-->' : '');
    });
    var etiqueta = function (el) { var h = el.cloneNode(false).outerHTML; return h.slice(0, h.lastIndexOf('</')); };
    return { html: etiqueta(document.documentElement), cabeza: document.head.outerHTML, body: etiqueta(document.body), cuerpo: cuerpo };
  })();
  var est = null;   // {id, nombre, texto, hash, nuevo, convertir}
  try { est = JSON.parse(sessionStorage.getItem(ALMACEN)); } catch (e) { }
  if (!est || !est.texto || !est.id) { est = null; }
  var saliendo = false, cambios = false;

  // --- Antes de que NetLogo Web lo compile: el modelo abierto ---------------------------------
  if (est) {
    codigo.textContent = est.texto;
    codigo.setAttribute('data-filename', est.nombre);
    window.nlwClaveModelo = 'abrir:' + est.id;
    raiz.classList.add(est.convertir ? 'nlw-convirtiendo' : 'nlw-con-modelo');
  } else {
    window.nlwClaveModelo = 'abrir:vacia';
    raiz.classList.add('nlw-sin-modelo');
  }

  // --- Sesiones: lo guardado en el navegador de cada una --------------------------------------
  function registro() { try { return JSON.parse(localStorage.getItem(REGISTRO)) || {}; } catch (e) { return {}; } }
  function borrarSesion(id) {
    var marca = ':abrir:' + id;
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var k = localStorage.key(i);
      if (k && k.indexOf('nlw-') === 0 && (k.slice(-marca.length) === marca || k.indexOf(marca + ':') >= 0)) { localStorage.removeItem(k); }
    }
    var r = registro(); delete r[id];
    try { localStorage.setItem(REGISTRO, JSON.stringify(r)); } catch (e) { }
  }
  (function limpiar() {
    var r = registro(), ahora = Date.now();
    Object.keys(r).forEach(function (id) { if (ahora - r[id] > DIAS * 864e5 && (!est || id !== est.id)) { borrarSesion(id); } });
    r = registro();
    if (est) { r[est.id] = ahora; }
    try { localStorage.setItem(REGISTRO, JSON.stringify(r)); } catch (e) { }
    borrarSesion('vacia');
  })();
  function guardarEstado() {
    try { sessionStorage.setItem(ALMACEN, JSON.stringify(est)); return true; } catch (e) { return false; }
  }
  // FNV-1a de 32 bits: para saber si el texto ha cambiado sin guardar copias
  function resumen(t) {
    var h = 0x811c9dc5;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(36) + ':' + t.length;
  }
  function textoActual() {
    try { if (window.nlwEditor && nlwEditor.nlogox) { return nlwEditor.nlogox(); } } catch (e) { }
    return codigo.textContent;
  }
  var nombreActual = function () { return est ? est.nombre.replace(/\.nlogo$/i, '.nlogox') : 'modelo.nlogox'; };

  // --- Abrir ---------------------------------------------------------------------------------
  function abrirTexto(nombre, texto, forzar) {
    nombre = String(nombre || 'modelo.nlogox').replace(/^.*[\\/]/, '');
    // saltos de línea como los deja el navegador al leer la página (CRLF → LF). Con un \r dentro de una cadena de
    // varias líneas del modelo, el JavaScript que compila NetLogo Web no es válido («Invalid or unexpected token»)
    texto = String(texto).replace(/\r\n?/g, '\n');
    var nlogo = /\.nlogo$/i.test(nombre);
    revisar();   // lo último, aunque la revisión periódica no haya pasado aún
    if (nlogo ? texto.indexOf('@#$#@#$#@') < 0 : !/<model[\s>]/.test(texto)) {
      aviso('«' + nombre + '» no parece un modelo de NetLogo: se abren ficheros .nlogox (NetLogo 7) o .nlogo (NetLogo 6.4).');
      return;
    }
    if (cambios && !forzar) {
      dialogo({ titulo: 'Hay cambios sin guardar', texto: 'Los cambios de «' + nombreActual() + '» se perderán si abres «' + nombre + '».',
        botones: [['guardar', 'Guardar antes…'], ['abrir', 'Abrir sin guardar', 'peligro'], ['', 'Cancelar']] }).then(function (r) {
        if (r === 'abrir') { abrirTexto(nombre, texto, true); }
        else if (r === 'guardar') { guardarComo().then(function (ok) { if (ok) { abrirTexto(nombre, texto, true); } }); }
      });
      return;
    }
    var antes = est;
    est = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nombre: nombre, texto: texto, nuevo: true, convertir: nlogo };
    if (!guardarEstado()) {
      est = antes;
      aviso('«' + nombre + '» es demasiado grande para abrirlo en esta página (' + Math.round(texto.length / 1024) + ' KB).');
      return;
    }
    if (antes) { borrarSesion(antes.id); }   // lo de la sesión anterior ya no sirve
    saliendo = true;
    location.reload();
  }
  function abrirFichero(f) {
    if (!f) { return; }
    f.text().then(function (t) { abrirTexto(f.name, t); }, function () { aviso('No se ha podido leer «' + f.name + '».'); });
  }
  function elegir() {
    var i = document.createElement('input');
    i.type = 'file'; i.accept = '.nlogox,.nlogo'; i.style.display = 'none';
    i.addEventListener('change', function () { var f = i.files && i.files[0]; i.remove(); abrirFichero(f); });
    document.body.appendChild(i); i.click();
  }

  // --- Guardar como --------------------------------------------------------------------------
  // grabar un texto: showSaveFilePicker (Chrome, Edge: nombre y carpeta) o, si no, un nombre y una descarga.
  // Da una promesa con el nombre final (false si se cancela)
  function grabar(texto, sugerido, tipo, descripcion, ext, mensaje) {
    var hecho = function (n) { aviso(mensaje.replace('%', n)); return n; };
    if (window.showSaveFilePicker) {
      var acc = {}; acc[tipo] = [ext];
      return showSaveFilePicker({ suggestedName: sugerido, types: [{ description: descripcion, accept: acc }] })
        .then(function (h) {
          return h.createWritable().then(function (w) { return w.write(texto).then(function () { return w.close(); }); })
            .then(function () { return hecho(h.name); });
        }, function (e) { return e && e.name === 'AbortError' ? false : porDescarga(); });
    }
    return porDescarga();
    function porDescarga() {
      return dialogo({ titulo: 'Guardar como', texto: 'Nombre del fichero (se descarga en la carpeta de descargas):',
        campo: sugerido, botones: [['si', 'Guardar', 'principal'], ['', 'Cancelar']] }).then(function (r) {
        if (r !== 'si' || !dialogo.valor.trim()) { return false; }
        var n = dialogo.valor.trim().replace(/[\\/:*?"<>|]/g, '-');
        if (n.slice(-ext.length).toLowerCase() !== ext) { n = n.replace(/\.(nlogox?|html?)$/i, '') + ext; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([texto], { type: tipo + ';charset=utf-8' }));
        a.download = n;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        return hecho(n);
      });
    }
  }
  function guardarComo() {
    var texto;
    try { texto = textoActual(); } catch (e) { aviso('No se ha podido preparar el modelo: ' + e.message); return Promise.resolve(false); }
    return grabar(texto, nombreActual(), 'application/xml', 'Modelo de NetLogo 7', '.nlogox', 'Guardado como «%».').then(function (n) {
      if (!n) { return false; }
      est.nombre = n; est.hash = resumen(texto); delete est.nuevo;
      guardarEstado(); revisar();
      return true;
    });
  }

  // --- Cambios sin guardar ------------------------------------------------------------------
  function listo() {
    return window.session && session.widgetController && (!window.nlwContenedores || !nlwContenedores.listo || nlwContenedores.listo());
  }
  function revisar() {
    if (!est || est.convertir || est.nuevo || !listo()) { return; }
    var c;
    try { c = resumen(textoActual()) !== est.hash; } catch (e) { return; }
    if (c !== cambios) { cambios = c; pintarBotones(); }
    var t = document.title.replace(/^• /, '');
    document.title = (cambios ? '• ' : '') + t;
  }
  window.addEventListener('beforeunload', function (ev) {
    if (est && !saliendo) { revisar(); }
    if (cambios && !saliendo) { ev.preventDefault(); ev.returnValue = ''; }
  });

  // --- Arranque: cuando NetLogo Web haya compilado el modelo ------------------------------------
  var intentos = 0;
  var t = setInterval(function () {
    if (++intentos > 400) { clearInterval(t); if (est && est.convertir) { fallo(); } return; }
    if (!listo()) { return; }
    clearInterval(t);
    if (!est) { document.title = 'Abrir un modelo de NetLogo'; return; }   // NetLogo Web le había puesto «vacio»
    if (est.convertir) { convertir(); return; }
    setTimeout(function () {   // que los demás scripts terminen de colocar lo suyo
      if (est.nuevo) { est.hash = resumen(textoActual()); delete est.nuevo; guardarEstado(); }
      revisar();
      setInterval(function () { if (document.visibilityState === 'visible') { revisar(); } }, 2000);
    }, 1500);
  }, 100);
  function convertir() {
    var r;
    try { r = session.getNlogo(); } catch (e) { r = null; }
    if (!r || !r.success) { fallo(); return; }
    est = { id: est.id, nombre: est.nombre.replace(/\.nlogo$/i, '.nlogox'), texto: r.result, nuevo: true };
    if (!guardarEstado()) { fallo(); return; }
    saliendo = true;
    location.reload();
  }
  function fallo() {
    var n = est ? est.nombre : '';
    try { sessionStorage.removeItem(ALMACEN); } catch (e) { }
    est = null;
    raiz.classList.remove('nlw-convirtiendo'); raiz.classList.add('nlw-sin-modelo');
    aviso('No se ha podido convertir «' + n + '» (¿es de NetLogo 6.4 y compila?). Ábrelo en NetLogo 7 y guárdalo como .nlogox.');
  }

  // --- La interfaz ----------------------------------------------------------------------------
  var svg = function (d, t) {
    return '<svg viewBox="0 0 24 24" width="' + (t || 17) + '" height="' + (t || 17) + '" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var CARPETA = '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>';
  var GUARDAR = '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // en la cabecera de cabecera.js (antes de los botones de paneles.js); sin ella, una tira arriba a la derecha
  var grupo = null;
  // solo iconos, como los de los paneles (paneles.js): con nombres, la fila de la velocidad no cabría en un modelo estrecho
  function htmlBotones() {
    return '<button type="button" class="nlw-cab-cajon nlw-arch-b" data-arch="abrir" aria-label="Abrir"' +
      ' title="Abrir otro modelo (Ctrl+O). También: arrastrarlo a la página">' + svg(CARPETA) + '</button>' +
      '<button type="button" class="nlw-cab-cajon nlw-arch-b' + (cambios ? ' nlw-sin-guardar' : '') + '" data-arch="guardar" aria-label="Guardar como"' +
      ' title="Guardar como… (Ctrl+S)' + (cambios ? ' — hay cambios sin guardar' : '') + '">' + svg(GUARDAR) + '</button>';
  }
  function pintarBotones() {
    if (!grupo) { return; }
    grupo.innerHTML = htmlBotones();
    if (window.nlwCabecera && nlwCabecera.reservar) { nlwCabecera.reservar(); }
  }
  function enCabecera(barra) {
    grupo = document.createElement('div');
    grupo.className = 'nlw-cab-archivo nlw-cab-grupo';
    barra.insertBefore(grupo, barra.querySelector('.nlw-cab-cajones'));
    pintarBotones();
  }

  // la portada (sin modelo) y lo que sale al arrastrar
  function portada() {
    var p = document.createElement('div');
    p.className = 'nlw-portada';
    p.innerHTML = '<div class="nlw-portada-caja">' +
      '<div class="nlw-portada-ico">' + svg(CARPETA, 30) + '</div>' +
      '<h1>Abre un modelo de NetLogo</h1>' +
      '<p>Arrastra aquí un fichero <b>.nlogox</b> (NetLogo 7) o <b>.nlogo</b> (NetLogo 6.4), o elígelo:</p>' +
      '<button type="button" class="nlw-portada-b" data-arch="abrir">' + svg(CARPETA) + 'Abrir un modelo…</button>' +
      '<p class="nlw-portada-nota">El modelo se abre en esta página: no se sube a ningún sitio. Cuando lo hayas cambiado ' +
      '(«Personalizar», abajo a la derecha), «Guardar como…» lo graba con el nombre que quieras.</p>' +
      '<p class="nlw-portada-conv">Convirtiendo el modelo al formato de NetLogo 7…</p></div>';
    document.body.appendChild(p);
    var s = document.createElement('div');
    s.className = 'nlw-soltar';
    s.innerHTML = '<div>' + svg(CARPETA, 34) + '<span>Suelta el modelo para abrirlo</span></div>';
    document.body.appendChild(s);
  }
  // ¿lleva ficheros que no son imágenes? (una imagen arrastrada a la Información no es un modelo)
  function llevaModelo(dt) {
    if (!dt || Array.prototype.indexOf.call(dt.types || [], 'Files') < 0) { return false; }
    var it = Array.prototype.slice.call(dt.items || []);
    return !it.length || it.some(function (x) { return x.kind === 'file' && !/^image\//.test(x.type); });
  }
  var capas = 0;
  document.addEventListener('dragenter', function (ev) {
    if (!llevaModelo(ev.dataTransfer)) { return; }
    capas++; raiz.classList.add('nlw-arrastrando');
  });
  document.addEventListener('dragleave', function (ev) {
    if (!llevaModelo(ev.dataTransfer)) { return; }
    if (--capas <= 0) { capas = 0; raiz.classList.remove('nlw-arrastrando'); }
  });
  document.addEventListener('dragover', function (ev) { if (llevaModelo(ev.dataTransfer)) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'copy'; } });
  document.addEventListener('drop', function (ev) {
    capas = 0; raiz.classList.remove('nlw-arrastrando');
    if (!llevaModelo(ev.dataTransfer)) { return; }
    var f = Array.prototype.find.call(ev.dataTransfer.files || [], function (x) { return /\.nlogox?$/i.test(x.name); });
    ev.preventDefault();
    if (f) { abrirFichero(f); } else { aviso('Eso no es un modelo de NetLogo (.nlogox o .nlogo).'); }
  });

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-arch]');
    if (!b) { return; }
    if (b.dataset.arch === 'abrir') { elegir(); } else if (b.dataset.arch === 'guardar') { guardarComo(); }
  });
  window.addEventListener('keydown', function (ev) {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) { return; }
    var k = ev.key.toLowerCase();
    if (k === 'o') { ev.preventDefault(); elegir(); }
    else if (k === 's' && est && !est.convertir) { ev.preventDefault(); guardarComo(); }
  }, true);

  // --- Un aviso y un diálogo propios (sin alert/confirm: no paran la página) -----------------------
  var cajaAviso = null, plazoAviso = null;
  function aviso(texto) {
    if (window.nlwEditor && nlwEditor.aviso && document.querySelector('.nlw-boton')) { nlwEditor.aviso(texto); return; }
    if (!cajaAviso) { cajaAviso = document.createElement('div'); cajaAviso.className = 'nlw-arch-aviso'; document.body.appendChild(cajaAviso); }
    cajaAviso.textContent = texto; cajaAviso.style.display = 'block';
    clearTimeout(plazoAviso); plazoAviso = setTimeout(function () { cajaAviso.style.display = 'none'; }, 6000);
  }
  // dialogo({titulo, texto, campo, botones: [[valor, texto, clase]]}) → promesa con el valor del botón ('' si se cancela);
  // con campo, lo escrito queda en dialogo.valor
  function dialogo(o) {
    return new Promise(function (ok) {
      var d = document.createElement('div');
      d.className = 'nlw-arch-velo';
      d.innerHTML = '<div class="nlw-arch-dialogo" role="dialog" aria-modal="true"><h2>' + esc(o.titulo) + '</h2><p>' + esc(o.texto) + '</p>' +
        (o.campo != null ? '<input type="text" value="' + esc(o.campo) + '" spellcheck="false">' : '') +
        '<div class="nlw-arch-botones">' + o.botones.map(function (b) {
          return '<button type="button" data-v="' + b[0] + '" class="' + (b[2] ? 'nlw-arch-' + b[2] : '') + '">' + esc(b[1]) + '</button>';
        }).join('') + '</div></div>';
      document.body.appendChild(d);
      var campo = d.querySelector('input');
      var fin = function (v) { dialogo.valor = campo ? campo.value : ''; d.remove(); document.removeEventListener('keydown', teclas, true); ok(v); };
      var teclas = function (ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fin(''); }
        else if (ev.key === 'Enter') {
          ev.preventDefault(); ev.stopPropagation();
          var p = d.querySelector('.nlw-arch-principal') || d.querySelector('[data-v]:not([data-v=""])');
          fin(p ? p.dataset.v : '');
        }
      };
      document.addEventListener('keydown', teclas, true);
      d.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-v]');
        if (b) { fin(b.dataset.v); } else if (ev.target === d) { fin(''); }
      });
      if (campo) { campo.focus(); campo.setSelectionRange(0, campo.value.replace(/\.nlogox?$/i, '').length); }
      else { (d.querySelector('[data-v=""]') || d.querySelector('button')).focus(); }
    });
  }

  // --- Estilo ----------------------------------------------------------------------------------
  var estilo = document.createElement('style');
  estilo.textContent = [
    // los botones de la cabecera
    '.nlw-cab-archivo{display:flex;align-items:center;gap:2px;margin-left:auto;padding-left:12px;flex:none;position:relative;z-index:42}',
    '.nlw-cab-archivo ~ .nlw-cab-cajones{margin-left:8px}',
    '.nlw-arch-b{position:relative}.nlw-arch-b svg{pointer-events:none}',
    '.nlw-arch-b.nlw-sin-guardar::after{content:"";position:absolute;top:3px;right:3px;width:8px;height:8px;border-radius:50%;',
    ' background:var(--pro-acento);box-shadow:0 0 0 2px var(--pro-panel)}',
    '.nlw-cab-acento .nlw-arch-b.nlw-sin-guardar::after,.nlw-cab-oscura .nlw-arch-b.nlw-sin-guardar::after{background:#fff;box-shadow:none}',
    // la portada: sin modelo, encima de todo
    '.nlw-portada{display:none;position:fixed;inset:0;z-index:10050;align-items:center;justify-content:center;background:var(--pro-fondo, #f3f4f6);',
    ' font-family:var(--pro-letra, system-ui, sans-serif);color:var(--pro-texto, #111827)}',
    '.nlw-sin-modelo .nlw-portada,.nlw-convirtiendo .nlw-portada{display:flex}',
    '.nlw-sin-modelo,.nlw-convirtiendo{overflow:hidden}',
    '.nlw-portada-caja{width:min(520px, calc(100vw - 48px));box-sizing:border-box;padding:40px 36px 32px;text-align:center;',
    ' background:var(--pro-panel, #fff);border:2px dashed var(--pro-borde-fuerte, #cbd5e1);border-radius:16px;transition:border-color .15s, background .15s}',
    '.nlw-arrastrando .nlw-portada-caja{border-color:var(--pro-acento);background:var(--pro-acento-suave)}',
    '.nlw-portada-ico{display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;margin-bottom:14px;',
    ' background:var(--pro-acento-suave, #dbeafe);color:var(--pro-acento, #2563eb)}',
    '.nlw-portada h1{margin:0 0 8px;font-size:21px;font-weight:650;letter-spacing:-.01em}',
    '.nlw-portada p{margin:0 0 18px;font-size:14px;line-height:1.5;color:var(--pro-texto-2, #374151)}',
    '.nlw-portada-b{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 18px;border:0;border-radius:9px;',
    ' background:var(--pro-acento, #2563eb);color:#fff;font:600 14px var(--pro-letra, system-ui);cursor:pointer}',
    '.nlw-portada-b:hover{background:var(--pro-acento-hover, #1d4ed8)}.nlw-portada-b svg{pointer-events:none}',
    '.nlw-portada .nlw-portada-nota{margin:20px 0 0;font-size:12px;color:var(--pro-texto-3, #6b7280)}',
    '.nlw-portada-conv{display:none}',
    '.nlw-convirtiendo .nlw-portada-caja > :not(.nlw-portada-ico):not(.nlw-portada-conv){display:none}',
    '.nlw-convirtiendo .nlw-portada-conv{display:block;margin:0;font-weight:600}',
    // al arrastrar un modelo sobre la página abierta
    '.nlw-soltar{display:none;position:fixed;inset:10px;z-index:10060;border:3px dashed var(--pro-acento);border-radius:16px;',
    ' background:color-mix(in srgb, var(--pro-acento) 12%, transparent);align-items:center;justify-content:center;pointer-events:none}',
    '.nlw-soltar div{display:flex;flex-direction:column;align-items:center;gap:10px;padding:22px 30px;border-radius:12px;',
    ' background:var(--pro-panel);color:var(--pro-acento);font:600 16px var(--pro-letra);box-shadow:0 12px 32px rgba(16,24,40,.2)}',
    '.nlw-con-modelo.nlw-arrastrando .nlw-soltar{display:flex}',
    // aviso y diálogo
    '.nlw-arch-aviso{display:none;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10070;max-width:520px;padding:10px 16px;',
    ' border-radius:10px;background:#111827;color:#fff;font:500 13px/1.4 var(--pro-letra, system-ui);box-shadow:0 10px 28px rgba(0,0,0,.25)}',
    '.nlw-arch-velo{position:fixed;inset:0;z-index:10080;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.4)}',
    '.nlw-arch-dialogo{width:min(420px, calc(100vw - 40px));box-sizing:border-box;padding:20px 22px 18px;border-radius:12px;',
    ' background:var(--pro-panel, #fff);color:var(--pro-texto, #111);font:14px/1.45 var(--pro-letra, system-ui);box-shadow:0 20px 48px rgba(0,0,0,.3)}',
    '.nlw-arch-dialogo h2{margin:0 0 6px;font-size:16px;font-weight:650}.nlw-arch-dialogo p{margin:0 0 14px;color:var(--pro-texto-2, #374151)}',
    '.nlw-arch-dialogo input{width:100%;box-sizing:border-box;margin:0 0 16px;padding:8px 10px;border:1px solid var(--pro-borde-fuerte, #cbd5e1);',
    ' border-radius:8px;background:var(--pro-campo, #fff);color:var(--pro-texto, #111);font:14px var(--pro-mono, monospace)}',
    '.nlw-arch-dialogo input:focus{outline:2px solid var(--pro-acento);outline-offset:-1px}',
    '.nlw-arch-botones{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}',
    '.nlw-arch-botones button{height:34px;padding:0 14px;border-radius:8px;border:1px solid var(--pro-borde-fuerte, #cbd5e1);',
    ' background:var(--pro-panel, #fff);color:var(--pro-texto, #111);font:600 13px var(--pro-letra, system-ui);cursor:pointer}',
    '.nlw-arch-botones button:hover{background:var(--pro-hover, #f3f4f6)}',
    '.nlw-arch-botones .nlw-arch-principal{background:var(--pro-acento);border-color:var(--pro-acento);color:#fff}',
    '.nlw-arch-botones .nlw-arch-principal:hover{background:var(--pro-acento-hover)}',
    '.nlw-arch-botones .nlw-arch-peligro{color:var(--pro-activo, #dc2626)}',
    // la sección «Publicar» del panel
    '.nlw-pub-exportar{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:10px !important;',
    ' background:var(--pro-acento) !important;border-color:var(--pro-acento) !important;color:#fff !important}',
    '.nlw-pub-exportar:hover{background:var(--pro-acento-hover) !important}.nlw-pub-exportar svg{pointer-events:none}',
    '.nlw-pub-codigo{margin:6px 0 0;padding:8px;border-radius:6px;background:var(--pro-campo-2);font:10.5px/1.45 var(--pro-mono);',
    ' white-space:pre-wrap;word-break:break-all;user-select:all;max-height:180px;overflow:auto}'
  ].join('\n');

  function montar() {
    document.head.appendChild(estilo);
    portada();
    if (!est) { document.title = 'Abrir un modelo de NetLogo'; }
    // la cabecera: cabecera.js va después (al final de la página); su gancho, cuando esté
    if (window.nlwCabecera && nlwCabecera.extra) { nlwCabecera.extra(enCabecera); }
    else {
      grupo = document.createElement('div');
      grupo.className = 'nlw-cab-archivo nlw-arch-suelto';
      grupo.style.cssText = 'position:fixed;top:12px;right:16px;z-index:9998';
      document.body.appendChild(grupo);
      pintarBotones();
    }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', montar); } else { montar(); }

  // --- Publicar: la página exportada (publicado.js) -------------------------------------------------
  // Las opciones van en la configuración del modelo (cfg.publicar, en la nota @interfaz): al volver a abrirlo, siguen.
  // alAbrir: órdenes de NetLogo que la página publicada ejecuta al cargar (p. ej., 'prepara-terreno'; sin tocar el modelo)
  var PUB_DEFECTO = { codigo: 'lectura', consola: false, info: true, incrustada: false, alAbrir: '' };
  function cfgModelo() { return window.nlwContenedores && nlwContenedores.listo && nlwContenedores.listo() ? nlwContenedores.config() : null; }
  function pub() {
    var c = cfgModelo(), p = (c && c.publicar) || {}, r = {};
    Object.keys(PUB_DEFECTO).forEach(function (k) { r[k] = p[k] != null ? p[k] : PUB_DEFECTO[k]; });
    return r;
  }
  function ponerPub(k, v) {
    var c = cfgModelo();
    if (!c) { return; }
    var p = c.publicar || {};
    if (v === PUB_DEFECTO[k]) { delete p[k]; } else { p[k] = v; }
    if (Object.keys(p).length) { c.publicar = p; } else { delete c.publicar; }
    nlwContenedores.guardar();
  }
  var EMBEBER = function (n) {
    return '<iframe src="' + n + '" style="width:100%;height:600px;border:0" title="Modelo de NetLogo"></iframe>\n' +
      '<script>\n' +
      '  // el alto del iframe, el que pide la página del modelo\n' +
      '  addEventListener("message", function (e) {\n' +
      '    if (!e.data || e.data.nlw !== "alto") return;\n' +
      '    document.querySelectorAll("iframe").forEach(function (f) {\n' +
      '      if (f.contentWindow === e.source) f.style.height = e.data.alto + "px";\n' +
      '    });\n' +
      '  });\n' +
      '</' + 'script>';
  };
  function seccion() {
    if (!est || est.convertir || !cfgModelo()) { return ''; }
    var p = pub(), E = window.nlwEditor;
    var int = function (k, si, tip) { return '<button class="nlw-int ' + (si ? 'si' : '') + '" data-accion="pub-' + k + '" title="' + tip + '"></button>'; };
    var html = nombreActual().replace(/\.nlogox$/i, '') + '.html';
    return '<div class="nlw-sec"><div class="nlw-titulo">Publicar</div>' +
      '<div class="nlw-ayuda">Una página con el modelo y este diseño, que se abre con doble clic y no se puede personalizar.</div>' +
      '<div class="nlw-fila"><span>Código</span><div class="nlw-seg">' + [['lectura', 'Solo lectura'], ['oculto', 'Oculto']].map(function (o) {
        return '<button data-accion="pub-codigo" data-pub="' + o[0] + '" class="' + (p.codigo === o[0] ? 'si' : '') + '">' + o[1] + '</button>';
      }).join('') + '</div></div>' +
      '<div class="nlw-fila"><span>Consola</span>' + int('consola', p.consola, 'Para escribir órdenes de NetLogo') + '</div>' +
      '<div class="nlw-fila"><span>Información</span>' + int('info', p.info, 'La información del modelo') + '</div>' +
      '<div class="nlw-fila"><span>Para insertar</span>' + int('incrustada', p.incrustada, 'Sin fondo ni márgenes; en un iframe, se ajusta su alto') + '</div>' +
      '<button class="nlw-accion nlw-pub-exportar" data-accion="pub-exportar">' + (E && E.icono ? E.icono('publicar', 15) : '') + ' Exportar página (.html)…</button>' +
      '<details class="nlw-como"><summary>Cómo se usa</summary><div class="nlw-ayuda">' +
      'La página lleva el modelo tal como está ahora (guárdalo también como .nlogox para seguir cambiándolo aquí). ' +
      'Lo guardado en el navegador no cuenta allí: se ve siempre lo del modelo. No es una protección: quien mire el ' +
      'código fuente de la página puede copiar el modelo.' +
      (p.incrustada ? '<br><br>Para insertarla en otra página (en la misma carpeta):<pre class="nlw-pub-codigo">' + esc(EMBEBER(html)) + '</pre>' +
        '<button class="nlw-accion" data-accion="pub-copiar">Copiar este código</button>' : '') +
      '</div></details></div>';
  }
  function accion(d) {
    var a = d.accion;
    if (a === 'pub-codigo') { ponerPub('codigo', d.pub); }
    else if (a === 'pub-consola' || a === 'pub-info' || a === 'pub-incrustada') { var k = a.slice(4); ponerPub(k, !pub()[k]); }
    else if (a === 'pub-exportar') { exportar(); }
    else if (a === 'pub-copiar') {
      var t = EMBEBER(nombreActual().replace(/\.nlogox$/i, '') + '.html');
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { aviso('Código copiado.'); },
        function () { aviso('No se ha podido copiar: selecciónalo y cópialo a mano.'); });
    }
  }
  // la página: la de ahora con el modelo de ahora; sin abrir.js ni nuevos.js, y con publicado.js activado
  function paginaPublicada() {
    var texto = textoActual();
    if (/<\/script/i.test(texto)) { throw new Error('el modelo contiene «</script», que rompería la página'); }
    var opciones = pub();
    var pubJs = document.querySelector('script[data-estilo="publicado.js"]');
    if (!pubJs) { throw new Error('esta página no lleva publicado.js (hay que generarla con --pre estilo/publicado.js)'); }
    var fuera = { 'abrir.js': 1, 'nuevos.js': 1, 'publicado.js': 1 };
    var detras = [];
    for (var n = yo.nextSibling; n; n = n.nextSibling) {
      if (n.nodeType === 3 && !n.textContent.trim()) { detras.push('\n'); continue; }
      if (n.nodeType !== 1) { continue; }
      var e = n.getAttribute('data-estilo');
      if (n.tagName === 'SCRIPT' && !n.src && !(e && fuera[e])) { detras.push(n.outerHTML); }
      else if (n.tagName === 'STYLE' && e) { detras.push(n.outerHTML); }
    }
    var nombre = nombreActual().replace(/"/g, '');
    var modelo = '<script type="text/nlogo" id="nlogo-code" data-filename="' + nombre + '">' + texto + '</' + 'script>\n' +
      '<script data-estilo="publicado">window.nlwPublicado = ' + JSON.stringify(opciones) + ';</' + 'script>\n' + pubJs.outerHTML;
    return FUENTE.html + FUENTE.cabeza + FUENTE.body +
      FUENTE.cuerpo.map(function (x) { return x === null ? modelo : x; }).join('') + detras.join('') + '</body></html>';
  }
  function exportar() {
    var html;
    try { html = paginaPublicada(); } catch (e) { aviso('No se ha podido exportar: ' + e.message); return Promise.resolve(false); }
    var nombre = nombreActual().replace(/\.nlogox$/i, '') + '.html';
    return grabar(html, nombre, 'text/html', 'Página web', '.html', 'Exportada «%».');
  }

  window.nlwAbrir = {
    activo: function () { return !!est && !est.convertir; },
    abrir: abrirTexto, abrirFichero: abrirFichero, guardarComo: guardarComo,
    seccion: seccion, accion: accion, exportar: exportar, pagina: function () { return paginaPublicada(); },
    cambios: function () { revisar(); return cambios; }, nombre: nombreActual, texto: textoActual
  };
})();
