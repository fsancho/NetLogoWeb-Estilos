(async () => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const wc = session.widgetController;
  const form = () => [...document.querySelectorAll('.widget-edit-form')].find(f => f.offsetParent);
  const poner = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const aceptar = () => form().querySelector('input[type=submit]').click();
  const out = {};
  document.querySelector('.nlw-boton').click(); await s(300);
  document.querySelectorAll('.nlw-pest')[1].click(); await s(300);
  // un deslizador nuevo
  document.querySelector('[data-accion=nuevo][data-tipo=slider]').click(); await s(500);
  poner(form().querySelector('input[name=variable]'), 'viento');
  aceptar(); await s(1200);
  const v = wc.widgets().find(w => w.variable === 'viento');
  out.deslizador = v ? [v.id, v.x, v.y, v.width, v.height].join(',') : 'NO';
  out.global = world.observer.getGlobal('viento');
  // un botón nuevo que lo usa
  document.querySelector('[data-accion=nuevo][data-tipo=button]').click(); await s(500);
  form().querySelector('.CodeMirror').CodeMirror.setValue('ask n-of viento patches [ set pcolor red ]');
  poner([...form().querySelectorAll('input[type=text]')].find(i => !i.closest('.CodeMirror')), 'chispas');
  aceptar(); await s(1200);
  out.boton = !!wc.widgets().find(w => w.display === 'chispas');
  // editar un control que ya estaba: el monitor «ticks» pasa a llamarse «tiempo»
  const m = wc.widgets().find(w => w.type === 'monitor' && w.display === 'ticks');
  nlwNuevos.accion({ accion: 'nuevo-editar' }, m); await s(500);
  poner([...form().querySelectorAll('input[type=text]')].find(i => !i.closest('.CodeMirror')), 'tiempo');
  aceptar(); await s(1200);
  const cfg = nlwContenedores.config();
  out.pestañas = cfg.contenedores[0].pestañas.map(p => p.titulo + ': ' + p.controles.join(', ')).join(' | ');
  out.guardado = Object.keys(JSON.parse(localStorage.getItem('nlw-nuevos:fuego-aspectos.nlogox')) || {}).join(',');
  const x = nlwEditor.nlogox();
  const doc = new DOMParser().parseFromString(x, 'application/xml');
  out.xmlBien = !doc.querySelector('parsererror');
  out.controlesXml = [...doc.querySelector('widgets').children].map(e => e.tagName + ':' + (e.getAttribute('variable') || e.getAttribute('display') || '')).slice(-5).join(' ');
  return out;
})()
