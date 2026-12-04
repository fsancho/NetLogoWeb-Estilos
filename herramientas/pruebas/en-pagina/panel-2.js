(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(1200);
  document.querySelector('.nlw-boton').click(); await s(400);
  const secs = [...document.querySelectorAll('.nlw-panel .nlw-sec-cab')].map(c => c.dataset.sec + (c.parentNode.classList.contains('nlw-plegada') ? '-' : '+')).join(' ');
  // un control nuevo desde su icono: se abre el diálogo de NetLogo
  await s(10);
  document.querySelector('.nlw-icono-b[data-tipo=monitor]').click(); await s(800);
  const dialogo = !!document.querySelector('.widget-edit-popup');
  const cancelar = [...document.querySelectorAll('.widget-edit-popup button')].find(b => /cancel/i.test(b.textContent));
  if (cancelar) { cancelar.click(); await s(300); }
  return { trasRecargar: secs, dialogo, cerrado: !document.querySelector('.widget-edit-popup') };
} catch (e) { return { error: e.message }; } })()
