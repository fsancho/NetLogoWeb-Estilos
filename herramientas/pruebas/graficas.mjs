// Prueba: las gráficas enriquecidas en una página con editor: opciones del panel, capa (media, banda, último valor), zoom, descargas.
// Uso: node herramientas/pruebas/graficas.mjs <pagina> <carpeta-capturas> (la página: estilizados/graficas.html)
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
console.log('gráficas:', JSON.stringify(await ev(`${W}.filter(w => w.type === 'plot').map(w => [w.display, nlwEditor.clave(w), !!nlwGraficas.grafica(w)])`)));
// en marcha: prepara y «paso» para siempre
await ev(`document.querySelectorAll('.netlogo-button:not(.netlogo-forever-button)')[0].click()`);
await espera(800);
await ev(`document.querySelector('.netlogo-forever-button input').click()`);
await ev(`nlwEditor.ponerAjuste(${plot(0)}, 'graf', {cruz: true, ultimo: true, media: 15, banda: true, descargas: true})`);
await ev(`nlwEditor.ponerAjuste(${plot(1)}, 'graf', {histo: true, descargas: true})`);
await ev(`nlwEditor.ponerAjuste(${plot(2)}, 'graf', {tipo: 'apilada', cruz: true})`);
await espera(7000);
console.log('estado 1:', JSON.stringify(await ev(`Highcharts.charts.filter(Boolean).map(c => ({t: c.title && c.title.textStr, g: c.nlwG,
  series: c.series.map(s => s.type + (s.options.stacking ? '/' + s.options.stacking : '') + ':' + s.xData.length), capa: !!c.nlwCapa,
  medias: c.container.querySelectorAll('.nlw-media').length, bandas: c.container.querySelectorAll('.nlw-banda').length,
  ultimos: c.container.querySelectorAll('[class*=nlw-ultimo]').length, x: [c.xAxis[0].min, c.xAxis[0].max].map(Math.round), y: [c.yAxis[0].min, c.yAxis[0].max].map(Math.round)}))`)));
