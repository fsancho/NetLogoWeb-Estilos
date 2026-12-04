(async () => { await new Promise(r => setTimeout(r, 1500)); document.scrollingElement.scrollTop = 400; await new Promise(r => setTimeout(r, 800));
  const c = document.querySelector('.nlw-cabecera'), b = document.querySelector('.nlw-bh');
  return 'cabTop=' + Math.round(c.getBoundingClientRect().top) + ' barraTop=' + Math.round(b.getBoundingClientRect().top) + ' fija=' + document.documentElement.classList.contains('nlw-cab-fija'); })()
