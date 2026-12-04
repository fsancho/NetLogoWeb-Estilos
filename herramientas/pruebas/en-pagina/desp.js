(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  const cab = () => [...document.querySelectorAll('.nlw-dcab')].reverse();
  const top = i => cab()[i].closest('.nlw-cont').style.top;
  out.inicio = cab().map((b, i) => b.querySelector('.nlw-dcab-t').textContent + '@' + top(i)).join(' | ');
  out.alineado = getComputedStyle(cab()[0]).justifyContent;
  // plegar «Simulación»: todo lo de debajo en la columna sube 135
  cab()[0].click(); await s(500);
  out.plegadoSim = cab().map((b, i) => top(i)).join(' ');
  const plot = session.widgetController.widgets().find(w => w.type === 'plot');
  const ep = document.getElementById('netlogo-plot-' + plot.id);
  out.plotSube = getComputedStyle(ep).translate + ' / y del modelo ' + plot.y;
  const out0 = session.widgetController.widgets().find(w => w.type === 'output');
  out.salidaQuieta = getComputedStyle(document.getElementById('netlogo-output-' + out0.id)).translate;
  out.botonOculto = getComputedStyle(document.getElementById('netlogo-button-7')).display;
  // modo edición: todo desplegado en su sitio
  document.querySelector('.nlw-boton').click(); await s(300);
  out.editando = document.documentElement.classList.contains('nlw-editando');
  out.enEdicion = cab().map((b, i) => top(i) + (b.closest('.nlw-plegado') ? '(plegado)' : '')).join(' ');
  out.plotEnEdicion = getComputedStyle(ep).translate;
  // doble clic: renombrar la tercera
  cab()[2].click(); await s(100); cab()[2].click(); await s(200);
  const campo = document.querySelector('.nlw-renombrar');
  out.campo = !!campo;
  if (campo) { campo.value = 'Gráfica'; campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await s(200); }
  out.renombrado = cab()[2].querySelector('.nlw-dcab-t').textContent + ' abierto=' + nlwContenedores.config().contenedores[2].abierto;
  // la nota que va al .nlogox
  out.nota = nlwContenedores.nota().slice(0, 120);
  const x = nlwEditor.nlogox();
  out.exporta = /"tipo": ?"desplegable"/.test(x.replace(/&quot;/g, '"'));
  return out; } catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 300) }; }
})()
