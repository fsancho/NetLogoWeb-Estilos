(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  document.querySelector('[data-cajon=info]').click(); await s(400);
  out.sinEdicion = !document.querySelector('.nlw-cajon-editar');
  document.querySelector('.nlw-boton').click(); await s(400);
  out.conEdicion = !!document.querySelector('.nlw-cajon-editar');
  document.querySelector('.nlw-cajon-editar').click(); await s(400);
  const cm = document.querySelector('.nlw-info-editor .CodeMirror').CodeMirror;
  cm.setValue('## Propagación del fuego\n\nCada **árbol** que arde prende a sus vecinos.\n\n### Cómo usarlo\n\n1. Elige la *densidad* con `%-seco`.\n2. Pulsa **prepara** y luego **propaga**.\n\n> Con brasas, el fuego se apaga poco a poco.\n\nMás en [NetLogo](https://ccl.northwestern.edu/netlogo/).');
  await s(900);
  out.vista = document.querySelector('.netlogo-info').innerHTML.replace(/\s+/g, ' ').slice(0, 200);
  out.guardado = Object.keys(JSON.parse(localStorage.getItem('nlw-nuevos:fuego-barras.nlogox')) || {}).join(',');
  out.nlogox = /<info>## Propagación del fuego\n\nCada \*\*árbol\*\*/.test(nlwEditor.nlogox());
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 300) }; } })()
