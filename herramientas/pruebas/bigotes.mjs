// Prueba: los bigotes a 1,5 × RIC y los atípicos de la vista de cajas (con un lápiz temporal de valores extremos).
// Uso: node herramientas/pruebas/bigotes.mjs <pagina> <carpeta-capturas> (la página: estilizados/graficas.html)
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
const pon = (n, o) => ev(`nlwEditor.ponerAjuste(${plot(n)}, 'graf', ${JSON.stringify(o)})`);
const V = n => `nlwGraficas.vista(${plot(n)})`;
await pon(0, {tipo: 'caja', bigotes: 'ric'});
await pon(1, {histo: true, tipo: 'caja', bigotes: 'ric'});
await pon(2, {tipo: 'caja', bigotes: 'ric'});
await espera(3500);
const R = `JSON.stringify([0, 1, 2].map(n => { const v = nlwGraficas.vista(session.widgetController.widgets().filter(w => w.type === 'plot')[n]); if (!v) return null; const b = v.series.find(s => s.type === 'boxplot'), a = v.series.find(s => s.name === 'atípico');
  return {series: v.series.map(s => s.name + ':' + s.points.length).join(), cajas: b.points.map(p => { const d = 1.5 * (p.q3 - p.q1); return [+p.low.toFixed(1), +p.q1.toFixed(1), +p.q3.toFixed(1), +p.high.toFixed(1), p.low >= p.q1 - d - 1e-9 && p.high <= p.q3 + d + 1e-9]; }),
    fuera: a ? a.points.every(q => { const p = b.points[q.x]; const d = 1.5 * (p.q3 - p.q1); return q.y < p.q1 - d || q.y > p.q3 + d; }) : null}; }))`;
console.log('ric:', await ev(R.replace(/\$\{V\}\(n\)/g, '')));
await foto('bigotes-1.png');
await pon(0, {tipo: 'caja', bigotes: 'ric', cajaAhora: 'no'}); await pon(2, {tipo: 'caja', bigotes: 'ric', cajaAhora: 'no'});
await espera(15000);
console.log('más tarde:', await ev(R.replace(/\$\{V\}\(n\)/g, '')));
await foto('bigotes-2.png');
await ev(`document.querySelector('.netlogo-forever-button input').click()`); await espera(800);
await ev(`session.run('observer', 'set-current-plot "Riqueza media por grupo" create-temporary-plot-pen "prueba" set-plot-pen-color violet foreach n-values 60 [i -> i] [i -> plotxy i (100 + random 12)] plotxy 61 175 plotxy 62 30 plotxy 63 160')`);
await espera(2500);
console.log('con prueba:', await ev(`JSON.stringify(nlwGraficas.vista(${plot(0)}).series.map(s => s.name + ':' + s.points.map(p => p.y != null && s.name === 'atípico' ? p.x + '/' + p.y : '').filter(Boolean).join(' ')))`));
await foto('bigotes-3.png');
await pon(0, {tipo: 'caja'}); await pon(1, {histo: true, tipo: 'caja'}); await pon(2, {tipo: 'caja'}); await espera(2000);
console.log('min-max:', await ev(`JSON.stringify([0, 1, 2].map(n => nlwGraficas.vista(session.widgetController.widgets().filter(w => w.type === 'plot')[n]).series.map(s => s.name).join()))`));
await pon(0, {tipo: 'caja', bigotes: 'ric'}); await espera(400);
await ev(`document.querySelector('.nlw-boton').click()`); await espera(300);
await ev(`nlwEditor.elegir(${plot(0)})`); await espera(500);
console.log('panel:', await ev(`(() => { const e = document.querySelector('.nlw-panel [data-graf=bigotes]'); return e ? e.value + ' | ' + [...e.options].map(o => o.text).join(' / ') : 'no está'; })()`));
console.log('errores:', errores);
await cerrar(0);
