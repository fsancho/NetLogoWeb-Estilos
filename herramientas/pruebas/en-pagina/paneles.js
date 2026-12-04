(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {}, H = document.documentElement;
  const b = t => [...document.querySelectorAll('.netlogo-button')].find(e => e.textContent.trim() === t);
  out.botones = [...document.querySelectorAll('.nlw-cab-cajon')].map(e => e.dataset.cajon).join(',') + ' / pestañas ' + getComputedStyle(document.querySelector('.netlogo-tab')).display;
  out.reserva = H.style.getPropertyValue('--nlw-cab-reserva');
  b('prepara').click(); await s(500);
  document.querySelector('[data-cajon=consola]').click(); await s(400);
  const cc = document.querySelector('.netlogo-command-center');
  out.consola = H.classList.contains('nlw-cajon-consola') + ' ' + JSON.stringify(cc.getBoundingClientRect());
  session.run('observer', 'show (word "quemada: " quemada)'); await s(300);
  // Alt+2: el código, y la consola se cierra
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit2', key: '2', altKey: true, bubbles: true })); await s(500);
  out.codigo = [...document.querySelectorAll('.netlogo-tab-content')].map(e => e.className.split(' ')[1]).join(',') + ' cm ' + document.querySelector('.netlogo-code-container .CodeMirror').getBoundingClientRect().height;
  // Esc cierra
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await s(400);
  out.esc = document.querySelectorAll('.netlogo-tab-content').length + ' ' + H.classList.contains('nlw-cajon-abierto');
  document.querySelector('[data-cajon=consola]').click(); await s(400);
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 300) }; } })()
