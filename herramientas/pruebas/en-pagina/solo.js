(async () => { await new Promise(r => setTimeout(r, 1500)); document.querySelector('.nlw-boton').click(); await new Promise(r => setTimeout(r, 400));
  return [...document.querySelectorAll('.nlw-sec-cab')].map(c => c.dataset.sec).join(',') + ' temas:' + document.querySelectorAll('.nlw-tema').length; })()
