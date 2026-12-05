// Aspectos alternativos para los controles NATIVOS de NetLogo: el mismo control con otra cara.
//   deslizador → «rueda» (dial) o «pasos» (− valor +)
//   selector   → «segmentado» (un botón por opción)
//   monitor    → «minigrafica» (valor + su historia) o «indicador» (semicírculo entre un mínimo y un máximo)
//   botón      → «icono» (redondo: reproducir/pausa si es «para siempre», reiniciar o paso)
// El control de NetLogo sigue en el modelo y es el que manda: se oculta, y una capa propia, en su sitio,
// lee su valor en cada fotograma y lo cambia con setGlobal (o pulsando el botón nativo). Por eso el modelo
// no cambia y NetLogo de escritorio ve los controles de siempre.
// La elección va en la configuración de contenedores.js (cfg.aspectos = {"slider:%-seco": {"tipo": "rueda"}})
// y, con ella, en la nota @interfaz del modelo. Se elige en modo edición: al pulsar un control, el panel de
// editor.js muestra «Control elegido».
// Orden: --js estilo/editor.js --js estilo/contenedores.js --js estilo/aspectos.js
(function () {
  var TIPOS = {
    slider: [['rueda', 'Rueda'], ['pasos', 'Pasos (− +)']],
    chooser: [['segmentado', 'Segmentado']],
    monitor: [['minigrafica', 'Mini-gráfica'], ['indicador', 'Indicador']],
    button: [['icono', 'Icono']]
  };
  var HISTORIA = 80;   // puntos de la mini-gráfica
  var capas = {};      // id del control → {tipo, el, w, ...}
  var hoja = document.createElement('style');
  document.head.appendChild(hoja);

  var widgets = function () { return session.widgetController.widgets(); };
  var clave = function (w) { return nlwEditor.clave(w); };
  var config = function () { return window.nlwContenedores ? nlwContenedores.config() : { aspectos: {} }; };
  var editando = function () { return document.documentElement.classList.contains('nlw-editando'); };
  function nativo(w) { return document.querySelector('.netlogo-widget-container > [id$="-' + w.id + '"].netlogo-widget:not(.nlw-aspecto)'); }
  function ponGlobal(w, v) {
    try { session.setGlobal(w.variable, v); } catch (e) { console.warn('aspectos.js', e); }
    w.currentValue = v;
  }
  function decimales(x) { var s = String(x); return s.indexOf('.') < 0 ? 0 : s.length - s.indexOf('.') - 1; }
  function formato(v, dec) {
    if (typeof v !== 'number') { return v == null ? '' : String(v); }
    return dec == null ? String(Number(v.toFixed(6))) : String(Number(v.toFixed(dec)));
  }
  function ajusta(w, v) {        // al paso del deslizador y entre sus límites
    var min = w.minValue, max = w.maxValue, paso = w.stepValue || 1;
    v = min + Math.round((v - min) / paso) * paso;
    return Number(Math.min(max, Math.max(min, v)).toFixed(10));
  }
  function arco(cx, cy, r, a0, a1) {   // ángulos en grados, sentido de las agujas del reloj
    var p = function (a) { a = a * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); };
    if (a1 - a0 < 0.01) { a1 = a0 + 0.01; }
    return 'M' + p(a0) + ' A' + r + ' ' + r + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p(a1);
  }
  function rotulo(w) { return w.display || w.variable || ''; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ticks() {    // null si aún no hay reset-ticks (tickCount() es un método del ticker de Tortoise)
    try { var t = world.ticker; return t.ticksAreStarted() ? t.tickCount() : null; } catch (e) { return null; }
  }

  // --- Cada aspecto: crear(capa) pinta lo fijo; actualizar(capa) lo que cambia -------------
  var ASPECTOS = {
    rueda: {
      crear: function (c) {
        c.el.innerHTML = '<svg class="nlw-dial" viewBox="0 0 100 100"><path class="nlw-dial-pista"/><path class="nlw-dial-valor"/>' +
          '<circle class="nlw-dial-punto" r="5"/></svg><div class="nlw-texto"><span class="nlw-rot"></span><span class="nlw-val"></span></div>';
        c.el.tabIndex = 0;
        c.el.querySelector('.nlw-dial-pista').setAttribute('d', arco(50, 50, 38, 135, 405));
        var inicio = null;
        c.el.addEventListener('pointerdown', function (ev) {
          if (editando()) { return; }
          inicio = { y: ev.clientY, v: c.w.currentValue }; c.el.setPointerCapture(ev.pointerId); ev.preventDefault();
        });
        c.el.addEventListener('pointermove', function (ev) {
          if (!inicio) { return; }
          var w = c.w, rango = w.maxValue - w.minValue;
          ponGlobal(w, ajusta(w, inicio.v + (inicio.y - ev.clientY) / 160 * rango));
        });
        c.el.addEventListener('pointerup', function () { inicio = null; });
        c.el.addEventListener('wheel', function (ev) {
          if (editando()) { return; }
          ev.preventDefault();
          ponGlobal(c.w, ajusta(c.w, c.w.currentValue + (ev.deltaY < 0 ? 1 : -1) * (c.w.stepValue || 1)));
        }, { passive: false });
        c.el.addEventListener('keydown', function (ev) {
          var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[ev.key];
          if (!d || editando()) { return; }
          ev.preventDefault();
          ponGlobal(c.w, ajusta(c.w, c.w.currentValue + d * (c.w.stepValue || 1) * (ev.shiftKey ? 10 : 1)));
        });
        c.el.addEventListener('dblclick', function () { if (!editando()) { ponGlobal(c.w, ajusta(c.w, +c.w.default)); } });
        c.el.title = 'Arrastra arriba/abajo, rueda del ratón o flechas. Doble clic: valor inicial.';
      },
      actualizar: function (c) {
        var w = c.w, v = w.currentValue, f = (v - w.minValue) / ((w.maxValue - w.minValue) || 1);
        var a = 135 + 270 * Math.max(0, Math.min(1, f));
        c.el.querySelector('.nlw-dial-valor').setAttribute('d', arco(50, 50, 38, 135, a));
        var r = a * Math.PI / 180;
        c.el.querySelector('.nlw-dial-punto').setAttribute('cx', (50 + 38 * Math.cos(r)).toFixed(2));
        c.el.querySelector('.nlw-dial-punto').setAttribute('cy', (50 + 38 * Math.sin(r)).toFixed(2));
        c.el.querySelector('.nlw-rot').textContent = rotulo(w);
        c.el.querySelector('.nlw-val').textContent = formato(v, decimales(w.stepValue)) + (w.units ? ' ' + w.units : '');
        c.el.classList.toggle('nlw-alto', w.height > w.width * 0.7);
      }
    },
    pasos: {
      crear: function (c) {
        c.el.innerHTML = '<span class="nlw-rot"></span><div class="nlw-pasos"><button data-d="-1" aria-label="menos">−</button>' +
          '<span class="nlw-val"></span><button data-d="1" aria-label="más">+</button></div>';
        var repetir = null;
        var paso = function (d) { ponGlobal(c.w, ajusta(c.w, c.w.currentValue + d * (c.w.stepValue || 1))); };
        c.el.addEventListener('pointerdown', function (ev) {
          var b = ev.target.closest('button');
          if (!b || editando()) { return; }
          var d = +b.dataset.d;
          paso(d);
          repetir = setTimeout(function rep() { paso(d); repetir = setTimeout(rep, 70); }, 400);   // mantener pulsado
        });
        ['pointerup', 'pointerleave'].forEach(function (t) { c.el.addEventListener(t, function () { clearTimeout(repetir); }); });
        // un clic en el número: escribirlo
        var val = c.el.querySelector('.nlw-val');
        val.title = 'Clic: escribir el valor';
        val.addEventListener('click', function () {
          if (editando() || val.querySelector('input')) { return; }
          var w = c.w, ent = document.createElement('input');
          ent.type = 'number'; ent.className = 'nlw-pasos-ent';
          ent.min = w.minimum; ent.max = w.maximum; ent.step = w.stepValue || 1; ent.value = w.currentValue;
          val.textContent = ''; val.appendChild(ent); ent.focus(); ent.select();
          var hecho = false;
          var fin = function (poner) {
            if (hecho) { return; }
            hecho = true;
            var v = parseFloat(String(ent.value).replace(',', '.'));
            ent.remove();
            if (poner && isFinite(v)) { ponGlobal(w, ajusta(w, v)); }
            ASPECTOS.pasos.actualizar(c);
          };
          ent.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter') { ev.preventDefault(); fin(true); }
            else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fin(false); }
          });
          ent.addEventListener('blur', function () { fin(true); });
        });
      },
      actualizar: function (c) {
        var w = c.w;
        c.el.querySelector('.nlw-rot').textContent = rotulo(w);
        var val = c.el.querySelector('.nlw-val');
        if (!val.querySelector('input')) { val.textContent = formato(w.currentValue, decimales(w.stepValue)) + (w.units ? ' ' + w.units : ''); }
      }
    },
    segmentado: {
      crear: function (c) {
        c.el.addEventListener('click', function (ev) {
          var b = ev.target.closest('button');
          if (!b || editando()) { return; }
          var i = +b.dataset.i, w = c.w;
          w.currentChoice = i;
          ponGlobal(w, w.choices[i]);
        });
      },
      actualizar: function (c) {
        var w = c.w, firma = JSON.stringify(w.choices);
        if (c.firma !== firma) {
          c.firma = firma;
          c.el.innerHTML = '<span class="nlw-rot">' + esc(rotulo(w)) + '</span><div class="nlw-seg-ops">' + w.choices.map(function (o, i) {
            return '<button data-i="' + i + '">' + esc(typeof o === 'string' ? o : JSON.stringify(o)) + '</button>';
          }).join('') + '</div>';
        }
        c.el.querySelectorAll('.nlw-seg-ops button').forEach(function (b, i) { b.classList.toggle('si', i === w.currentChoice); });
      }
    },
    minigrafica: {
      crear: function (c) {
        c.historia = []; c.ultimoTick = null;
        c.el.innerHTML = '<div class="nlw-mg-cab"><span class="nlw-rot"></span><span class="nlw-val"></span></div>' +
          '<svg class="nlw-mg" preserveAspectRatio="none"><path class="nlw-mg-area"/><path class="nlw-mg-linea"/></svg>';
      },
      actualizar: function (c) {
        var w = c.w, v = w.currentValue, t = ticks();
        if (t !== null && c.ultimoTick !== null && t < c.ultimoTick) { c.historia = []; }   // reset-ticks
        if (typeof v === 'number' && (t === null ? c.historia[c.historia.length - 1] !== v : t !== c.ultimoTick)) {
          c.historia.push(v);
          if (c.historia.length > HISTORIA) { c.historia.shift(); }
        }
        c.ultimoTick = t;
        c.el.querySelector('.nlw-rot').textContent = rotulo(w);
        c.el.querySelector('.nlw-val').textContent = formato(v, w.precision);
        var svg = c.el.querySelector('.nlw-mg'), an = svg.clientWidth, al = svg.clientHeight, h = c.historia;
        if (!an || !al || h.length < 2) { c.el.querySelector('.nlw-mg-linea').setAttribute('d', ''); c.el.querySelector('.nlw-mg-area').setAttribute('d', ''); return; }
        var lo = Math.min.apply(Math, h), hi = Math.max.apply(Math, h);
        if (hi === lo) { hi = lo + 1; }
        var pts = h.map(function (y, i) { return [(i / (HISTORIA - 1)) * an, al - 2 - (y - lo) / (hi - lo) * (al - 4)]; });
        var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
        c.el.querySelector('.nlw-mg-linea').setAttribute('d', d);
        c.el.querySelector('.nlw-mg-area').setAttribute('d', d + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + al + ' L0 ' + al + ' Z');
      }
    },
    indicador: {
      crear: function (c) {
        c.el.innerHTML = '<span class="nlw-rot"></span><svg class="nlw-ind" viewBox="0 0 100 58"><path class="nlw-dial-pista"/>' +
          '<path class="nlw-dial-valor"/></svg><span class="nlw-val"></span><span class="nlw-ind-lim"><span></span><span></span></span>';
        c.el.querySelector('.nlw-dial-pista').setAttribute('d', arco(50, 52, 42, 180, 360));
        c.maxVisto = 0;
      },
      actualizar: function (c) {
        var w = c.w, v = w.currentValue, o = c.opciones || {};
        var min = o.min != null ? +o.min : 0;
        if (typeof v === 'number') { c.maxVisto = Math.max(c.maxVisto, v); }
        var max = o.max != null ? +o.max : (/%/.test(rotulo(w)) ? 100 : Math.max(10, Math.ceil(c.maxVisto * 1.2 / 10) * 10));
        var f = typeof v === 'number' ? Math.max(0, Math.min(1, (v - min) / ((max - min) || 1))) : 0;
        c.el.querySelector('.nlw-dial-valor').setAttribute('d', arco(50, 52, 42, 180, 180 + 180 * f));
        c.el.querySelector('.nlw-rot').textContent = rotulo(w);
        c.el.querySelector('.nlw-val').textContent = formato(v, w.precision);
        var lim = c.el.querySelectorAll('.nlw-ind-lim span');
        lim[0].textContent = formato(min); lim[1].textContent = formato(max);
      }
    },
    icono: {
      crear: function (c) {
        c.el.innerHTML = '<button class="nlw-ico-b"></button><span class="nlw-rot"></span>';
        c.el.addEventListener('click', function (ev) {
          if (editando() || !ev.target.closest('.nlw-ico-b')) { return; }
          var n = nativo(c.w);
          if (!n || n.classList.contains('netlogo-disabled')) { return; }
          if (c.w.forever) { n.querySelector('input').click(); } else { n.click(); }
        });
      },
      actualizar: function (c) {
        var w = c.w, n = nativo(w), activo = !!(n && n.classList.contains('netlogo-active')),
          inactivo = !!(n && n.classList.contains('netlogo-disabled'));
        var icono = w.forever ? (activo ? 'pausa' : 'play') :
          (/prepara|setup|reset|inicia|ca\b|clear/i.test((w.display || '') + ' ' + (w.source || '')) ? 'reiniciar' : 'paso');
        if (c.icono !== icono) {
          c.icono = icono;
          c.el.querySelector('.nlw-ico-b').innerHTML = {
            play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
            pausa: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
            paso: '<svg viewBox="0 0 24 24"><path d="M6 5.5v13l9-6.5z"/><path d="M16 5h2.5v14H16z"/></svg>',
            reiniciar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>'
          }[icono];
        }
        c.el.classList.toggle('nlw-estrecho', w.width < 140);
        c.el.classList.toggle('nlw-activo', activo);
        c.el.classList.toggle('nlw-inactivo', inactivo);
        c.el.querySelector('.nlw-rot').textContent = rotulo(w);
        c.el.querySelector('.nlw-ico-b').setAttribute('aria-label', rotulo(w));
        c.el.title = rotulo(w);
      }
    }
  };

  // --- Bucle: que las capas coincidan con la configuración, en su sitio y al día ----------------
  function sincronizar() {
    var lienzo = document.querySelector('.netlogo-widget-container');
    var asp = config().aspectos || {};
    var quiero = {};
    widgets().forEach(function (w) {
      var a = asp[clave(w)];
      if (a && ASPECTOS[a.tipo] && (TIPOS[w.type] || []).some(function (t) { return t[0] === a.tipo; })) { quiero[w.id] = [w, a]; }
    });
    Object.keys(capas).forEach(function (id) {
      if (!quiero[id] || quiero[id][1].tipo !== capas[id].tipo) { capas[id].el.remove(); delete capas[id]; }
    });
    var ocultos = [];
    Object.keys(quiero).forEach(function (id) {
      var w = quiero[id][0], a = quiero[id][1], c = capas[id];
      if (!c) {
        var el = document.createElement('div');
        el.className = 'netlogo-widget nlw-aspecto nlw-a-' + a.tipo;
        el.id = 'nlw-aspecto-' + w.id;
        el.dataset.widget = w.id;
        c = capas[id] = { tipo: a.tipo, el: el, w: w };
        ASPECTOS[a.tipo].crear(c);
      }
      c.w = w; c.opciones = a;
      if (lienzo && c.el.parentNode !== lienzo) { lienzo.appendChild(c.el); }
      c.el.style.cssText = 'position:absolute;left:' + w.x + 'px;top:' + w.y + 'px;width:' + w.width + 'px;height:' + w.height + 'px';
      ASPECTOS[a.tipo].actualizar(c);
      var n = nativo(w);
      if (n) { ocultos.push('#' + CSS.escape(n.id)); }
    });
    var css = ocultos.length ? ocultos.join(',') + '{display:none !important}' : '';
    if (hoja.textContent !== css) { hoja.textContent = css; }
  }
  function bucle() {
    try { if (window.session && session.widgetController && window.nlwEditor) { sincronizar(); } }
    catch (e) { console.warn('aspectos.js', e); }
    requestAnimationFrame(bucle);
  }

  // --- Lo que usa editor.js ---------------------------------------------------------------------
  window.nlwAspectos = {
    opciones: function (w) { return TIPOS[w.type] || []; },
    de: function (w) { var a = (config().aspectos || {})[clave(w)]; return a || null; },
    poner: function (w, tipo, extra) {
      var cfg = config();
      cfg.aspectos = cfg.aspectos || {};
      if (!tipo) { delete cfg.aspectos[clave(w)]; }
      else { cfg.aspectos[clave(w)] = Object.assign({ tipo: tipo }, extra || {}); }
      if (window.nlwContenedores) { nlwContenedores.guardar(); }
    }
  };

  // --- Estilo -----------------------------------------------------------------------------------
  var estilo = document.createElement('style');
  estilo.textContent = [
    '.nlw-aspecto{box-sizing:border-box;background:var(--pro-panel);border:1px solid var(--pro-borde);border-radius:var(--pro-radio);',
    ' box-shadow:var(--pro-sombra);font-family:var(--pro-letra);color:var(--pro-texto);user-select:none;overflow:hidden}',
    '.nlw-aspecto .nlw-rot{font-size:calc(11px * var(--pro-escala, 1));font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--pro-texto-2);',
    ' white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.nlw-aspecto .nlw-val{font-weight:600;font-variant-numeric:tabular-nums;color:var(--pro-texto)}',
    // rueda
    '.nlw-a-rueda{display:flex;align-items:center;gap:calc(10px * var(--pro-densidad, 1));padding:calc(4px * var(--pro-densidad, 1)) calc(12px * var(--pro-densidad, 1)) calc(4px * var(--pro-densidad, 1)) calc(6px * var(--pro-densidad, 1));cursor:ns-resize;outline:none}',
    '.nlw-a-rueda:focus-visible{box-shadow:0 0 0 3px var(--pro-foco)}',
    '.nlw-dial{height:100%;aspect-ratio:1;flex:none}',
    '.nlw-dial-pista{fill:none;stroke:var(--pro-pista);stroke-width:9;stroke-linecap:round}',
    '.nlw-dial-valor{fill:none;stroke:var(--pro-acento);stroke-width:9;stroke-linecap:round}',
    '.nlw-dial-punto{fill:var(--pro-panel);stroke:var(--pro-acento);stroke-width:3}',
    '.nlw-a-rueda .nlw-texto{display:flex;flex-direction:column;min-width:0}',
    '.nlw-a-rueda .nlw-val{font-size:calc(18px * var(--pro-escala, 1));line-height:1.2}',
    '.nlw-a-rueda.nlw-alto{flex-direction:column;justify-content:center;gap:calc(2px * var(--pro-densidad, 1));padding:calc(8px * var(--pro-densidad, 1))}',
    '.nlw-a-rueda.nlw-alto .nlw-dial{height:auto;width:min(100%,120px);flex:1 1 auto;min-height:0}',
    '.nlw-a-rueda.nlw-alto .nlw-texto{align-items:center}',
    // pasos
    '.nlw-a-pasos{display:flex;align-items:center;justify-content:space-between;gap:calc(8px * var(--pro-densidad, 1));padding:calc(6px * var(--pro-densidad, 1)) calc(10px * var(--pro-densidad, 1)) calc(6px * var(--pro-densidad, 1)) calc(12px * var(--pro-densidad, 1))}',
    '.nlw-pasos{display:flex;align-items:center;gap:2px;background:var(--pro-campo-2);border-radius:8px;padding:2px}',
    '.nlw-pasos button{width:28px;height:28px;border:0;border-radius:6px;background:var(--pro-panel);color:var(--pro-texto);',
    ' font:600 calc(16px * var(--pro-escala, 1))/1 var(--pro-letra);cursor:pointer;box-shadow:0 1px 2px rgba(16,24,40,.12)}',
    '.nlw-pasos button:hover{color:var(--pro-acento)}',
    '.nlw-pasos button:active{background:var(--pro-acento-suave)}',
    '.nlw-pasos .nlw-val{min-width:52px;text-align:center;font-size:calc(15px * var(--pro-escala, 1));cursor:text}',
    '.nlw-pasos-ent{width:52px;box-sizing:border-box;border:1px solid var(--pro-acento);border-radius:4px;background:var(--pro-panel);',
    ' color:var(--pro-texto);font:inherit;text-align:center;padding:1px 2px;-moz-appearance:textfield}',
    '.nlw-pasos-ent::-webkit-inner-spin-button,.nlw-pasos-ent::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}',
    // segmentado
    '.nlw-a-segmentado{display:flex;flex-direction:column;justify-content:center;gap:calc(4px * var(--pro-densidad, 1));padding:calc(4px * var(--pro-densidad, 1)) calc(10px * var(--pro-densidad, 1))}',
    '.nlw-seg-ops{display:flex;background:var(--pro-campo-2);border-radius:8px;padding:2px;gap:2px}',
    '.nlw-seg-ops button{flex:1;min-width:0;height:24px;border:0;border-radius:6px;background:none;color:var(--pro-texto-2);',
    ' font:500 calc(12px * var(--pro-escala, 1)) var(--pro-letra);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px}',
    '.nlw-seg-ops button:hover{color:var(--pro-texto)}',
    '.nlw-seg-ops button.si{background:var(--pro-panel);color:var(--pro-texto);font-weight:600;box-shadow:0 1px 2px rgba(16,24,40,.14)}',
    // mini-gráfica
    '.nlw-a-minigrafica{display:flex;flex-direction:column;padding:calc(7px * var(--pro-densidad, 1)) calc(10px * var(--pro-densidad, 1)) 0}',
    '.nlw-mg-cab{display:flex;flex-direction:column;gap:1px}',
    '.nlw-a-minigrafica .nlw-val{font-size:calc(18px * var(--pro-escala, 1));line-height:1.2}',
    '.nlw-mg{flex:1;min-height:0;width:calc(100% + 20px);margin:2px -10px 0;display:block}',
    '.nlw-mg-linea{fill:none;stroke:var(--pro-acento);stroke-width:1.8;stroke-linejoin:round;vector-effect:non-scaling-stroke}',
    '.nlw-mg-area{fill:var(--pro-acento);opacity:.12;stroke:none}',
    // indicador
    '.nlw-a-indicador{display:flex;flex-direction:column;align-items:center;padding:calc(6px * var(--pro-densidad, 1)) calc(10px * var(--pro-densidad, 1)) calc(6px * var(--pro-densidad, 1));position:relative}',
    '.nlw-a-indicador .nlw-rot{align-self:flex-start}',
    '.nlw-ind{flex:1;min-height:0;width:100%}',
    '.nlw-ind .nlw-dial-pista,.nlw-ind .nlw-dial-valor{stroke-width:10}',
    '.nlw-a-indicador .nlw-val{font-size:calc(18px * var(--pro-escala, 1));margin-top:-26px;line-height:1.2}',
    '.nlw-ind-lim{display:flex;justify-content:space-between;width:100%;font-size:calc(10px * var(--pro-escala, 1));color:var(--pro-texto-3);font-variant-numeric:tabular-nums}',
    // icono
    '.nlw-a-icono{display:flex;align-items:center;gap:calc(10px * var(--pro-densidad, 1));padding:0 calc(12px * var(--pro-densidad, 1)) 0 calc(6px * var(--pro-densidad, 1))}',
    '.nlw-ico-b{flex:none;height:calc(100% - 10px);max-height:44px;aspect-ratio:1;border-radius:50%;border:1px solid var(--pro-borde-fuerte);',
    ' background:var(--pro-panel);color:var(--pro-texto);display:grid;place-items:center;cursor:pointer;padding:0;transition:background .12s,color .12s}',
    '.nlw-ico-b svg{width:52%;height:52%;fill:currentColor}',
    '.nlw-ico-b svg[fill=none]{fill:none}',
    // estrecho (menos de 140 px): todo más junto
    '.nlw-a-icono.nlw-estrecho{gap:calc(6px * var(--pro-densidad, 1));padding:0 calc(6px * var(--pro-densidad, 1)) 0 calc(4px * var(--pro-densidad, 1))}',
    '.nlw-a-icono.nlw-estrecho .nlw-rot{font-size:calc(12px * var(--pro-escala, 1))}',
    '.nlw-ico-b:hover{border-color:var(--pro-acento);color:var(--pro-acento)}',
    '.nlw-a-icono .nlw-rot{text-transform:none;letter-spacing:0;font-size:calc(13px * var(--pro-escala, 1));color:var(--pro-texto)}',
    '.nlw-a-icono.nlw-activo .nlw-ico-b{background:var(--pro-activo);border-color:var(--pro-activo);color:#fff;box-shadow:0 0 0 3px rgba(220,38,38,.18)}',
    '.nlw-a-icono:not(.nlw-activo) .nlw-ico-b:has(path[d^="M8 5.5"]){background:var(--pro-acento);border-color:var(--pro-acento);color:#fff}',
    '.nlw-a-icono.nlw-inactivo{opacity:.5}',
    '.nlw-a-icono.nlw-inactivo .nlw-ico-b{cursor:default}'
  ].join('\n');
  document.head.appendChild(estilo);

  requestAnimationFrame(bucle);
})();
