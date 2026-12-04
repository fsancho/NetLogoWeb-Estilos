(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  const escribir = async (campo, texto) => {
    document.querySelector('.nlw-cabecera [data-campo=' + campo + ']').click(); await s(150);
    const e = document.querySelector('.nlw-cab-entrada');
    e.value = texto; e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await s(200);
  };
  // sin modo edición, un clic en el título no hace nada
  document.querySelector('.nlw-cab-titulo').click(); await s(150);
  out.sinEdicion = !document.querySelector('.nlw-cab-entrada');
  document.querySelector('.nlw-boton').click(); await s(300);
  await escribir('titulo', 'Propagación del fuego');
  await escribir('subtitulo', 'Modelo del capítulo «Conjuntos de agentes», con barras');
  out.barra = document.querySelector('.nlw-cab-titulo').textContent + ' / ' + document.querySelector('.nlw-cab-sub').textContent + ' / ' + document.title;
  document.querySelector('[data-accion=cab-ticks]').click(); await s(200);
  out.sinTicks = getComputedStyle(document.querySelector('.netlogo-speed-slider-layout > .netlogo-label:last-child')).display;
  document.querySelector('[data-accion=cab-ticks]').click(); await s(200);
  out.conTicks = getComputedStyle(document.querySelector('.netlogo-speed-slider-layout > .netlogo-label:last-child')).display;
  out.cfg = JSON.stringify(nlwContenedores.config().cabecera);
  out.nlogox = /"cabecera"/.test(nlwEditor.nlogox().replace(/&quot;/g, '"'));
  // la página funciona: prepara y dos pasos
  document.querySelector('.nlw-cerrar').click(); await s(300);
  const b = t => [...document.querySelectorAll('.netlogo-button')].find(e => e.textContent.trim() === t);
  b('prepara').click(); await s(400); b('paso').click(); await s(300); b('paso').click(); await s(300);
  out.ticks = document.querySelector('.netlogo-speed-slider-layout > .netlogo-label:last-child').textContent;
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 300) }; } })()
