(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  await s(1200);
  document.querySelector('.nlw-boton').click(); await s(400);
  const secs = () => [...document.querySelectorAll('.nlw-panel .nlw-sec-cab')].map(c => c.dataset.sec + (c.parentNode.classList.contains('nlw-plegada') ? '-' : '+')).join(' ');
  out.alAbrir = secs();
  // modo edición y un control elegido
  await s(10);
  out.enEdicion = secs();
  const w = session.widgetController.widgets().find(x => x.type === 'slider');
  nlwEditor.elegir(w); await s(400);
  out.conControl = secs();
  out.iconosControl = [...document.querySelectorAll('.nlw-sec-cab[data-sec=control] + .nlw-sec-cuerpo .nlw-icono-b')].map(b => b.dataset.tip).join(' | ');
  // plegar «Aspecto»… está plegada; abrir «Contenedores» y «Añadir un control», plegar «Disposición»
  const cab = k => document.querySelector('.nlw-sec-cab[data-sec=' + k + ']');
  cab('contenedores').click(); cab('nuevos').click(); cab('disposicion').click(); await s(100);
  out.trasClics = secs();
  out.guardado = localStorage.getItem('nlw-panel');
  // los iconos funcionan: el clic en el SVG llega al botón
  const antes = (nlwContenedores.config().contenedores || []).length;
  const svg = document.querySelector('.nlw-icono-b[data-accion=barra-h] svg');
  svg.dispatchEvent(new MouseEvent('click', { bubbles: true })); await s(500);
  out.barraAñadida = (nlwContenedores.config().contenedores || []).length - antes;
  // el nombre emergente
  const b = document.querySelector('.nlw-icono-b[data-tipo=slider]');
  b.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await s(400);
  const t = document.querySelector('.nlw-tip');
  out.tip = t && getComputedStyle(t).display !== 'none' ? t.textContent : 'no';
  out.textoBoton = b.textContent.trim();
  out.altoPanel = document.querySelector('.nlw-panel').scrollHeight;
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 300) }; } })()
