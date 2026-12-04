(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {}, W = f => session.widgetController.widgets().find(f);
  const P = () => document.querySelector('.nlw-panel');
  const color = async (k, v) => { const i = P().querySelector('input[data-ctl=' + k + ']'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); await s(150); };
  const rango = async (v) => { const i = P().querySelector('input[data-ctl=letra]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); await s(200); };
  const elegir = async w => { nlwEditor.elegir(w); await s(200); };
  document.querySelector('.nlw-boton').click(); await s(300);
  await elegir(W(w => w.display === 'paso')); await color('acento', '#ea580c');
  out.seccion = P().querySelector('.nlw-subtitulo') ? 'sí' : 'no';
  await elegir(W(w => w.display === 'ardiendo')); await color('fondo', '#111827'); await rango(120);
  await elegir(W(w => w.type === 'textBox' && !/@interfaz/.test(w.display))); P().querySelector('[data-accion=ctl-marco]').click(); await s(150);
  await elegir(W(w => w.variable === 'focos')); await color('fondo', '#fef3c7'); await color('acento', '#ea580c');
  await elegir(W(w => w.display === 'ticks')); P().querySelector('[data-accion=ctl-visible]').click(); await s(150);
  out.editandoTicks = getComputedStyle(document.querySelector('#netlogo-monitor-' + W(w => w.display === 'ticks').id)).opacity;
  await elegir(W(w => w.type === 'plot')); await rango(120);
  out.cfg = JSON.stringify(nlwContenedores.config().controles);
  out.nlogox = /"controles":\{/.test(nlwEditor.nlogox().replace(/&quot;/g, '"'));
  document.querySelector('.nlw-cerrar').click(); await s(300);
  const ticks = document.querySelector('#netlogo-monitor-' + W(w => w.display === 'ticks').id);
  out.ticksFuera = getComputedStyle(ticks).display;
  const ard = document.querySelector('#netlogo-monitor-' + W(w => w.display === 'ardiendo').id + ' .netlogo-value');
  out.ardiendo = getComputedStyle(ard).fontSize + ' ' + getComputedStyle(ard).color;
  const paso = document.querySelector('#netlogo-button-' + W(w => w.display === 'paso').id);
  const b = t => [...document.querySelectorAll('.netlogo-button')].find(e => e.textContent.trim() === t);
  b('prepara').click(); await s(500); for (let i = 0; i < 10; i++) { b('paso').click(); await s(120); }
  out.paso = getComputedStyle(paso).backgroundColor + ' / ' + getComputedStyle(b('prepara')).backgroundColor;
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 400) }; } })()
