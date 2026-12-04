(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const wc = session.widgetController, out = {};
  const W = (f) => wc.widgets().find(f);
  const el = w => document.querySelector('#nlw-aspecto-' + w.id) || document.querySelector('.netlogo-widget-container > [id$="-' + w.id + '"].netlogo-widget');
  const cfg = () => nlwContenedores.config().contenedores[0];
  const lista = () => cfg().pestañas.map(p => p.titulo + ': ' + p.controles.join(', ')).join(' | ');
  // arrastrar un control desde su centro, dx/dy píxeles (eventos como los del ratón)
  async function arrastrar(w, dx, dy) {
    const r = el(w).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 12;
    const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 };
    el(w).dispatchEvent(new PointerEvent('pointerdown', { ...o, buttons: 1, clientX: x, clientY: y }));
    for (let i = 1; i <= 5; i++) { window.dispatchEvent(new PointerEvent('pointermove', { ...o, buttons: 1, clientX: x + dx * i / 5, clientY: y + dy * i / 5 })); await s(20); }
    window.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0, clientX: x + dx, clientY: y + dy }));
    await s(250);
  }
  document.querySelector('.nlw-boton').click(); await s(300);
  out.inicio = lista();
  // 1. «paso» debajo de «propaga» (en la misma columna)
  const paso = W(w => w.display === 'paso');
  await arrastrar(paso, 0, 70);
  out.reordenado = cfg().pestañas[0].controles.join(', ') + ' / paso en ' + [paso.x, paso.y, paso.width].join(',');
  // 2. el monitor «ticks» a la columna Control, arriba del todo
  const ticks = W(w => w.display === 'ticks');
  const r0 = el(W(w => w.display === 'prepara')).getBoundingClientRect(), r1 = el(ticks).getBoundingClientRect();
  await arrastrar(ticks, r0.left - r1.left, r0.top - r1.top - 20);
  out.cambioColumna = lista() + ' / ticks en ' + [ticks.x, ticks.y, ticks.width].join(',') + ' / alto ' + cfg().height;
  // 3. el marco más ancho: arrastrar su asa 90 px
  const asa = document.querySelector('.nlw-cols .nlw-asa'), ra = asa.getBoundingClientRect();
  const o = { bubbles: true, cancelable: true, pointerId: 1, buttons: 1, clientX: ra.left + 4, clientY: ra.top + 4 };
  asa.dispatchEvent(new PointerEvent('pointerdown', o));
  document.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: o.clientX + 90 }));
  document.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0, clientX: o.clientX + 90 })); await s(300);
  const foc = W(w => w.variable === 'focos');
  out.ancho = cfg().width + ' / focos en ' + [foc.x, foc.width].join(',');
  // 4. una columna más, y quitarla
  document.querySelector('.nlw-cols .nlw-mas').click(); await s(200);
  out.cuatro = cfg().pestañas.length + ' / focos ' + [foc.x, foc.width].join(',');
  document.querySelectorAll('.nlw-cols .nlw-quitar')[3].click(); await s(200);
  out.tres = cfg().pestañas.length + ' / focos ' + [foc.x, foc.width].join(',');
  // 5. al .nlogox van las posiciones nuevas
  const x = nlwEditor.nlogox();
  out.nlogox = (x.match(/<monitor [^>]*display="ticks"[^>]*>/) || [''])[0].replace(/ (precision|fontSize)="[^"]*"/g, '');
  await s(200);
  document.querySelector('.nlw-cerrar').click(); await s(400);
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 400) }; } })()
