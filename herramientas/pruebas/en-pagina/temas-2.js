(async () => { const s = ms => new Promise(r => setTimeout(r, ms)); await s(1500);
  const out = { clases: [...document.documentElement.classList].filter(c => c.startsWith('nlw-fam')).join() };
  document.querySelector('.nlw-boton').click(); await s(400);
  const c = document.querySelector('.nlw-sec-cab[data-sec=temas]'); if (c.parentNode.classList.contains('nlw-plegada')) c.click();
  const fichas = () => [...document.querySelectorAll('.nlw-tema')].map(t => t.textContent.replace('×', '').trim() + (t.classList.contains('si') ? '*' : '')).join(', ');
  out.trasRecargar = fichas();
  // borrar el importado: dos clics
  const borrar = () => [...document.querySelectorAll('.nlw-tema')].find(x => x.textContent.includes('verde-azulado')).querySelector('[data-accion=tema-borrar]');
  borrar().click(); await s(200); out.pregunta = borrar().textContent; borrar().click(); await s(300);
  out.borrado = fichas();
  return out;
})()
