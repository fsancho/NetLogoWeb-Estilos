(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  document.querySelector('[data-cajon=info]').click(); await s(400);
  document.querySelector('.nlw-boton').click(); await s(400);
  document.querySelector('.nlw-cajon-editar').click(); await s(400);
  const cm = document.querySelector('.nlw-info-editor .CodeMirror').CodeMirror;
  const P = (l, c) => CodeMirror.Pos(l, c);
  const btn = k => document.querySelector('.nlw-md-barra [data-md=' + k + ']');
  const pulsa = k => btn(k).click();
  const caso = (nombre, texto, sel, acciones) => {
    cm.setValue(texto);
    if (sel) { cm.setSelection(P(sel[0], sel[1]), P(sel[2], sel[3])); }
    acciones.forEach(pulsa);
    out[nombre] = JSON.stringify(cm.getValue()) + ' sel=' + JSON.stringify(cm.getSelection());
  };
  out.botones = document.querySelectorAll('.nlw-md-barra [data-md]').length;
  out.modo = cm.getOption('mode');
  caso('negritaPalabra', 'Cada arbol arde', [0, 7, 0, 7], ['negrita']);
  caso('negritaQuitar', 'Cada **arbol** arde', [0, 9, 0, 9], ['negrita']);
  caso('negritaEspacio', 'Cada arbol arde', [0, 5, 0, 11], ['negrita']);
  caso('cursivaYNegrita', 'Cada arbol arde', [0, 5, 0, 10], ['negrita', 'cursiva']);
  caso('codigoVacio', 'x ', [0, 2, 0, 2], ['codigo']);
  caso('listaSinBlancos', 'Texto\nuno\ndos\nsigue', [1, 0, 2, 3], ['lista']);
  caso('listaQuitar', '- uno\n- dos', [0, 0, 1, 5], ['lista']);
  caso('numerada', 'uno\ndos\ntres', [0, 0, 2, 4], ['num']);
  caso('deListaANum', '- uno\n- dos', [0, 0, 1, 5], ['num']);
  caso('tituloCambia', '## Hola', [0, 3, 0, 3], ['h1']);
  caso('tituloQuita', '# Hola', [0, 3, 0, 3], ['h1']);
  caso('cita', 'Antes\ncita\nDespues', [1, 2, 1, 2], ['cita']);
  caso('bloque', 'Texto\nx = 1\ny = 2', [1, 0, 2, 5], ['bloque']);
  caso('enlaceTexto', 'Ver NetLogo hoy', [0, 4, 0, 11], ['enlace']);
  caso('enlaceUrl', 'Ver https://a.es hoy', [0, 4, 0, 16], ['enlace']);
  caso('imagen', '', null, ['imagen']);
  caso('linea', 'Parrafo\nOtro', [0, 3, 0, 3], ['linea']);
  // Intro en una lista
  cm.setValue('- uno'); cm.setCursor(P(0, 5)); cm.execCommand('newlineAndIndent');
  const enter = () => { const km = cm.getOption('extraKeys'); km.Enter(cm); };
  cm.setValue('- uno'); cm.setCursor(P(0, 5)); enter(); cm.replaceSelection('dos'); enter(); enter();
  out.introLista = JSON.stringify(cm.getValue());
  cm.setValue('3. tres'); cm.setCursor(P(0, 7)); enter();
  out.introNum = JSON.stringify(cm.getValue());
  // deshacer
  cm.setValue('abc'); cm.clearHistory(); cm.setSelection(P(0, 0), P(0, 3)); pulsa('negrita');
  out.antesDeshacer = cm.getValue(); pulsa('deshacer'); out.deshecho = cm.getValue();
  out.rehacerActivo = !btn('rehacer').disabled;
  // estado de los botones: cursor dentro de negrita y en un título
  cm.setValue('## Título\n\nUna **negrita** y _cursiva_'); await s(50);
  cm.setCursor(P(0, 4)); await s(30); out.marcaTitulo = btn('h2').classList.contains('si') + '/' + btn('h1').classList.contains('si');
  cm.setCursor(P(2, 8)); await s(30); out.marcaNegrita = btn('negrita').classList.contains('si') + '/' + btn('cursiva').classList.contains('si');
  cm.setCursor(P(2, 20)); await s(30); out.marcaCursiva = btn('cursiva').classList.contains('si');
  out.tokens = ['nlwmd-titulo', 'nlwmd-negrita', 'nlwmd-cursiva'].map(c => document.querySelectorAll('.nlw-info-editor .cm-' + c).length).join(',');
  // el resultado final, para la captura
  cm.setValue('# Propagación del fuego\n\nCada **árbol** que arde prende a sus _vecinos_.\n\n## Cómo usarlo\n\n1. Elige la densidad con `%-seco`.\n2. Pulsa **prepara** y luego **propaga**.\n\n> Con brasas, el fuego se apaga poco a poco.\n\nUn bloque de código:\n\n    ask patches [ set pcolor green ]\n\n---\n\nMás en [NetLogo](https://ccl.northwestern.edu/netlogo/).');
  cm.setSelection(P(2, 7), P(2, 12));
  pulsa('ayuda'); await s(900);
  out.ayuda = !document.querySelector('.nlw-md-ayuda').hidden;
  out.vista = document.querySelector('.netlogo-info').innerHTML.replace(/\s+/g, ' ').replace(/<textarea[\s\S]*$/, '').slice(0, 500);
  out.foco = document.activeElement && document.activeElement.closest('.CodeMirror') ? 'editor' : (document.activeElement || {}).tagName;
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 300) }; } })()
