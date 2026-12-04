// El mundo con otra paleta: cambia los colores con los que NetLogo Web PINTA el mundo, sin tocar el
// modelo (para el modelo, una tortuga roja sigue siendo `red`; los informadores y la gráfica no cambian).
// Sustituye tres métodos del dibujante de la vista de NetLogo Web (7.0): el fondo (clearPatches),
// los patches (colorPatches) y cada tortuga (drawTurtle). Son métodos INTERNOS: si otra versión de
// NetLogo Web los cambia, el script no hace nada y el mundo se ve como siempre.
(function () {
  // color de NetLogo (número) → color nuevo [r, g, b]; los que no están, como siempre
  var PALETA = {
    0: [251, 248, 241],     // black → el papel del códice
    15: [176, 65, 46],      // red   → rojo teja
    105: [29, 58, 95],      // blue  → el azul del códice
    55: [74, 124, 89],      // green → verde musgo
    45: [214, 168, 52],     // yellow → ocre
    9.9: [43, 43, 43]       // white → tinta
  };
  function nuevoColor(c) {
    return (typeof c === 'number' && PALETA.hasOwnProperty(c)) ? PALETA[c] : c;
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
      var ctx = this.view.ctx, f = PALETA[0];
      ctx.fillStyle = 'rgb(' + f.join(',') + ')';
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

    v.repaint();
  });
})();
