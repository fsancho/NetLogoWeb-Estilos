// Prueba: la serie acumulada y las anotaciones (del panel y de lápices @), y que clear-all quita las de @.
// Uso: node herramientas/pruebas/notas.mjs <pagina> <carpeta-capturas> (la página: estilizados/graficas.html)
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
await ev(`nlwEditor.ponerAjuste(${plot(0)}, 'graf', Object.assign({}, nlwEditor.ajustes(${plot(0)}).graf, {acum: true}))`);
// una anotación desde el panel, en el tick 60
await ev(`document.querySelector('.nlw-boton').click()`); await espera(400);
await ev(`nlwEditor.elegir(${plot(0)})`); await espera(500);
await ev(`(() => { document.querySelector('.nlw-panel [data-nota=x]').value = '60'; document.querySelector('.nlw-panel [data-nota=t]').value = 'política nueva'; document.querySelector('[data-accion=graf-nota-mas]').click(); })()`); await espera(500);
// y otra sin tick: la del tick de ahora (0)
await ev(`(() => { document.querySelector('.nlw-panel [data-nota=t]').value = 'inicio'; document.querySelector('[data-accion=graf-nota-mas]').click(); })()`); await espera(500);
console.log('notas guardadas:', await ev(`JSON.stringify(nlwEditor.ajustes(${plot(0)}).graf.notas)`));
await ev(`(() => { const s = [...document.querySelectorAll('.nlw-subtitulo')].find(x => x.textContent === 'Anotaciones'); s.scrollIntoView({block: 'center'}); })()`); await espera(300);
await foto('notas-panel.png');
await ev(`document.querySelector('.nlw-cerrar').click()`); await espera(300);
await ev(`document.querySelectorAll('.netlogo-button:not(.netlogo-forever-button)')[0].click()`); await espera(600);
await ev(`document.querySelector('.netlogo-forever-button input').click()`);
await espera(14000);
await ev(`document.querySelector('.netlogo-forever-button input').click()`); await espera(500);
console.log('estado:', await ev(E));
await foto('notas-acum.png');
console.log('csv:', await ev(`(() => { const c = nlwGraficas.grafica(${plot(2)}); return c.series.filter(s => s.xData.length).map(s => s.name).join(); })()`));
// sin acumulada: el segundo eje se va
await ev(`nlwEditor.ponerAjuste(${plot(0)}, 'graf', Object.assign({}, nlwEditor.ajustes(${plot(0)}).graf, {acum: false}))`); await espera(500);
console.log('sin acum:', await ev(`(() => { const c = nlwGraficas.grafica(${plot(0)}); return [c.yAxis.length, c.container.querySelectorAll('.nlw-acum').length, c.container.querySelectorAll('.nlw-nota').length]; })()`));
// prepara: las de @ se van (clear-all), las del panel se quedan
await ev(`document.querySelectorAll('.netlogo-button:not(.netlogo-forever-button)')[0].click()`); await espera(1000);
console.log('tras prepara:', await ev(E));
console.log('errores:', errores);
await cerrar(0);