await foto('graf-1.png');
// el ratón sobre la primera gráfica: etiqueta compartida y cruz
const r = await ev(`(() => { const b = document.getElementById('netlogo-plot-' + ${plot(0)}.id).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
for (let k = 0; k < 6; k++) { await raton('mouseMoved', r[0] + r[2] * (0.5 + k * 0.02), r[1] + r[3] * 0.5); await espera(120); }
await espera(300);
console.log('en marcha:', JSON.stringify(await ev(`(() => { const c = nlwGraficas.grafica(${plot(0)}); const t = c.container.querySelector('.highcharts-tooltip'); return [!!t, t && t.textContent.slice(0, 160), c.hoverPoints && c.hoverPoints.length, !!c.pointer]; })()`)));
await ev(`document.querySelector('.netlogo-forever-button input').click()`);
await espera(800);
for (let k = 0; k < 6; k++) { await raton('mouseMoved', r[0] + r[2] * (0.5 + k * 0.02), r[1] + r[3] * 0.5); await espera(120); }
await espera(300);
console.log('etiqueta:', JSON.stringify(await ev(`(() => { const c = nlwGraficas.grafica(${plot(0)}); const t = c.container.querySelector('.highcharts-tooltip'); return t && t.textContent.slice(0, 160); })()`)));
await foto('graf-2-cruz.png');
// descargas
const pb = await ev(`(() => { const b = document.querySelector('#netlogo-plot-' + ${plot(0)}.id + ' .nlw-gbar button[data-g=png]'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, getComputedStyle(b.parentNode).opacity]; })()`);
console.log('botón png:', JSON.stringify(pb));
if (pb) {
  await raton('mousePressed', pb[0], pb[1]); await espera(80); await raton('mouseReleased', pb[0], pb[1]);
  await espera(300);
  await raton('mousePressed', pb[0] + 27, pb[1]); await espera(80); await raton('mouseReleased', pb[0] + 27, pb[1]);
}
await espera(2500);
const fs = readdirSync(descargas);
console.log('descargas:', fs.join(', '));
for (const f of fs) {
  if (f.endsWith('.csv')) console.log('csv:', readFileSync(join(descargas, f), 'utf8').split('\n').slice(0, 4).join(' | '));
  if (f.endsWith('.png')) writeFileSync(join(carpeta, 'graf-descargada.png'), readFileSync(join(descargas, f)));
}
await ev(`document.querySelector('.netlogo-forever-button input').click()`);
// zoom: se queda aunque NetLogo cambie el rango
await ev(`(() => { const c = nlwGraficas.grafica(${plot(2)}); c.xAxis[0].zoom(5, 25); c.showResetZoom(); c.redraw(); })()`);
await espera(3000);
console.log('zoom tras 3 s:', JSON.stringify(await ev(`(() => { const c = nlwGraficas.grafica(${plot(2)}); return [c.xAxis[0].min, c.xAxis[0].max, !!c.resetZoomButton]; })()`)));
await ev(`nlwGraficas.grafica(${plot(2)}).zoomOut()`);
await espera(600);
console.log('sin zoom:', JSON.stringify(await ev(`(() => { const c = nlwGraficas.grafica(${plot(2)}); return [c.xAxis[0].min, Math.round(c.xAxis[0].max), Math.round(c.yAxis[0].max)]; })()`)));
// ventana, escala log, apiladas al 100 %, columnas
await ev(`nlwEditor.ponerAjuste(${plot(0)}, 'graf', {ventana: 40, log: true, ultimo: true, media: 8})`);
await ev(`nlwEditor.ponerAjuste(${plot(2)}, 'graf', {tipo: 'apilada100', ultimo: true})`);
await espera(4000);
console.log('estado 2:', JSON.stringify(await ev(`Highcharts.charts.filter(Boolean).map(c => ({x: [c.xAxis[0].min, c.xAxis[0].max].map(Math.round), y: [c.yAxis[0].min, c.yAxis[0].max].map(v => v == null ? v : +v.toFixed(1)), tipo: c.yAxis[0].options.type, series: c.series.map(s => s.type + '/' + (s.options.stacking || ''))}))`)));
await foto('graf-3-ventana.png');
// quitar todo: como la página
await ev(`${W}.filter(w => w.type === 'plot').forEach(w => nlwEditor.ponerAjuste(w, 'graf', null))`);
await espera(2000);
console.log('estado 3:', JSON.stringify(await ev(`Highcharts.charts.filter(Boolean).map(c => ({g: c.nlwG, tipo: c.yAxis[0].options.type, series: c.series.map(s => s.type + '/' + (s.options.stacking || '')), capa: !!c.nlwCapa, barra: !!c.renderTo.closest('.netlogo-widget').querySelector('.nlw-gbar')}))`)));
await foto('graf-4-normal.png');
// el panel con una gráfica elegida
await ev(`nlwEditor.ponerAjuste(${plot(0)}, 'graf', {cruz: true, media: 10})`);
await ev(`document.querySelector('.nlw-boton').click()`);
await espera(400);
await ev(`nlwEditor.elegir(${plot(0)})`);
await espera(600);
await ev(`(() => { const s = [...document.querySelectorAll('.nlw-subtitulo')].find(x => x.textContent === 'Gráfica'); if (s) s.scrollIntoView({block: 'start'}); })()`);
await espera(300);
await foto('graf-5-panel.png');
// un clic en el interruptor «Último valor» del panel
await ev(`document.querySelector('[data-accion=graf-int][data-k=ultimo]').click()`);
await espera(500);
console.log('tras el clic:', JSON.stringify(await ev(`nlwEditor.ajustes(${plot(0)}).graf`)));
console.log('errores:', errores);
await cerrar(0);
