(async () => { const s = ms => new Promise(r => setTimeout(r, ms)); const out = {};
  await s(1200);
  const boton = t => [...document.querySelectorAll('.netlogo-button')].find(b => b.textContent.trim() === t);
  boton('prepara').click(); await s(400); for (let i = 0; i < 10; i++) { boton('paso').click(); await s(100); }
  document.querySelector('.nlw-boton').click(); await s(400);
  const abrirSec = k => { const c = document.querySelector('.nlw-sec-cab[data-sec=' + k + ']'); if (c.parentNode.classList.contains('nlw-plegada')) c.click(); };
  document.querySelector('.nlw-sec-cab[data-sec=disposicion]').click();
  abrirSec('temas');
  const fichas = () => [...document.querySelectorAll('.nlw-tema')].map(t => t.textContent.replace('×', '').trim() + (t.classList.contains('si') ? '*' : '')).join(', ');
  out.inicio = fichas();
  const tema = n => [...document.querySelectorAll('.nlw-tema-b')].find(b => b.textContent.trim() === n);
  tema('Pizarra').click(); await s(500);
  out.pizarra = fichas() + ' | ' + JSON.stringify(nlwEditor.estilo()) + ' | ' + document.querySelector('.nlw-tema-hecho')?.textContent;
  document.querySelector('[data-accion=tema-deshacer]').click(); await s(400);
  out.deshecho = JSON.stringify(nlwEditor.estilo());
  tema('Consola').click(); await s(400);
  // retocar y guardar como tema propio (Intro)
  document.querySelector('.nlw-muestras [data-acento="#e11d48"]')?.click(); await s(300);
  document.querySelector('[data-accion=tema-nuevo]').click(); await s(200);
  const i = document.querySelector('.nlw-tema-nombre'); i.value = 'Mi consola roja';
  i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await s(300);
  out.guardado = fichas() + ' | ' + localStorage.getItem('nlw-temas');
  // importar uno
  nlwTemas.importar(JSON.stringify({ tipo: 'nlw-estilo', v: 1, estilo: { familia: 'tactil', acento: '#0d9488', basura: 1 } }), 'tema-verde-azulado.json'); await s(300);
  out.importado = fichas();
  document.querySelector('.nlw-sec-cab[data-sec=temas]').scrollIntoView(); 
  const t = [...document.querySelectorAll('.nlw-tema')].find(x => x.textContent.includes('Mi consola roja'));
  t.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  return out;
})()
