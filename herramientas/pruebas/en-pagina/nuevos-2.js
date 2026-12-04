(async () => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const wc = session.widgetController;
  const out = {};
  try { out.wip = Object.keys(JSON.parse(localStorage.getItem('netLogoWebWip')) || {}).join(','); } catch (e) { out.wip = 'ERR'; }
  out.aviso = !!document.querySelector('.netlogo-notification, [class*=work-in-progress]') + ' ' + (document.body.innerText.includes('work in progress'));
  try {
  const ws = wc.widgets();
  out.viento = !!ws.find(w => w.variable === 'viento') + ' = ' + world.observer.getGlobal('viento');
  out.chispas = !!ws.find(w => w.display === 'chispas');
  out.tiempo = !!ws.find(w => w.display === 'tiempo');
  out.pestañas = nlwContenedores.config().contenedores[0].pestañas.map(p => p.titulo + ': ' + p.controles.length).join(' | ');
  // el botón nuevo funciona
  document.querySelectorAll('.nlw-ico-b')[0].click(); await s(800);
  const b = document.getElementById('netlogo-button-' + ws.find(w => w.display === 'chispas').id);
  const antes = world.patches().toArray().filter(p => p.getVariable('pcolor') === 15).length;
  b.click(); await s(500);
  out.rojosAntes = antes;
  out.rojos = world.patches().toArray().filter(p => p.getVariable('pcolor') === 15).length;
  // quitarlo (dos pulsaciones)
  const c = ws.find(w => w.display === 'chispas');
  nlwNuevos.accion({ accion: 'nuevo-quitar' }, c); nlwNuevos.accion({ accion: 'nuevo-quitar' }, c); await s(300);
  out.quitado = !wc.widgets().find(w => w.display === 'chispas') && !/chispas/.test(document.getElementById('nlogo-code').textContent);
  out.exporta = (() => { try { return /viento/.test(nlwEditor.nlogox()); } catch (e) { return 'ERR ' + e.message; } })();
  document.querySelectorAll('.nlw-pest')[1].click(); await s(400);
  } catch (e) { out.error = e.message; }
  return out;
})()
