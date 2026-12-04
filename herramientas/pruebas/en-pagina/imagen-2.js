(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(1500);
  nlwPaneles.abrir('info'); await s(1200);
  return {
    info: (session.widgetController.ractive.get('info') || '').replace(/base64,[A-Za-z0-9+/=]+/g, m => 'base64,…(' + m.length + ')'),
    vista: [...document.querySelectorAll('.netlogo-info img')].map(i => i.alt + ':' + i.naturalWidth + 'x' + i.naturalHeight).join(' | ')
  };
} catch (e) { return { error: e.message }; } })()
