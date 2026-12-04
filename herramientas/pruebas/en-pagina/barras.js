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
  const barraH = () => nlwContenedores.config().contenedores[0], barraV = () => nlwContenedores.config().contenedores[1];
  // «ticks» entre «prepara» y «paso»
  const ticks = W(w => w.display === 'ticks'), paso = W(w => w.display === 'paso');
  const rt = el(ticks).getBoundingClientRect(), rp = el(paso).getBoundingClientRect();
  await arrastrar(ticks, rp.left - rt.left - 30, 0);
  out.fila = barraH().pestañas[0].controles.join(', ') + ' / ticks en ' + [ticks.x, ticks.y].join(',') + ' / paso en ' + [paso.x, paso.y].join(',');
  // la gráfica a la barra lateral, sobre su cabecera
  const plot = W(w => w.type === 'plot'), cab = document.querySelector('.nlw-bv .nlw-dcab').getBoundingClientRect();
  const rpl = el(plot).getBoundingClientRect();
  await arrastrar(plot, cab.left + 40 - (rpl.left + rpl.width / 2), cab.top + 10 - (rpl.top + 12));
  out.lateral = barraV().pestañas[0].controles.slice(-2).join(', ') + ' / gráfica ' + [plot.x, plot.y, plot.width].join(',') + ' / alto ' + barraV().height;
  // la barra de herramientas deja de ser fija
  document.querySelector('.nlw-bh .nlw-fija').click(); await s(200);
  out.fija = barraH().fija;
  out.nlogox = /"orientacion": ?"vertical"/.test(nlwEditor.nlogox().replace(/&quot;/g, '"'));
  document.querySelector('.nlw-cerrar').click(); await s(400);
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 400) }; } })()
