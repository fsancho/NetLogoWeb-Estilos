// Prueba: la serie de diferencias (sola, con la acumulada, suavizada desde el panel).
// Uso: node herramientas/pruebas/dif.mjs <pagina> <carpeta-capturas> (la página: estilizados/graficas.html)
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
const E = `JSON.stringify(Highcharts.charts.filter(Boolean).map(c => ({g: c.nlwG && Object.keys(c.nlwG).join(), series: c.series.map(s => s.name + ':' + s.type + (s.options.showInLegend === false ? '(oculta)' : '')).join(' | '),
  notas: c.container.querySelectorAll('.nlw-nota').length, textos: [...c.container.querySelectorAll('.nlw-nota-texto')].map(t => t.textContent).join(' / '),
  acum: c.container.querySelectorAll('.nlw-acum').length, eje2: c.get('nlw-acum') ? [Math.round(c.get('nlw-acum').min), Math.round(c.get('nlw-acum').max)] : null,
  leyenda: [...c.container.querySelectorAll('.highcharts-legend-item')].map(l => l.textContent).join(',')})))`;
const D = `JSON.stringify(Highcharts.charts.filter(Boolean).map(c => ({g: c.nlwG && Object.keys(c.nlwG).join(),
  ejes: c.yAxis.map(a => (a.options.id || 'y') + '[' + Math.round(a.min) + ',' + Math.round(a.max) + ']').join(' '),
  acum: c.container.querySelectorAll('.nlw-acum').length, dif: c.container.querySelectorAll('.nlw-dif').length})))`;
const pon = (n, o) => ev(`nlwEditor.ponerAjuste(${plot(n)}, 'graf', Object.assign({}, nlwEditor.ajustes(${plot(n)}).graf, ${JSON.stringify(o)}))`);
await pon(0, {dif: true, media: 0, banda: false}); await pon(2, {dif: true, tipo: ''});
await ev(`document.querySelectorAll('.netlogo-button:not(.netlogo-forever-button)')[0].click()`); await espera(600);
await ev(`document.querySelector('.netlogo-forever-button input').click()`);
await espera(10000);
console.log('dif:', await ev(D));
await foto('dif-1.png');
// suavizadas desde el panel: el campo difMedia de la gráfica elegida
await ev(`document.querySelector('.nlw-boton').click()`); await espera(300);
await ev(`nlwEditor.elegir(${plot(0)})`); await espera(400);
console.log('campo:', await ev(`(() => { const i = document.querySelector('.nlw-panel [data-graf=difMedia]'); if (!i) return 'no está'; i.value = '12'; i.dispatchEvent(new Event('change', {bubbles: true})); return 'ok'; })()`));
await ev(`document.querySelector('.nlw-cerrar').click()`); await espera(300);
await pon(2, {difMedia: 8}); await espera(2500);
console.log('suave:', await ev(`JSON.stringify([nlwEditor.ajustes(${plot(0)}).graf.difMedia, nlwEditor.ajustes(${plot(2)}).graf.difMedia, Highcharts.charts.filter(Boolean).map(c => c.get('nlw-dif') ? [Math.round(c.get('nlw-dif').min*10)/10, Math.round(c.get('nlw-dif').max*10)/10] : null)])`));
await foto('dif-suave.png');
await pon(0, {acum: true}); await espera(2500);
console.log('dif+acum:', await ev(D));
await foto('dif-2.png');
await ev(`document.querySelector('.netlogo-forever-button input').click()`); await espera(500);
await pon(0, {dif: false, acum: false}); await pon(2, {dif: false}); await espera(600);
console.log('sin:', await ev(D));
console.log('panel:', await ev(`(() => { document.querySelector('.nlw-boton').click(); nlwEditor.elegir(${plot(0)}); return !!document.querySelector('.nlw-panel [data-graf=dif], .nlw-panel [data-k=dif], .nlw-panel [data-v=dif]') || document.querySelector('.nlw-panel').textContent.includes('Serie de diferencias'); })()`));
console.log('errores:', errores);
await cerrar(0);
