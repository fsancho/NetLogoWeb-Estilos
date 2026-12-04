// Prueba: el mundo oculto (lo de debajo sube o lo de la derecha se corre) y el dibujo en pausa (botón de su esquina,
// velocidad y reparto del tiempo de cada fotograma, recargar con lo guardado).
// Uso: node herramientas/pruebas/mundo.mjs <pagina> <carpeta-capturas> (la página: estilizados/fuego-barras.html)
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const [pagina, carpeta] = process.argv.slice(2);
const navegador = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let PUERTO = 0;   // lo elige Chrome y lo escribe en DevToolsActivePort de su perfil
const perfil = join(process.env.TEMP, 'nlw-mundo-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', '--allow-file-access-from-files',
  '--window-size=1400,1000', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
const cerrar = async c => {
  const fin = new Promise(r => chrome.once('exit', r));
  try { chrome.kill(); } catch { }
  await Promise.race([fin, espera(3000)]); await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
  process.exit(c);
};
let tabs = null;
for (let i = 0; i < 120 && !tabs; i++) { await espera(250); try { PUERTO = PUERTO || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json(); } catch { } }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = {}; let errores = 0;
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(m.params.type)) {
    const t = m.params.args.map(a => a.value ?? a.description ?? '').join(' ');
    if (!/accessibility/.test(t)) { errores++; if (errores < 15) console.log('consola ' + m.params.type + ': ' + t.slice(0, 300)); }
  }
  if (m.method === 'Runtime.exceptionThrown') { errores++; if (errores < 15) console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 400)); }
  if (m.method === 'Page.javascriptDialogOpening') { console.log('DIÁLOGO: ' + m.params.message); cmd('Page.handleJavaScriptDialog', { accept: true }); }
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description ?? r.exceptionDetails?.text; };
const foto = async (n) => {
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(carpeta, n), Buffer.from(shot.data, 'base64')); console.log('captura: ' + n);
};
const raton = async (type, x, y) => cmd('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
const listo = async () => {
  await espera(800);
  for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget') && document.readyState === 'complete'`)) break; }
  await espera(3000);
};

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
await listo();

const W = `session.widgetController.widgets()`;
// dónde se ve cada control (rectángulo en la página), el alto del contenedor y lo que dice contenedores.js
const ESTADO = `JSON.stringify((() => {
  const r = w => { const e = document.querySelector('.netlogo-widget-container > [id$="-' + w.id + '"].netlogo-widget');
    if (!e) return null; const b = e.getBoundingClientRect(); return getComputedStyle(e).display === 'none' ? 'oculto' : [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
  const ws = ${W}, v = ws.find(w => w.type === 'view'), p = ws.find(w => w.type === 'plot'), o = ws.find(w => w.type === 'output');
  return {mundo: r(v), grafica: r(p), salida: r(o), alto: document.querySelector('.netlogo-widget-container').offsetHeight,
    estado: nlwContenedores.mundo(), cfg: nlwContenedores.config().mundo || null, clase: document.documentElement.classList.contains('nlw-mundo-oculto')};
})())`;
const pulsar = t => ev(`(() => { const b = [...document.querySelectorAll('.netlogo-button')].find(b => b.textContent.trim().startsWith(${JSON.stringify(t)})); const i = b.querySelector('input'); (i || b).click(); return 1; })()`);
const lienzo = `(() => { const c = document.querySelector('.netlogo-view-container canvas'); const d = c.toDataURL(); let h = 0; for (let i = 0; i < d.length; i += 7) h = (h * 31 + d.charCodeAt(i)) | 0; return h; })()`;
const ticks = `world.ticker.tickCount()`;

console.log('1 al cargar:', await ev(ESTADO));
await pulsar('prepara'); await espera(500);
await pulsar('propaga'); await espera(1500); await pulsar('propaga'); await espera(400);

// 2: ocultar
await ev(`nlwContenedores.accionMundo('mundo-ver'), 1`); await espera(600);
console.log('2 oculto:', await ev(ESTADO));
await foto('mundo-1-oculto.png');
// 2b y 2c: si lo de debajo no cabe en el ancho del mundo (la gráfica, 120 px más ancha), se corre lo de la derecha,
// pero solo si así no choca con nada: con la salida de 300 px de alto, se corre; con la de siempre (644), chocaría
// con la gráfica: no se mueve nada
const cambia = (dw, dh) => ev(`(() => { const ws = ${W}, p = ws.find(w => w.type === 'plot'), o = ws.find(w => w.type === 'output');
  p.width += ${dw}; o.height += ${dh}; session.widgetController.ractive.update(); nlwContenedores.refrescar(); return 1; })()`);
await cambia(120, -344); await espera(600);
console.log('2b ancha, salida corta:', await ev(ESTADO));
await foto('mundo-1b-corrido.png');
await cambia(0, 344); await espera(600);
console.log('2c ancha, salida alta:', await ev(ESTADO));
await cambia(-120, 0); await espera(400);
// 3: en modo edición se ve, atenuado
await ev(`document.querySelector('.nlw-boton').click(), 1`); await espera(600);
console.log('3 editando:', await ev(ESTADO));
console.log('  panel:', await ev(`(() => { const b = document.querySelector('.nlw-sec-cab[data-sec=mundo]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click();
  const s = [...document.querySelectorAll('.nlw-panel [data-accion^=mundo-]')]; return s.map(x => x.dataset.accion + ':' + x.classList.contains('si')).join(' '); })()`));
await foto('mundo-2-editando.png');
await ev(`document.querySelector('.nlw-cerrar').click(), 1`); await espera(500);
console.log('  al cerrar:', await ev(ESTADO));
// 4: otra vez visible
await ev(`nlwContenedores.accionMundo('mundo-ver'), 1`); await espera(600);
console.log('4 visible:', await ev(ESTADO));

// 5: el dibujo en pausa: el lienzo no cambia mientras corre; la velocidad (ticks en 4 s) con y sin dibujo
const correr = async ms => { const t0 = await ev(ticks), h0 = await ev(lienzo); await pulsar('propaga'); await espera(ms); await pulsar('propaga'); await espera(300);
  return { ticks: (await ev(ticks)) - t0, lienzoIgual: h0 === await ev(lienzo) }; };
await pulsar('prepara'); await espera(600);
console.log('5 con dibujo:', JSON.stringify(await correr(4000)));
await ev(`nlwContenedores.accionMundo('mundo-dibujar'), 1`); await espera(300);
console.log('  estado:', JSON.stringify(await ev(`nlwContenedores.mundo()`)), 'botón:', await ev(`(() => { const b = document.querySelector('.nlw-mundo-b'); return b ? b.textContent + '|' + b.className + '|' + getComputedStyle(b).opacity : 'no hay'; })()`));
await pulsar('prepara'); await espera(600);
console.log('  sin dibujo:', JSON.stringify(await correr(4000)));
await foto('mundo-3-pausa.png');
// 5b: velocidad al máximo y la misma semilla: cuánto tarda en apagarse el fuego, con dibujo y en pausa
const hastaElFinal = async () => {
  await ev(`session.widgetController.ractive.set('speed', 1), session.setGlobal('semilla', 7), 1`);
  await pulsar('prepara'); await espera(500);
  const t0 = Date.now(); await pulsar('propaga');
  for (let i = 0; i < 600; i++) { await espera(50); if (!(await ev(`!!document.querySelector('.netlogo-forever-button.netlogo-active')`))) break; }
  return { ms: Date.now() - t0, ticks: await ev(ticks) };
};
await ev(`nlwContenedores.pausar(false), 1`);
const conD = [await hastaElFinal(), await hastaElFinal()];
await ev(`nlwContenedores.pausar(true), 1`);
const sinD = [await hastaElFinal(), await hastaElFinal()];
console.log('  velocidad:', await ev(`JSON.stringify({speed: session.widgetController.speed(), cadaFotograma: session.drawEveryFrame})`));
console.log('5b al máximo, hasta apagarse:', JSON.stringify({ conDibujo: conD, enPausa: sinD }));
// reparto del tiempo en una ejecución al máximo: el modelo (runForevers), recoger los cambios (_performUpdate, sin
// el pintado), pintar (repaint de NetLogo Web) y los controles (updateWidgets)
console.log('  reparto (ms):', await ev(`(async () => {
  const t = {modelo: 0, actualizar: 0, pintar: 0, controles: 0, fotogramas: 0}, wc = session.widgetController, vc = wc.viewController;
  const medir = (o, k, n) => { const f = o[k]; o[k] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { t[n] += performance.now() - a; } }; return () => { o[k] = f; }; };
  const quitar = [medir(wc, 'runForevers', 'modelo'), medir(session, '_performUpdate', 'actualizar'), medir(wc, 'updateWidgets', 'controles')];
  quitar.push(medir(vc, 'repaint', 'pintar'));
  nlwContenedores.pausar(false); wc.ractive.set('speed', 1); session.setGlobal('semilla', 7);
  const b = n => [...document.querySelectorAll('.netlogo-button')].find(x => x.textContent.trim().startsWith(n));
  b('prepara').click(); await new Promise(r => setTimeout(r, 400));
  Object.keys(t).forEach(k => t[k] = 0);
  const cuenta = () => { t.fotogramas++; if (document.querySelector('.netlogo-forever-button.netlogo-active')) requestAnimationFrame(cuenta); };
  const t0 = performance.now(); b('propaga').querySelector('input').click(); requestAnimationFrame(cuenta);
  while (document.querySelector('.netlogo-forever-button.netlogo-active') || performance.now() - t0 < 300) await new Promise(r => setTimeout(r, 50));
  const total = performance.now() - t0; quitar.reverse().forEach(f => f());
  t.actualizar -= t.pintar;   // _performUpdate incluye el pintado
  Object.keys(t).forEach(k => t[k] = Math.round(t[k])); t.total = Math.round(total); t.ticks = world.ticker.tickCount();
  return JSON.stringify(t); })()`));
await ev(`session.widgetController.ractive.set('speed', 0), session.setGlobal('semilla', 0), nlwContenedores.pausar(true), 1`);
await pulsar('prepara'); await espera(500); await pulsar('propaga'); await espera(1500); await pulsar('propaga'); await espera(300);
await foto('mundo-3b-pausa-atenuado.png');
// 6: el botón de la esquina, con el ratón de verdad: reanuda y dibuja
const [bx, by] = await ev(`(() => { const r = document.querySelector('.nlw-mundo-b').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
const h1 = await ev(lienzo);
await raton('mouseMoved', bx, by); await espera(200); await raton('mousePressed', bx, by); await espera(90); await raton('mouseReleased', bx, by); await espera(500);
console.log('6 botón:', JSON.stringify(await ev(`nlwContenedores.mundo()`)), 'redibujado:', h1 !== await ev(lienzo), 'ticks sin tocar:', await ev(ticks));
await raton('mouseMoved', bx - 150, by + 150); await espera(300);
await foto('mundo-4-reanudado.png');
await raton('mouseMoved', bx, by); await espera(300);
console.log('  al pasar:', await ev(`(() => { const b = document.querySelector('.nlw-mundo-b'); return b.title + '|' + getComputedStyle(b).opacity; })()`));

// 7: recargar: lo del modelo (pausado y oculto) se conserva; va en la nota
await ev(`nlwContenedores.accionMundo('mundo-ver'), 1`); await espera(300);
console.log('7 nota:', await ev(`(nlwContenedores.nota() || '').match(/"mundo":\\{[^}]*\\}/)?.[0] || 'sin mundo'`));
await cmd('Page.reload', {}); await listo();
console.log('  recargado:', await ev(ESTADO));
await foto('mundo-5-recargado.png');
// 8: restablecer disposición: vuelve a lo de la nota (sin mundo)
await ev(`nlwContenedores.restablecer(), 1`); await espera(600);
console.log('8 restablecido:', await ev(ESTADO));
console.log('errores:', errores);
await cerrar(0);
