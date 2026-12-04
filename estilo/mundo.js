// El mundo con otra paleta: cambia los colores con los que NetLogo Web PINTA el mundo, sin tocar el
// modelo (para el modelo, una tortuga roja sigue siendo `red`; los informadores no cambian).
// Sustituye tres métodos del dibujante de la vista de NetLogo Web (7.0): el fondo (clearPatches),
// los patches (colorPatches) y cada tortuga (drawTurtle). Son métodos INTERNOS: si otra versión de
// NetLogo Web los cambia, el script no hace nada y el mundo se ve como siempre.
//
// La paleta la puede poner un tema ANTES de este script (window.PALETA_MUNDO, p. ej. tema-pro.js);
// si no hay ninguna, la del códice. Claves: colores BASE de NetLogo (0 negro, 9.9 blanco, 5 gris,
// 15 rojo, 25 naranja… 135 rosa); valores [r, g, b].
// Los matices de cada familia también cambian: en NetLogo, `red - 2` es un rojo más oscuro (hacia el
// negro) y `red + 2`, más claro (hacia el blanco); aquí, hacia el negro y el blanco DE LA PALETA.
// Así, en el códice, una brasa que se apaga se funde con el papel, igual que en NetLogo con el negro.
(function () {
  var PALETA = window.PALETA_MUNDO || {
    0: [251, 248, 241],     // black → el papel del códice
    15: [176, 65, 46],      // red   → rojo teja
    105: [29, 58, 95],      // blue  → el azul del códice
    55: [74, 124, 89],      // green → verde musgo
    45: [214, 168, 52],     // yellow → ocre
    9.9: [43, 43, 43]       // white → tinta
  };
  window.PALETA_MUNDO = PALETA;   // graficas.js la usa para los lápices

  var NEGRO = PALETA[0] || [0, 0, 0], BLANCO = PALETA[9.9] || [255, 255, 255];
  var vista = null, cache = {};
  // Para cambiar la paleta con la página abierta (editor.js): estiloMundo.paleta({...}); {} = la de NetLogo
  window.estiloMundo = {
    paleta: function (nueva) {
      PALETA = nueva || {}; window.PALETA_MUNDO = PALETA;
      NEGRO = PALETA[0] || [0, 0, 0]; BLANCO = PALETA[9.9] || [255, 255, 255];
      cache = {};
      if (vista) { vista.repaint(); }
      if (window.estiloGraficas) { window.estiloGraficas.recolorear(); }
    }
  };
  function mezcla(a, b, t) {
    return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); });
  }
  // color de NetLogo (número) → [r, g, b] de la paleta, o el mismo número si su familia no está
  function nuevoColor(c) {
    if (typeof c !== 'number' || c < 0 || c >= 140) { return c; }
    if (cache.hasOwnProperty(c)) { return cache[c]; }
    var r = c;
    if (PALETA.hasOwnProperty(c)) { r = PALETA[c]; }
    else {
      var base = Math.floor(c / 10) * 10 + 5, d = c - base;    // d en [-5, 5)
      if (PALETA.hasOwnProperty(base)) {
        r = d < 0 ? mezcla(PALETA[base], NEGRO, -d / 5) : mezcla(PALETA[base], BLANCO, d / 5);
      } else if (base === 5 && (PALETA[0] || PALETA[9.9])) {
        r = mezcla(NEGRO, BLANCO, c / 9.9);                     // los grises, entre el negro y el blanco
      }
    }
    cache[c] = r;
    return r;
  }

  function cuandoHayaVista(hacer) {
    var intentos = 0;
    var t = setInterval(function () {
      var v = window.session && session.widgetController && session.widgetController.viewController;
      if (v && v.patchDrawer && v.turtleDrawer) { clearInterval(t); hacer(v); }
      else if (++intentos > 200) { clearInterval(t); }
    }, 100);
  }

  cuandoHayaVista(function (v) {
    var P = Object.getPrototypeOf(v.patchDrawer), T = Object.getPrototypeOf(v.turtleDrawer);
    if (!P.clearPatches || !P.colorPatches || !T.drawTurtle) { console.warn('mundo.js: otra versión de NetLogo Web; sin cambios'); return; }
    var modeloColor = tortoise_require('engine/core/colormodel');
    var aRGB = function (c) { return modeloColor.colorToRGB(c); };   // usa `this`: como método

    P.clearPatches = function () {
      var ctx = this.view.ctx;
      ctx.fillStyle = 'rgb(' + NEGRO.join(',') + ')';
      ctx.fillRect(0, 0, this.view.canvas.width, this.view.canvas.height);
    };

    P.colorPatches = function (patches) {
      var ancho = this.view.worldWidth, alto = this.view.worldHeight;
      this.scratchCanvas.width = ancho; this.scratchCanvas.height = alto;
      var img = this.scratchCtx.createImageData(ancho, alto);
      for (var i = 0; i < ancho * alto; i++) {
        var p = patches[i];
        if (p == null) { continue; }
        var c = nuevoColor(p.pcolor), rgb = Array.isArray(c) ? c : aRGB(c);
        img.data[4 * i] = rgb[0]; img.data[4 * i + 1] = rgb[1]; img.data[4 * i + 2] = rgb[2]; img.data[4 * i + 3] = 255;
      }
      this.scratchCtx.putImageData(img, 0, 0);
      this.view.ctx.imageSmoothingEnabled = false;
      this.view.ctx.drawImage(this.scratchCanvas, 0, 0, this.view.canvas.width, this.view.canvas.height);
    };

    var dibujaTortuga = T.drawTurtle;
    T.drawTurtle = function (tortuga) {
      var c = nuevoColor(tortuga.color);
      var args = Array.prototype.slice.call(arguments);
      if (c !== tortuga.color) { args[0] = Object.assign({}, tortuga, { color: c }); }
      return dibujaTortuga.apply(this, args);
    };

    vista = v;
    v.repaint();
  });
})();
