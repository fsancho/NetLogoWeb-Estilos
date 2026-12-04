(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  const fichero = (nombre, w, h, pinta, tipo = 'image/png') => new Promise(ok => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
    c.toBlob(b => ok(new File([b], nombre, { type: tipo })), tipo);
  });
  // una «foto»: degradado de cielo, sol y suelo con ruido (un PNG así pesa mucho; en WebP, poco)
  const foto = await fichero('Incendio forestal.png', 1600, 900, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#fb923c'); d.addColorStop(.55, '#fde68a'); d.addColorStop(.56, '#166534'); d.addColorStop(1, '#052e16');
    g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fef3c7'; g.beginPath(); g.arc(w * .7, h * .3, 90, 0, 7); g.fill();
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${200 + Math.random() * 55 | 0},${Math.random() * 120 | 0},0,.5)`; g.fillRect(Math.random() * w, h * .56 + Math.random() * h * .44, 4, 4); }
  });
  // un esquema con transparencia (en PNG pesa poco)
  const esquema = await fichero('esquema.png', 300, 120, (g) => {
    g.strokeStyle = '#2563eb'; g.lineWidth = 4; g.strokeRect(10, 10, 120, 100); g.fillStyle = '#16a34a'; g.beginPath(); g.arc(220, 60, 45, 0, 7); g.fill();
  });

  document.querySelector('[data-cajon=info]').click(); await s(400);
  document.querySelector('.nlw-boton').click(); await s(400);
  document.querySelector('.nlw-cajon-editar').click(); await s(400);
  const cm = document.querySelector('.nlw-info-editor .CodeMirror').CodeMirror;
  cm.setValue('## Propagación del fuego\n\nAsí se ve un incendio de verdad:\n\n\n\nY así el modelo:');
  cm.setCursor(CodeMirror.Pos(3, 0));
  out.botonSubir = !!document.querySelector('.nlw-md-barra [data-md=subir]');
  // 1) con el botón (el diálogo de ficheros, sustituido)
  const elegirAntes = nlwEditor.elegirFichero;
  nlwEditor.elegirFichero = (tipos, hecho) => { out.tipos = tipos; hecho(foto); };
  document.querySelector('.nlw-md-barra [data-md=subir]').click(); await s(1500);
  nlwEditor.elegirFichero = elegirAntes;
  out.aviso = (document.querySelector('.nlw-aviso') || {}).textContent;
  // 2) pegada, al final
  cm.setCursor(CodeMirror.Pos(5, 16)); cm.replaceSelection('\n\n');
  const dt = new DataTransfer(); dt.items.add(esquema);
  cm.getInputField().dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); await s(1000);
  // 3) arrastrada (otra vez la foto: img-3)
  const dt2 = new DataTransfer(); dt2.items.add(foto);
  const r = cm.getWrapperElement().getBoundingClientRect();
  cm.getWrapperElement().querySelector('.CodeMirror-lines').dispatchEvent(new DragEvent('drop', { dataTransfer: dt2, bubbles: true, cancelable: true, clientX: r.left + 30, clientY: r.top + 20 })); await s(1500);
  const v = cm.getValue();
  out.texto = v.replace(/base64,[A-Za-z0-9+/=]+/g, m => 'base64,…(' + m.length + ')');
  out.pastillas = document.querySelectorAll('.nlw-info-editor .nlw-img-pastilla').length;
  out.pastillaTexto = [...document.querySelectorAll('.nlw-img-pastilla')].map(p => p.textContent).join(' | ');
  await s(400);
  out.vista = [...document.querySelectorAll('.netlogo-info img')].map(i => i.alt + ':' + i.naturalWidth + 'x' + i.naturalHeight + ':' + (i.getAttribute('src') || '').slice(0, 15)).join(' | ');
  // 4) quitar el uso de img-3 (la arrastrada) y terminar: su definición debe desaparecer
  cm.setValue(cm.getValue().replace(/!\[[^\]]*\]\[img-3\]/, ''));
  await s(300);
  document.querySelector('.nlw-cajon-editar').click(); await s(800);
  const info = session.widgetController.ractive.get('info');
  out.trasTerminar = info.replace(/base64,[A-Za-z0-9+/=]+/g, m => 'base64,…(' + m.length + ')');
  out.vistaTrasTerminar = [...document.querySelectorAll('.netlogo-info img')].map(i => i.alt + ':' + i.naturalWidth).join(' | ');
  const g = JSON.parse(localStorage.getItem('nlw-nuevos:fuego-barras.nlogox') || '{}');
  out.guardadoKB = Math.round(JSON.stringify(g).length / 1024) + ' / img-1 en guardado: ' + /\[img-1\]: data:image/.test(g.info || '');
  out.nlogox = /\[img-1\]: data:image\/webp;base64,/.test(nlwEditor.nlogox()) + ' img-3: ' + /\[img-3\]:/.test(nlwEditor.nlogox());
  // para la captura: editando otra vez, con el cursor arriba
  document.querySelector('.nlw-cajon-editar').click(); await s(600);
  const cm2 = document.querySelector('.nlw-info-editor .CodeMirror').CodeMirror; cm2.setCursor(CodeMirror.Pos(2, 5)); await s(400);
  return out;
} catch (e) { return { error: e.message + ' ' + e.stack.slice(0, 400) }; } })()
