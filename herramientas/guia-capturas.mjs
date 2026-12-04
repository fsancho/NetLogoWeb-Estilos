// Rehace las capturas de la guía (guia/img/): el recorrido completo en abrir.html con modelos/fuego.nlogox y los
// contenedores y aspectos en sus páginas de ejemplo. Uso: node herramientas/guia-capturas.mjs [solo-estas…]
// (los nombres sin .png; sin nada, todas). Necesita las páginas de estilizados/ (herramientas/rehacer.mjs).
// MIRAR las capturas después: que no salga nada privado (nombre de usuario, IP) y que se vea lo que dice la guía.
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, resolve, dirname } from 'node:path';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(RAIZ);
const SALIDA = join(RAIZ, 'guia', 'img');
mkdirSync(SALIDA, { recursive: true });
const solo = process.argv.slice(2);

const perfil = join(process.env.TEMP, 'nlw-guia-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0',
  '--allow-file-access-from-files', '--window-size=1400,900', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
const cerrar = async c => {
  const fin = new Promise(r => chrome.once('exit', r));
  try { chrome.kill(); } catch { }
  await Promise.race([fin, espera(3000)]); await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
  process.exit(c);
};
let tabs = null, PUERTO = 0;
for (let i = 0; i < 120 && !tabs; i++) {
  await espera(250);
  try { PUERTO = PUERTO || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json(); } catch { }
}
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0, errores = 0; const pend = {};
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') { errores++; console.log('consola error: ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 200)); }
  if (m.method === 'Runtime.exceptionThrown') { errores++; console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 200)); }
  if (m.method === 'Page.javascriptDialogOpening') cmd('Page.handleJavaScriptDialog', { accept: true });
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => { const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description ?? r.exceptionDetails?.text; };
const tam = (w, h) => cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const listo = async () => {
  await espera(800);
  for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget') && document.readyState === 'complete'`)) break; }
  await espera(2500);
};
const ir = async p => { await cmd('Page.navigate', { url: pathToFileURL(resolve(p)).href }); await listo(); };
const foto = async n => {
  if (solo.length && !solo.includes(n)) return;
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(SALIDA, n + '.png'), Buffer.from(shot.data, 'base64')); console.log('captura: ' + n);
};
const raton = async (type, x, y) => cmd('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
const arrastrar = async (x0, y0, x1, y1) => {
  await raton('mouseMoved', x0, y0); await raton('mousePressed', x0, y0); await espera(80);
  for (let k = 1; k <= 12; k++) { await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * k / 12, y: y0 + (y1 - y0) * k / 12, button: 'left', buttons: 1 }); await espera(25); }
  await espera(80); await raton('mouseReleased', x1, y1); await espera(400);
};
const centro = sel => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
const W = `session.widgetController.widgets()`;
const pulsar = t => ev(`(() => { const b = [...document.querySelectorAll('.netlogo-button')].find(b => b.textContent.trim().startsWith(${JSON.stringify(t)})); const i = b.querySelector('input'); (i || b).click(); return 1; })()`);
const enMarcha = async (prepara, siempre, ms) => { await pulsar(prepara); await espera(700); await pulsar(siempre); await espera(ms); await pulsar(siempre); await espera(300); };
const panel = () => ev(`document.querySelector('.nlw-boton').click(), 1`);
const cerrarPanel = () => ev(`(document.querySelector('.nlw-cerrar') || {click() {}}).click(), 1`);
const abrirSec = clave => ev(`(() => { const b = document.querySelector('.nlw-sec-cab[data-sec=${clave}]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click();
  const c = document.querySelector('.nlw-sec-cab[data-sec=${clave}]'); c && c.scrollIntoView({block: 'start'}); return !!c; })()`);
const plegarTodo = () => ev(`(() => { document.querySelectorAll('.nlw-sec-cab[aria-expanded=true]').forEach(b => b.click()); return 1; })()`);

await cmd('Runtime.enable'); await cmd('Page.enable');
await tam(1400, 900);

