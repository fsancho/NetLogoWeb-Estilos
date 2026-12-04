// Contenedores para los controles de NetLogo Web: PESTAÑAS y DESPLEGABLES.
// - Pestañas: un marco con una barra de pestañas; cada control de NetLogo se asigna a una pestaña y solo
//   se ven los de la pestaña activa.
// - Desplegable: un marco con una cabecera que lo pliega y lo despliega. Plegado, sus controles no se ven
//   y lo que hay debajo (controles y otros marcos que se solapan en horizontal con él) sube para ocupar el
//   hueco. Solo se ve el desplazamiento: las posiciones de los controles no cambian. En modo edición todos
//   se ven desplegados, cada cosa en su sitio (la cabecera dice si empieza plegado).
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
// Cada control se nombra por su tipo y su variable o rótulo (slider:%-seco, button:prepara,
// plot:Evolución del incendio); los que no tienen, por su orden entre los de su tipo (output:#0).
(function () {
  var codigo = document.getElementById('nlogo-code');
  var CLAVE = 'nlw-contenedores:' + ((codigo && codigo.getAttribute('data-filename')) || location.pathname);
  var MARCA = '@interfaz', BARRA = 40, REJILLA = 10;
  var cfg = { v: 1, contenedores: [] }, lienzo = null, hojaDinamica = null, arrastre = null;
  var redondea = function (v) { return Math.round(v / REJILLA) * REJILLA; };
  var editando = function () { return document.documentElement.classList.contains('nlw-editando'); };

  function widgets() { return session.widgetController.widgets(); }
  var desp = function (c) { return c.tipo === 'desplegable'; };
  var plegado = function (c) { return desp(c) && c.abierto === false && !editando(); };
  // cuánto sube algo que ocupa [x, x + w] y empieza en y: lo que han encogido los desplegables plegados
  // que tiene encima (y que se solapan con él en horizontal)
  function subida(x, y, w, propio) {
    return cfg.contenedores.reduce(function (s, d) {
      return s + (d !== propio && plegado(d) && y >= d.y + d.height - 5 && x < d.x + d.width && x + w > d.x
        ? d.height - BARRA : 0);
    }, 0);
  }
  var vistas = new Map();     // control → {oculto, dy}: lo calcula pintar()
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
      if (el.classList.contains('nlw-desp')) { previos[el.dataset.c] = [el.style.top, el.style.height]; }
      el.remove();
    });
    var ocultos = [], dentro = [];
    var nota = notaInterfaz();
    if (nota) { ocultos.push(nota); }
    cfg.contenedores.forEach(function (c, i) {
      if (c.activa == null || c.activa >= c.pestañas.length) { c.activa = 0; }
      var el = document.createElement('div');
      el.className = 'nlw-cont' + (desp(c) ? ' nlw-desp' + (c.abierto === false ? ' nlw-plegado' : '') : '');
      el.dataset.c = i;
      el.style.cssText = 'left:' + c.x + 'px;top:' + (c.y - subida(c.x, c.y, c.width, c)) + 'px;width:' + c.width +
        'px;height:' + (plegado(c) ? BARRA : c.height) + 'px';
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
        var antes = previos[i], ahora = [el.style.top, el.style.height];
        if (antes && !editando() && (antes[0] !== ahora[0] || antes[1] !== ahora[1])) {
          el.style.top = antes[0]; el.style.height = antes[1];
          void el.offsetHeight;                        // que el navegador lo pinte antes de cambiarlo
          el.style.top = ahora[0]; el.style.height = ahora[1];
        }
        p0.controles.forEach(function (k) { var w = porClave(k); if (w) { (plegado(c) ? ocultos : dentro).push(w); } });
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
    // lo que sube porque tiene encima un desplegable plegado: agrupado por cuánto sube
    vistas = new Map();
    var porSubida = {};
    widgets().forEach(function (w) {
      var oculto = ocultos.indexOf(w) >= 0, dy = oculto ? 0 : subida(w.x, w.y, w.width, null);
      vistas.set(w, { oculto: oculto, dy: dy });
      if (dy) { (porSubida[dy] = porSubida[dy] || []).push(w); }
    });
    hojaDinamica.textContent = (a ? a + '{display:none !important}' : '') +
      (b ? b + '{box-shadow:none !important}' : '') +
      Object.keys(porSubida).map(function (dy) { return sel(porSubida[dy]) + '{translate:0 -' + dy + 'px}'; }).join('');
    // las gráficas que vuelven a verse se reajustan a su tamaño
    if (window.Highcharts) {
      setTimeout(function () { Highcharts.charts.forEach(function (g) { if (g && g.renderTo.offsetWidth) { g.reflow(); } }); });
    }
  }
  function escapa(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // --- Clics en los marcos -----------------------------------------------------
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('.nlw-cont');
    if (!el || ev.target.closest('.nlw-renombrar')) { return; }
    var c = cfg.contenedores[+el.dataset.c], t = ev.target;
    if (desp(c) && t.closest('.nlw-dcab')) {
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
      c.pestañas.push({ titulo: 'Pestaña ' + (c.pestañas.length + 1), controles: [] });
      c.activa = c.pestañas.length - 1;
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
      document.querySelectorAll('.nlw-pest, .nlw-dcab').forEach(function (b) {
        var r = b.getBoundingClientRect();
        b.classList.toggle('nlw-sobre', ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom);
      });
    }
    if (!arrastre) { return; }
    var dx = redondea(ev.clientX - arrastre.x0), dy = redondea(ev.clientY - arrastre.y0), c = arrastre.c, p = arrastre.p;
    if (arrastre.redim) {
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
      document.querySelectorAll('.nlw-pest, .nlw-dcab').forEach(function (b) {
        var r = b.getBoundingClientRect();
        if (ev && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
          destino = [cfg.contenedores[+b.closest('.nlw-cont').dataset.c], +b.dataset.p, true];
        }
      });
      if (!destino) {
        var cx = w.x + w.width / 2, cy = w.y + w.height / 2;
        cfg.contenedores.forEach(function (c) {
          if (cx > c.x && cx < c.x + c.width && cy > c.y + BARRA && cy < c.y + c.height) { destino = [c, c.activa, false]; }
        });
      }
      if (destino) {
        var c = destino[0], pest = c.pestañas[destino[1]];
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
    extension: function () {      // lo que ocupan los marcos tal como se ven (un desplegable plegado, su cabecera)
      return cfg.contenedores.reduce(function (m, c) {
        var alto = (plegado(c) ? BARRA : c.height) - subida(c.x, c.y, c.width, c);
        return { width: Math.max(m.width, c.x + c.width), height: Math.max(m.height, c.y + alto) };
      }, { width: 0, height: 0 });
    },
    // cómo se ve un control: oculto (pestaña cerrada, desplegable plegado) o cuánto ha subido
    vista: function (w) { return vistas.get(w) || { oculto: false, dy: 0 }; },
    nota: function () {
      var hay = cfg.contenedores.length || Object.keys(cfg.aspectos || {}).length || notaInterfaz();
      return hay ? MARCA + '\n' + JSON.stringify(cfg) : null;
    },
    config: function () { return cfg; },      // aspectos.js guarda aquí cfg.aspectos
    guardar: function () { guardar(); },
    refrescar: function () { pintar(); actualizar(); },   // tras cambiar config() desde fuera (nuevos.js)
    añadir: function (tipo) {
      var e = this.extension(), ws = widgets();
      var abajo = Math.max(e.height, Math.max.apply(Math, ws.filter(function (w) { return notaInterfaz() !== w; })
        .map(function (w) { return w.y + w.height; })));
      cfg.contenedores.push(tipo === 'desplegable'
        ? { tipo: 'desplegable', x: 20, y: redondea(abajo + 50), width: 360, height: 200, abierto: true,
            pestañas: [{ titulo: 'Desplegable', controles: [] }] }
        : { tipo: 'pestañas', x: 20, y: redondea(abajo + 50), width: 360, height: 300, activa: 0,
            pestañas: [{ titulo: 'Pestaña 1', controles: [] }] });
      guardar(); pintar(); actualizar();
    },
    restablecer: function () {
      try { localStorage.removeItem(CLAVE); } catch (e) { }
      cfg = leer(); pintar(); actualizar();
    }
  };

  // --- Estilo ------------------------------------------------------------------------
  var estilo = document.createElement('style');
  estilo.textContent = [
    '.nlw-cont{position:absolute;box-sizing:border-box;background:var(--pro-panel);border:1px solid var(--pro-borde);',
    ' border-radius:calc(var(--pro-radio) + 2px);box-shadow:var(--pro-sombra)}',
    '.nlw-barra{display:flex;align-items:flex-end;gap:2px;height:' + BARRA + 'px;padding:0 8px;box-sizing:border-box;',
    ' border-bottom:1px solid var(--pro-borde)}',
    '.nlw-pest{position:relative;display:flex;align-items:center;gap:6px;border:0;background:none;padding:0 10px;height:' + (BARRA - 1) + 'px;',
    ' margin-bottom:-1px;font:600 12.5px var(--pro-letra);color:var(--pro-texto-3);cursor:pointer;border-bottom:2px solid transparent;',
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
    ' font:600 12.5px var(--pro-letra)}',
    '.nlw-pest.nlw-sobre{background:var(--pro-acento-suave);color:var(--pro-texto);border-radius:6px 6px 0 0}',
    // desplegables
    '.nlw-desp{transition:top .2s ease,height .2s ease}',
    '.netlogo-widget-container > .netlogo-widget{transition:translate .2s ease}',
    '.nlw-editando .nlw-desp,.nlw-editando .netlogo-widget-container > .netlogo-widget{transition:none}',
    '.nlw-dcab{display:flex;align-items:center;gap:8px;width:100%;height:' + BARRA + 'px;margin:0;padding:0 14px 0 12px;box-sizing:border-box;',
    ' border:0;border-bottom:1px solid var(--pro-borde);border-radius:calc(var(--pro-radio) + 1px) calc(var(--pro-radio) + 1px) 0 0;',
    ' background:none;font:600 13px var(--pro-letra);color:var(--pro-texto);text-align:left;justify-content:flex-start;cursor:pointer}',
    '.nlw-dcab:hover{background:var(--pro-hover)}',
    '.nlw-dcab svg{flex:none;color:var(--pro-texto-3);transition:transform .2s ease}',
    '.nlw-plegado .nlw-dcab svg{transform:rotate(-90deg)}',
    'html:not(.nlw-editando) .nlw-plegado .nlw-dcab{border-bottom-color:transparent;border-radius:calc(var(--pro-radio) + 1px)}',
    '.nlw-dcab-t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.nlw-estado{display:none;margin-left:auto;font-weight:500;font-size:11px;color:var(--pro-texto-3)}',
    '.nlw-editando .nlw-plegado .nlw-estado{display:inline}',
    '.nlw-dcab.nlw-sobre{background:var(--pro-acento-suave)}',
    '.nlw-desp .nlw-renombrar{margin:7px 8px}',
    // «Quitar marco», dentro de la cabecera (encima, lo taparía el desplegable de arriba)
    '.nlw-editando .nlw-desp .nlw-herr{top:8px;right:10px}',
    '.nlw-desp .nlw-herr button{box-shadow:none}',
    '.nlw-editando .nlw-dcab{padding-right:112px}'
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
      cfg = leer();
      pintar(); actualizar();
      // si NetLogo Web vuelve a pintar el contenedor y se lleva los marcos, se ponen otra vez
      new MutationObserver(function () {
        if (cfg.contenedores.length && !document.querySelector('.netlogo-widget-container > .nlw-cont')) { pintar(); }
      }).observe(document.querySelector('.netlogo-widget-container').parentNode, { childList: true, subtree: true });
      // al entrar o salir del modo edición, los desplegables plegados cambian (allí se ven desplegados)
      var antes = editando();
      new MutationObserver(function () {
        if (editando() !== antes) { antes = editando(); if (cfg.contenedores.some(desp)) { pintar(); actualizar(); } }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } else if (++intentos > 300) { clearInterval(t); }
  }, 100);
})();
