// Prueba: filas y las vistas de resumen (tarta, indicador, radar, cajas, burbujas), y que al quitarlas todo vuelve.
// Uso: node herramientas/pruebas/vistas.mjs <pagina> <carpeta-capturas> (la página: estilizados/graficas.html)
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
const tipo = (n, t) => ev(`nlwEditor.ponerAjuste(${plot(n)}, 'graf', Object.assign({}, nlwEditor.ajustes(${plot(n)}).graf, {tipo: '${t}'}))`);
const estado = () => ev(`JSON.stringify([0, 1, 2].map(n => { const w = session.widgetController.widgets().filter(w => w.type === 'plot')[n]; const c = nlwGraficas.grafica(w), v = nlwGraficas.vista(w);
  return {tipo: (nlwEditor.ajustes(w).graf || {}).tipo, girada: c.inverted, oculta: c.container.style.visibility, vista: v ? v.series.map(s => s.type + ':' + s.points.length).join() + (v.subtitle && v.subtitle.textStr ? ' «' + v.subtitle.textStr + '»' : '') : null,
    divs: c.renderTo.querySelectorAll('.nlw-vista').length}; }))`);
await ev(`document.querySelectorAll('.netlogo-button:not(.netlogo-forever-button)')[0].click()`); await espera(600);
await ev(`document.querySelector('.netlogo-forever-button input').click()`); await espera(4000);
const rondas = [['radar', 'caja', 'tarta'], ['indicador', 'filas', 'burbujas'], ['caja', 'tarta', 'filas']];
for (let k = 0; k < rondas.length; k++) {
  for (let n = 0; n < 3; n++) await tipo(n, rondas[k][n]);
  await espera(4000);
  console.log('ronda ' + (k + 1) + ':', await estado());
  await foto('vistas-' + (k + 1) + '.png');
  if (k === 2) console.log('titulo:', await ev(`(() => { const t = Highcharts.charts.filter(c => c && c.inverted && c.xAxis[0].axisTitle).map(c => c.xAxis[0].axisTitle.element.outerHTML); return JSON.stringify(t); })()`));
}
for (let n = 0; n < 3; n++) await tipo(n, '');
await espera(1500);
console.log('sin tipo:', await estado());
await foto('vistas-0.png');
console.log('errores:', errores);
await cerrar(0);
