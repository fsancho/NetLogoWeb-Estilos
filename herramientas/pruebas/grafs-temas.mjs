// Prueba: las opciones de TODAS las gráficas (estilo.grafs): van en los temas y no se pierden las de cada gráfica.
// Uso: node herramientas/pruebas/grafs-temas.mjs <pagina> <carpeta-capturas> (la página: estilizados/graficas.html)
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const [pagina, carpeta] = process.argv.slice(2);
const navegador = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let PUERTO = 0;   // lo elige Chrome (uno libre) y lo escribe en DevToolsActivePort de su perfil: así no chocan dos a la vez
const perfil = join(process.env.TEMP, 'nlw-graf-' + process.pid + '-' + Date.now().toString(36));
const descargas = join(process.env.TEMP, 'nlw-desc-' + process.pid);
mkdirSync(descargas, { recursive: true });
const chrome = spawn(navegador, ['--headless=new', `--remote-debugging-port=0`, '--allow-file-access-from-files',
  '--window-size=1400,1000', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
const cerrar = async c => {
  const fin = new Promise(r => chrome.once('exit', r));
  try { chrome.kill(); } catch { }
  await Promise.race([fin, espera(3000)]); await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
  try { rmSync(descargas, { recursive: true, force: true }); } catch { }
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
const raton = async (type, x, y) => cmd('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: descargas });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
await espera(800);
for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget') && document.readyState === 'complete'`)) break; }
await espera(3000);

const W = `session.widgetController.widgets()`;
const plot = n => `${W}.filter(w => w.type === 'plot')[${n}]`;
const G = `JSON.stringify(Highcharts.charts.filter(Boolean).map(c => c.nlwG))`;
console.log('al cargar:', await ev(G));
await ev(`document.querySelector('.nlw-boton').click()`); await espera(400);
await ev(`(() => { const c = document.querySelector('.nlw-sec-cab[data-sec=temas]'); if (c.parentNode.classList.contains('nlw-plegada')) c.click(); })()`);
await ev(`[...document.querySelectorAll('.nlw-tema-b')].find(b => b.textContent.trim() === 'Aula').click()`); await espera(800);
console.log('Aula:', await ev(`JSON.stringify(nlwEditor.estilo().grafs)`), await ev(G), 'activa:', await ev(`[...document.querySelectorAll('.nlw-tema.si')].map(t => t.textContent.trim()).join()`));
// «Todas las gráficas» en Más opciones: banda para todas
await ev(`(() => { const c = document.querySelector('.nlw-sec-cab[data-sec=aspecto]'); if (c.parentNode.classList.contains('nlw-plegada')) c.click(); const d = document.querySelector('.nlw-masop'); d.open = true; })()`); await espera(300);
await ev(`document.querySelector('[data-accion=grafp-int][data-k=banda]').click()`); await espera(500);
await ev(`(() => { const t = document.querySelector('select[data-grafp=tipo]'); t.value = 'linea'; t.dispatchEvent(new Event('change', {bubbles: true})); })()`); await espera(500);
console.log('banda y líneas para todas:', await ev(`JSON.stringify(nlwEditor.estilo().grafs)`), await ev(G), 'activa:', await ev(`[...document.querySelectorAll('.nlw-tema.si')].map(t => t.textContent.trim()).join() || 'ninguna'`));
await ev(`(() => { const s = [...document.querySelectorAll('.nlw-subtitulo')].find(x => x.textContent === 'Todas las gráficas'); s.scrollIntoView({block: 'start'}); })()`); await espera(300);
await foto('grafs-panel.png');
// en una sola gráfica: sin banda (aunque la pongan todas)
await ev(`nlwEditor.elegir(${plot(0)})`); await espera(500);
await ev(`document.querySelector('[data-accion=graf-int][data-k=banda]').click()`); await espera(500);
console.log('gráfica 1 sin banda:', await ev(`JSON.stringify(nlwEditor.ajustes(${plot(0)}).graf)`), await ev(G));
await ev(`document.querySelector('[data-accion=graf-int][data-k=banda]').click()`); await espera(500);
console.log('otra vez como todas:', await ev(`JSON.stringify(nlwEditor.ajustes(${plot(0)}).graf)`));
// otro tema sin opciones de gráficas: se van las de todas, quedan las de cada gráfica
await ev(`[...document.querySelectorAll('.nlw-tema-b')].find(b => b.textContent.trim() === 'Profesional').click()`); await espera(800);
console.log('Profesional:', await ev(`JSON.stringify(nlwEditor.estilo().grafs)`), await ev(G));
await ev(`[...document.querySelectorAll('.nlw-tema-b')].find(b => b.textContent.trim() === 'Consola').click()`); await espera(1500);
await ev(`document.querySelector('.nlw-cerrar').click()`); await espera(300);
await ev(`document.querySelectorAll('.netlogo-button:not(.netlogo-forever-button)')[0].click()`); await espera(600);
await ev(`document.querySelector('.netlogo-forever-button input').click()`); await espera(6000);
const r = await ev(`(() => { const b = document.getElementById('netlogo-plot-' + ${plot(0)}.id).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
for (let k = 0; k < 6; k++) { await raton('mouseMoved', r[0] + r[2] * (0.55 + k * 0.02), r[1] + r[3] * 0.45); await espera(120); }
await espera(300);
console.log('Consola:', await ev(G));
await foto('grafs-consola.png');
console.log('errores:', errores);
await cerrar(0);