// ============ El recorrido: abrir.html con fuego.nlogox ============
await ir('estilizados/abrir.html');
await foto('r01-portada');
await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(readFileSync('modelos/fuego.nlogox', 'utf8'))}], 'fuego.nlogox')), 1`);
await listo();
await enMarcha('prepara', 'propaga', 2500);
await foto('r02-abierto');
// la Información, en su cajón
await ev(`document.querySelector('.nlw-cab-cajon[data-cajon=info]').click(), 1`); await espera(600);
await foto('r03-informacion');
await ev(`document.querySelector('.nlw-cab-cajon[data-cajon=info]').click(), 1`); await espera(400);
// Personalizar: el panel y el modo edición
await panel(); await espera(500); await plegarTodo(); await abrirSec('disposicion'); await espera(300);
await foto('r04-personalizar');
// mover la gráfica debajo del mundo, con el ratón de verdad
const plot = await ev(`${W}.find(w => w.type === 'plot').id`);
const [px, py] = await centro('#netlogo-plot-' + plot + ' .highcharts-title, #netlogo-plot-' + plot);
const vista = await ev(`(() => { const r = document.querySelector('.netlogo-view-container').getBoundingClientRect(); return [r.left, r.bottom]; })()`);
await arrastrar(px, py - 80, vista[0] + 170, vista[1] + 30);
await foto('r05-mover');
// agrupar: un marco con dos pestañas a la izquierda (los controles bajan para dejar sitio a su barra)
await ev(`(() => {
  const ws = ${W}, d = n => ws.find(w => (w.display || w.variable) === n);
  const s = d('%-seco'), a = d('prepara-terreno'), b = d('propaga'), m = d('% Madera Seca Quemada');
  s.y = 50; a.y = 50; b.y = 50; m.y = 105;
  ws.forEach(w => nlwEditor.guardarPos && nlwEditor.guardarPos(w));
  session.widgetController.ractive.update();
  const cfg = nlwContenedores.config();
  cfg.contenedores.push({ tipo: 'pestañas', x: 10, y: 0, width: 350, height: 180, activa: 0, pestañas: [
    { titulo: 'Simulación', controles: ['button:prepara-terreno', 'button:propaga', 'monitor:% Madera Seca Quemada'] },
    { titulo: 'Parámetros', controles: ['slider:%-seco'] } ] });
  nlwContenedores.guardar(); nlwContenedores.refrescar && nlwContenedores.refrescar(); return 1; })()`);
await espera(800); await plegarTodo(); await abrirSec('contenedores'); await espera(300);
await foto('r06-pestanas');
// un tema
await plegarTodo(); await abrirSec('temas'); await espera(300);
await ev(`[...document.querySelectorAll('[data-accion=tema-poner]')].find(b => (b.dataset.tip || '').startsWith('Aula')).click(), 1`); await espera(900);
await abrirSec('temas'); await espera(300);
await foto('r07-tema');
// la cabecera: título, subtítulo y logotipo
await ev(`(async () => {
  const cfg = nlwContenedores.config(); cfg.cabecera = Object.assign(cfg.cabecera || {}, { titulo: 'Incendio forestal', subtitulo: 'Capítulo «Conjuntos de agentes»' });
  nlwContenedores.guardar();
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fb923c'); g.addColorStop(1, '#dc2626');
  x.fillStyle = g; x.beginPath(); x.roundRect(4, 4, 120, 120, 28); x.fill();
  x.fillStyle = '#fff7ed'; x.beginPath(); x.moveTo(64, 20); x.bezierCurveTo(96, 52, 98, 76, 86, 94); x.bezierCurveTo(78, 108, 50, 108, 42, 94);
  x.bezierCurveTo(32, 76, 40, 62, 52, 52); x.bezierCurveTo(52, 66, 58, 72, 64, 74); x.bezierCurveTo(60, 56, 58, 40, 64, 20); x.fill();
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); nlwCabecera.logo(blob); return 1; })()`);
await espera(1200); await plegarTodo(); await abrirSec('cabecera'); await espera(300);
await foto('r08-cabecera');
// la gráfica: lectura con cruz, último valor y media móvil
await ev(`(() => { const w = ${W}.find(w => w.type === 'plot'); nlwEditor.ponerAjuste(w, 'graf', {cruz: true, ultimo: true, media: 10}); nlwEditor.elegir(w); return 1; })()`);
await espera(600);
await cerrarPanel(); await enMarcha('prepara', 'propaga', 3000);
await panel(); await espera(400);
await ev(`(() => { const w = ${W}.find(w => w.type === 'plot'); nlwEditor.elegir(w); return 1; })()`); await espera(500);
await ev(`(() => { const s = [...document.querySelectorAll('.nlw-subtitulo')].find(x => x.textContent === 'Gráfica'); s && s.scrollIntoView({block: 'start'}); return 1; })()`);
await espera(300);
await foto('r09-grafica');
// un control nuevo: un deslizador «viento» (el diálogo de NetLogo Web)
await plegarTodo(); await abrirSec('nuevos'); await espera(300);
await ev(`document.querySelector('[data-accion=nuevo][data-tipo=slider]').click(), 1`); await espera(700);
await ev(`(() => { const f = [...document.querySelectorAll('.widget-edit-form')].find(f => f.offsetParent); const i = f.querySelector('input[name=variable]');
  i.value = 'viento'; i.dispatchEvent(new Event('input', {bubbles: true})); i.dispatchEvent(new Event('change', {bubbles: true})); return 1; })()`);
await espera(300);
await foto('r10-nuevo-control');
await ev(`[...document.querySelectorAll('.widget-edit-form')].find(f => f.offsetParent).querySelector('input[type=submit]').click(), 1`); await espera(1200);
// la Información, editada en la página
await ev(`document.querySelector('.nlw-cab-cajon[data-cajon=info]').click(), 1`); await espera(600);
await ev(`document.querySelector('.nlw-cajon-editar').click(), 1`); await espera(800);
await foto('r11-info-editar');
await ev(`(document.querySelector('.nlw-cajon-editar') || {click() {}}).click(), 1`); await espera(400);
await ev(`(document.querySelector('.nlw-cab-cajon[data-cajon=info].si') || {click() {}}).click(), 1`); await espera(400);
// guardar como (sin el selector de ficheros del sistema: el diálogo propio)
await cerrarPanel();
await ev(`delete window.showSaveFilePicker; window.showSaveFilePicker = undefined; 1`);
await ev(`document.querySelector('.nlw-cab-archivo [data-arch=guardar]').click(), 1`); await espera(400);
await ev(`(() => { const i = document.querySelector('.nlw-arch-dialogo input'); if (i) i.value = 'incendio-forestal'; return 1; })()`);
await foto('r12-guardar');
await ev(`(document.querySelector('.nlw-arch-dialogo button:not(.nlw-arch-principal)') || {click() {}}).click(), 1`); await espera(300);
// publicar
await panel(); await espera(400); await plegarTodo(); await abrirSec('publicar'); await espera(400);
await foto('r13-publicar');
const html = await ev(`nlwAbrir.pagina()`);
const publicada = join(process.env.TEMP, 'nlw-guia-publicada-' + process.pid + '.html');
writeFileSync(publicada, html);
await cerrarPanel();
await ir(publicada);
await enMarcha('prepara', 'propaga', 2500);
await foto('r14-publicada');
rmSync(publicada, { force: true });

// ============ Contenedores ============
await ir('estilizados/fuego-pestanas.html');
await enMarcha('prepara', 'propaga', 2500);
await foto('c-pestanas');
await ev(`[...document.querySelectorAll('.nlw-pest')].find(p => p.textContent.includes('Parámetros')).click(), 1`); await espera(400);
await foto('c-pestanas-parametros');
await panel(); await espera(500); await plegarTodo(); await abrirSec('contenedores'); await espera(300);
await foto('c-pestanas-edicion');

await ir('estilizados/fuego-desplegables.html');
await enMarcha('prepara', 'propaga', 2500);
await foto('c-desplegables');
await ev(`[...document.querySelectorAll('.nlw-dcab')].find(b => b.textContent.includes('Simulación')).click(), 1`); await espera(700);
await foto('c-desplegables-plegado');

await ir('estilizados/fuego-columnas.html');
await enMarcha('prepara', 'propaga', 2500);
await foto('c-columnas');
await tam(560, 900); await espera(1200);
await foto('c-columnas-estrecha');
await tam(1400, 900); await espera(800);

await ir('estilizados/fuego-barras.html');
await enMarcha('prepara', 'propaga', 2000);
await foto('c-barras');
await ev(`document.querySelector('.nlw-bv .nlw-dcab').click(), 1`); await espera(700);
await foto('c-barras-plegada');
await ev(`document.querySelector('.nlw-bv .nlw-dcab').click(), 1`); await espera(500);
await tam(1400, 560); await espera(600);
await ev(`document.scrollingElement.scrollTop = 280, document.scrollingElement.dispatchEvent(new Event('scroll')), 1`); await espera(800);
await foto('c-barras-desplazada');
await tam(1400, 900); await espera(400);

await ir('estilizados/fuego-barras-derecha.html');
await enMarcha('prepara', 'propaga', 2500);
await foto('c-barras-derecha');

// ============ El mundo: oculto y con el dibujo en pausa ============
await ir('estilizados/fuego-barras.html');
await enMarcha('prepara', 'propaga', 2500);
await ev(`nlwContenedores.accionMundo('mundo-ver'), 1`); await espera(700);
await foto('p-mundo-oculto');
await panel(); await espera(500); await plegarTodo(); await abrirSec('mundo'); await espera(300);
await foto('p-mundo-panel');
await cerrarPanel(); await espera(300);
await ev(`nlwContenedores.accionMundo('mundo-ver'), 1`); await espera(500);
await ev(`nlwContenedores.pausar(true), 1`);
await enMarcha('prepara', 'propaga', 2000);
await foto('p-mundo-pausa');
await ev(`nlwContenedores.pausar(null), 1`); await espera(300);

// ============ Ajustes de un control y salida con Markdown ============
await ir('estilizados/fuego-barras.html');
await enMarcha('prepara', 'propaga', 2500);
await ev(`nlwEditor.ponerEstilo({fondo: '#e9eef5', panel: '#fbfcfe', cabecera: 'acento', botones: 'relleno', acento: '#0f766e', radio: 12}), 1`); await espera(800);
await panel(); await espera(400); await plegarTodo(); await abrirSec('aspecto'); await espera(300);
await ev(`(() => { const d = document.querySelector('.nlw-masop'); d.open = true; d.dispatchEvent(new Event('toggle')); d.scrollIntoView({block: 'start'}); return 1; })()`); await espera(400);
await foto('p-estilo-avanzado');
await cerrarPanel(); await ev(`nlwEditor.ponerEstilo({}), 1`); await espera(600);
await ev(`(() => { const ws = ${W}, E = nlwEditor;
  const mon = ws.find(w => w.type === 'monitor' && /quemada/.test(w.display || w.source));
  E.ponerAjuste(mon, 'acento', '#dc2626'); E.ponerAjuste(mon, 'fondo', '#fef2f2');
  const b = ws.find(w => w.type === 'button' && /propaga/.test(w.display || w.source));
  E.ponerAjuste(b, 'acento', '#7c3aed');
  const o = ws.find(w => w.type === 'output'); E.ponerAjuste(o, 'md', true); return 1; })()`);
await ev(`session.run('observer', 'clear-output output-print "## Resultado" output-print (word "Tras **" ticks " ticks** arden " count patches with [pcolor = red] " árboles.") output-print "" output-print "> Prueba con otra densidad."'), 1`);
await espera(1200);
await foto('p-ajustes-salida');
await panel(); await espera(400);
await ev(`(() => { const w = ${W}.find(w => w.type === 'monitor' && /quemada/.test(w.display || w.source)); nlwEditor.elegir(w); return 1; })()`); await espera(500);
await plegarTodo(); await abrirSec('control'); await espera(300);
await foto('p-ajustes-panel');

// ============ Aspectos alternativos ============
await ir('estilizados/fuego-aspectos.html');
await enMarcha('prepara', 'propaga', 3000);
await foto('a-simulacion');
await ev(`[...document.querySelectorAll('.nlw-pest')].find(p => p.textContent.includes('Parámetros')).click(), 1`); await espera(400);
await foto('a-parametros');
await panel(); await espera(400);
await ev(`(() => { const w = ${W}.find(w => w.type === 'slider'); nlwEditor.elegir(w); return 1; })()`); await espera(500);
await plegarTodo(); await abrirSec('control'); await espera(300);
await foto('a-panel');

console.log('errores en las páginas: ' + errores);
await cerrar(0);
