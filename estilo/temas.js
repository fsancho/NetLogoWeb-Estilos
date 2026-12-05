// TEMAS: estilos guardados que se aplican de una vez a cualquier modelo. Un tema es lo de «Aspecto» del panel de
// editor.js (familia de controles, modo, acento, esquinas, letra, tamaño, densidad, sombras, colores propios,
// cabecera, botones, gráficas, bordes, versales y paleta del mundo) y, si se quiere, el logotipo de la cabecera.
// No lleva nada que dependa del modelo: ni la disposición, ni los contenedores, ni los ajustes de cada control.
// - Incluidos: los de INCLUIDOS (aquí abajo).
// - Míos: «Guardar el aspecto como tema…»; van en el navegador (localStorage nlw-temas), así que sirven para todos los
//   modelos que se abran en él. Cada uno se exporta a un .json y se importa de vuelta (el mismo formato que «Descargar
//   el estilo»: {tipo: 'nlw-estilo', v: 1, nombre, estilo, logo}).
// - Aplicar un tema SUSTITUYE el aspecto del modelo (y va al .nlogox como siempre); «Deshacer» vuelve al de antes.
// Va después de editor.js (usa nlwEditor.estilo, ponerEstilo, POR_DEFECTO, aviso, elegirFichero, repintarPanel).
(function () {
  var ALMACEN = 'nlw-temas';
  var INCLUIDOS = [
    { nombre: 'Profesional', ayuda: 'El de siempre: tarjetas blancas sobre gris claro, acento azul', estilo: {} },
    { nombre: 'Oscuro', ayuda: 'El profesional en oscuro', estilo: { modo: 'oscuro' } },
    { nombre: 'Minimal', ayuda: 'Plano, sin sombras ni versales, acento gris pizarra',
      estilo: { familia: 'plano', acento: '#475569', sombras: false, versales: false, graficas: 'lineas' } },
    { nombre: 'Aula', ayuda: 'Táctil y con letra grande, para la pizarra digital o una tableta',
      estilo: { familia: 'tactil', acento: '#7c3aed', radio: 12, tamano: 110, botones: 'relleno', grafs: { cruz: true, ultimo: true } } },
    { nombre: 'Pizarra', ayuda: 'Verde oscuro con acento tiza amarilla, táctil',
      estilo: { familia: 'tactil', modo: 'oscuro', fondo: '#1d302c', panel: '#26403a', texto: '#eef3ea', acento: '#f2c94c', radio: 12, sombras: false } },
    { nombre: 'Códice', ayuda: 'Como el libro: fondo blanco, Palatino, títulos en Playfair Display, su azul tinta y los colores de NetLogo en el mundo',
      estilo: { familia: 'plano', fondo: '#ffffff', panel: '#ffffff', texto: '#222222', acento: '#1d3a5f', parado: '#c4d5f2', activo: '#23395d', letra: 'codice', radio: 3,
        sombras: false, versales: false, paleta: 'netlogo', graficas: 'lineas' } },
    { nombre: 'Papel', ayuda: 'Papel claro, letra con serifa y azul; mundo con una paleta suave',
      estilo: { familia: 'plano', fondo: '#f6f1e7', panel: '#fffdf8', texto: '#2e2a24', acento: '#1f4e8c', letra: 'serif', radio: 3,
        sombras: false, paleta: 'codice', graficas: 'lineas' } },
    { nombre: 'Alto contraste', ayuda: 'Blanco y negro, letra grande, botones rellenos: para proyectar o leer con dificultad',
      estilo: { fondo: '#ffffff', panel: '#ffffff', texto: '#000000', acento: '#0033cc', tamano: 110,
        botones: 'relleno', sombras: false, versales: false, graficas: 'lineas', grafs: { ultimo: true } } },
    { nombre: 'NetLogo', ayuda: 'Como NetLogo de escritorio, con su paleta en el mundo',
      estilo: { familia: 'clasico', paleta: 'netlogo', radio: 3, sombras: false, versales: false, graficas: 'lineas' } },
    { nombre: 'Consola', ayuda: 'Oscuro y monoespaciado, acento verde fósforo',
      estilo: { familia: 'consola', acento: '#22c55e', graficas: 'lineas', grafs: { cruz: true, ultimo: true } } }
  ];
  var formulario = false, borrando = null, deshacer = null;
  var E = function () { return window.nlwEditor; };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function mios() { try { var l = JSON.parse(localStorage.getItem(ALMACEN)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function guardarMios(l) {
    try { localStorage.setItem(ALMACEN, JSON.stringify(l)); return true; }
    catch (e) { E().aviso('No hay sitio en el navegador para guardar el tema (¿un logotipo muy grande?).'); return false; }
  }
  function tema(id) { var p = String(id).split(':'); return p[0] === 'i' ? INCLUIDOS[+p[1]] : mios()[+p[1]]; }
  function logoActual() { var c = window.nlwContenedores && nlwContenedores.listo && nlwContenedores.listo() && nlwContenedores.config().cabecera; return (c && c.logo) || null; }

  // sin lo que vale lo de por defecto y con las claves ordenadas: para saber si el aspecto de ahora es un tema
  function normal(e) {
    var D = E().POR_DEFECTO, r = {};
    Object.keys(e || {}).sort().forEach(function (k) {
      if (!(k in D) || e[k] === D[k] || e[k] === '' || e[k] == null) { return; }
      var v = e[k];
      if (v && typeof v === 'object') {      // las opciones de las gráficas (grafs): también con las claves ordenadas
        var o = {}; Object.keys(v).sort().forEach(function (j) { o[j] = v[j]; }); v = o;
        if (!Object.keys(v).length) { return; }
      }
      r[k] = v;
    });
    return JSON.stringify(r);
  }

  // --- La muestra: fondo, una tarjeta, un botón con el acento, dos líneas de texto y un deslizador ------------
  function colores(e) {
    var f = e.familia || 'tarjetas', b;
    if (f === 'consola') { b = { fondo: '#0a0d12', panel: '#10151c', texto: '#d6dde6', borde: '#222b37' }; }
    else if (f === 'clasico') { b = { fondo: '#ffffff', panel: '#a8dcab', texto: '#000000', borde: '#5e9c62' }; }
    else if (e.modo === 'oscuro') { b = { fondo: '#0b0f17', panel: '#141a24', texto: '#e5e7eb', borde: '#232c3b' }; }
    else { b = { fondo: '#f3f4f6', panel: '#ffffff', texto: '#111827', borde: '#e2e5ea' }; }
    if (e.fondo) { b.fondo = e.fondo; }
    if (e.panel) { b.panel = e.panel; b.borde = 'color-mix(in srgb, ' + b.texto + ' 14%, ' + e.panel + ')'; }
    if (e.texto) { b.texto = e.texto; }
    b.acento = f === 'clasico' ? '#bcbcef' : (e.acento || '#2563eb');
    b.radio = Math.min(10, e.radio != null ? e.radio : 8) * 0.6;
    b.plano = f === 'plano';
    b.contorno = f === 'consola';
    return b;
  }
  function muestra(e) {
    var c = colores(e), r = c.radio.toFixed(1);
    var st = function (x) { return 'style="fill:' + x + '"'; };
    return '<svg viewBox="0 0 72 44" width="72" height="44" aria-hidden="true">' +
      '<rect width="72" height="44" rx="4" ' + st(c.fondo) + '/>' +
      (c.plano ? '<line x1="6" y1="38.5" x2="66" y2="38.5" style="stroke:' + c.borde + '"/>'
        : '<rect x="5.5" y="5.5" width="61" height="33" rx="' + r + '" style="fill:' + c.panel + ';stroke:' + c.borde + '"/>') +
      (c.contorno ? '<rect x="11.5" y="11.5" width="19" height="8" rx="1" style="fill:none;stroke:' + c.acento + '"/>'
        : '<rect x="11" y="11" width="20" height="9" rx="' + Math.min(4, c.radio).toFixed(1) + '" ' + st(c.acento) + '/>') +
      '<rect x="35" y="12" width="24" height="2.6" rx="1" ' + st(c.texto) + ' opacity=".85"/>' +
      '<rect x="35" y="17" width="15" height="2.2" rx="1" ' + st(c.texto) + ' opacity=".45"/>' +
      '<line x1="11" y1="30" x2="61" y2="30" stroke-width="2" style="stroke:' + c.texto + '" opacity=".18"/>' +
      '<line x1="11" y1="30" x2="38" y2="30" stroke-width="2" style="stroke:' + c.acento + '"/>' +
      '<circle cx="38" cy="30" r="3.2" ' + st(c.acento) + '/></svg>';
  }

  // --- La sección del panel ----------------------------------------------------------------------
  function seccion() {
    if (!E() || !E().estilo) { return ''; }
    var ahora = normal(E().estilo()), lista = mios(), logo = logoActual();
    var ficha = function (t, id, propia) {
      var si = normal(t.estilo) === ahora;
      return '<div class="nlw-tema' + (si ? ' si' : '') + '">' +
        '<button class="nlw-tema-b" data-accion="tema-poner" data-tema="' + id + '" data-tip="' + esc(t.nombre + ': ' + (t.ayuda || ('tema propio' + (t.logo ? ', con logotipo' : '')))) + '">' +
        muestra(t.estilo) + '<span>' + esc(t.nombre) + '</span></button>' +
        (propia ? (borrando === id
          ? '<button class="nlw-tema-borrar-si" data-accion="tema-borrar" data-tema="' + id + '">¿Borrar?</button>'
          : '<span class="nlw-tema-acc"><button data-accion="tema-exportar" data-tema="' + id + '" data-tip="Exportar (.json)">' + E().icono('descargar', 12) + '</button>' +
            '<button data-accion="tema-borrar" data-tema="' + id + '" data-tip="Borrar">×</button></span>') : '') +
        '</div>';
    };
    return '<div class="nlw-sec"><div class="nlw-titulo">Temas</div>' +
      '<div class="nlw-temas">' + INCLUIDOS.map(function (t, i) { return ficha(t, 'i:' + i, false); }).join('') + '</div>' +
      (lista.length ? '<div class="nlw-sub">Mis temas</div><div class="nlw-temas">' +
        lista.map(function (t, i) { return ficha(t, 'm:' + i, true); }).join('') + '</div>' : '') +
      (deshacer ? '<div class="nlw-tema-hecho">Aplicado «' + esc(deshacer.nombre) + '». <button data-accion="tema-deshacer">Deshacer</button></div>' : '') +
      (formulario
        ? '<div class="nlw-tema-form"><input class="nlw-tema-nombre" type="text" maxlength="40" placeholder="Nombre del tema" spellcheck="false">' +
          (logo ? '<label><input type="checkbox" class="nlw-tema-logo"> Con el logotipo de la cabecera</label>' : '') +
          '<div class="nlw-tema-botones"><button class="nlw-accion nlw-tema-guardar" data-accion="tema-guardar">Guardar</button>' +
          '<button class="nlw-accion" data-accion="tema-cancelar">Cancelar</button></div></div>'
        : '<div class="nlw-fila nlw-tema-fila"><button class="nlw-accion" data-accion="tema-nuevo">Guardar como tema…</button>' +
          E().botonIcono('cargar', 'Importar un tema (.json)…', { accion: 'tema-importar' }) + '</div>') +
      '<details class="nlw-como"><summary>Cómo se usa</summary><div class="nlw-ayuda">Un clic en un tema lo aplica a este ' +
      'modelo: sustituye su aspecto («Aspecto» y «Más opciones»), no la disposición ni los ajustes de cada control. ' +
      'Después se puede retocar. Los temas propios se guardan en este navegador y sirven para todos los modelos; ' +
      'para llevarlos a otro ordenador, expórtalos (.json). Un estilo descargado con «Descargar el estilo» también se ' +
      'puede importar como tema.</div></details></div>';
  }

  function accion(d) {
    var a = d.accion, t;
    if (a !== 'tema-borrar') { borrando = null; }
    if (a === 'tema-poner' && (t = tema(d.tema))) {
      var antes = { estilo: E().estilo(), nombre: t.nombre };
      E().ponerEstilo(t.estilo, t.logo);
      deshacer = normal(antes.estilo) === normal(t.estilo) ? null : antes;
    }
    else if (a === 'tema-deshacer' && deshacer) { E().ponerEstilo(deshacer.estilo); deshacer = null; }
    else if (a === 'tema-nuevo') { formulario = true; setTimeout(function () { var i = document.querySelector('.nlw-tema-nombre'); if (i) { i.focus(); } }, 30); }
    else if (a === 'tema-cancelar') { formulario = false; }
    else if (a === 'tema-guardar') { guardarNuevo(); }
    else if (a === 'tema-borrar') {
      if (borrando !== d.tema) { borrando = d.tema; return; }
      var l = mios(), n = +String(d.tema).split(':')[1], quitado = l.splice(n, 1)[0];
      borrando = null;
      if (quitado && guardarMios(l)) { E().aviso('Tema «' + quitado.nombre + '» borrado.'); }
    }
    else if (a === 'tema-exportar' && (t = tema(d.tema))) { exportar(t); }
    else if (a === 'tema-importar') {
      E().elegirFichero('.json,application/json', function (f) { f.text().then(function (x) { importar(x, f.name); }); });
    }
  }
  function guardarNuevo() {
    var i = document.querySelector('.nlw-tema-nombre'), nombre = i ? i.value.trim() : '';
    if (!nombre) { E().aviso('Ponle un nombre al tema.'); if (i) { i.focus(); } return; }
    var conLogo = document.querySelector('.nlw-tema-logo'), t = { nombre: nombre, estilo: E().estilo() };
    if (conLogo && conLogo.checked && logoActual()) { t.logo = logoActual(); }
    var l = mios(), j = l.findIndex(function (x) { return x.nombre === nombre; });
    if (j >= 0) { l[j] = t; } else { l.push(t); }
    if (guardarMios(l)) { formulario = false; E().aviso(j >= 0 ? 'Tema «' + nombre + '» actualizado.' : 'Tema «' + nombre + '» guardado.'); }
  }
  function exportar(t) {
    var datos = { tipo: 'nlw-estilo', v: 1, nombre: t.nombre, estilo: t.estilo };
    if (t.logo) { datos.logo = t.logo; }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
    a.download = 'tema-' + (t.nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'propio') + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function importar(texto, fichero) {
    var d;
    try { d = JSON.parse(texto); } catch (e) { d = null; }
    if (!d || d.tipo !== 'nlw-estilo' || typeof d.estilo !== 'object') { E().aviso('Ese fichero no es un tema ni un estilo de esta página.'); return; }
    var D = E().POR_DEFECTO, estilo = {};
    Object.keys(d.estilo).forEach(function (k) { if (k in D) { estilo[k] = d.estilo[k]; } });
    var nombre = String(d.nombre || fichero.replace(/\.json$/i, '').replace(/^tema-/, '')).slice(0, 40);
    var l = mios(), t = { nombre: nombre, estilo: estilo };
    if (d.logo) { t.logo = d.logo; }
    var j = l.findIndex(function (x) { return x.nombre === nombre; });
    if (j >= 0) { l[j] = t; } else { l.push(t); }
    if (guardarMios(l)) { E().aviso('Tema «' + nombre + '» importado: un clic en él lo aplica.'); E().repintarPanel(); }
  }
  // en el campo del nombre: Intro guarda, Esc cancela (editor.js no atiende teclas que vengan de un input)
  document.addEventListener('keydown', function (ev) {
    if (!ev.target.classList || !ev.target.classList.contains('nlw-tema-nombre')) { return; }
    if (ev.key === 'Enter') { ev.preventDefault(); guardarNuevo(); E().repintarPanel(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); formulario = false; E().repintarPanel(); }
  }, true);

  var estilo = document.createElement('style');
  estilo.textContent = [
    '.nlw-temas{display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:6px;margin-bottom:8px}',
    '.nlw-tema{position:relative}',
    '.nlw-tema-b{width:100%;display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 2px 4px;border:1px solid var(--pro-borde);',
    ' border-radius:8px;background:var(--pro-panel);color:var(--pro-texto-2);font:500 11px var(--pro-letra);cursor:pointer}',
    '.nlw-tema-b:hover{border-color:var(--pro-borde-fuerte)}',
    '.nlw-tema.si .nlw-tema-b{border-color:var(--pro-acento);box-shadow:0 0 0 2px var(--pro-acento-suave);color:var(--pro-texto)}',
    '.nlw-tema-b svg{width:100%;max-width:72px;height:auto;border-radius:4px;box-shadow:0 0 0 1px rgba(0,0,0,.06)}',
    '.nlw-tema-b svg,.nlw-tema-b span{pointer-events:none}',
    '.nlw-tema-b span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 3px;box-sizing:border-box}',
    '.nlw-tema-acc{position:absolute;top:3px;right:3px;display:none;gap:2px}',
    '.nlw-tema:hover .nlw-tema-acc,.nlw-tema:focus-within .nlw-tema-acc{display:flex}',
    '.nlw-tema-acc button{width:18px;height:18px;display:grid;place-items:center;padding:0;border:1px solid var(--pro-borde);border-radius:5px;',
    ' background:var(--pro-panel);color:var(--pro-texto-2);font:600 12px/1 var(--pro-letra);cursor:pointer}',
    '.nlw-tema-acc button:hover{color:var(--pro-acento);border-color:var(--pro-acento)}.nlw-tema-acc svg{pointer-events:none}',
    '.nlw-tema-borrar-si{position:absolute;top:3px;right:3px;padding:2px 6px;border:0;border-radius:5px;background:#dc2626;color:#fff;',
    ' font:600 10.5px var(--pro-letra);cursor:pointer}',
    '.nlw-tema-hecho{display:flex;align-items:center;gap:6px;margin:2px 0 8px;font-size:11.5px;color:var(--pro-texto-2)}',
    '.nlw-tema-hecho button{border:0;background:none;padding:0;color:var(--pro-acento);font:600 11.5px var(--pro-letra);cursor:pointer;text-decoration:underline}',
    '.nlw-tema-fila{gap:6px}.nlw-tema-fila .nlw-accion{margin-top:0;flex:1}',
    '.nlw-tema-form{display:flex;flex-direction:column;gap:6px;margin:4px 0 6px}',
    '.nlw-tema-nombre{padding:6px 8px;border:1px solid var(--pro-borde-fuerte);border-radius:7px;background:var(--pro-campo);color:var(--pro-texto);',
    ' font:13px var(--pro-letra)}',
    '.nlw-tema-nombre:focus{outline:2px solid var(--pro-acento);outline-offset:-1px}',
    '.nlw-tema-form label{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--pro-texto-2)}',
    '.nlw-tema-botones{display:flex;gap:6px}.nlw-tema-botones .nlw-accion{margin-top:0}',
    '.nlw-tema-guardar{background:var(--pro-acento) !important;border-color:var(--pro-acento) !important;color:#fff !important}'
  ].join('\n');
  document.head.appendChild(estilo);

  window.nlwTemas = { seccion: seccion, accion: accion, incluidos: INCLUIDOS, mios: mios, importar: importar };
})();
