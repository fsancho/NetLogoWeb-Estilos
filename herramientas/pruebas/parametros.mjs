// Prueba: las opciones de cada vista (burbujas, tarta, indicador, radar, cajas) y de la banda, también en el panel.
// Uso: node herramientas/pruebas/parametros.mjs <pagina> <carpeta-capturas> (la página: estilizados/graficas.html)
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
// 1: burbujas verdes/naranjas, todas iguales, 20 puntos; tarta llena con valores; indicador 0..250
await pon(0, {tipo: 'burbujas', burbN: 20, ejeX: 'verdes', ejeY: 'naranjas', tam: '-'});
await pon(1, {histo: true, tipo: 'tarta', hueco: 'lleno', etiquetas: 'valor'});
await pon(2, {tipo: 'indicador', indMin: 0, indMax: 250});
await espera(3000);
console.log('1:', await ev(`JSON.stringify({burb: (() => { const v = ${V(0)}; return [v.series[0].points.length, v.xAxis[0].axisTitle.textStr, v.yAxis[0].axisTitle.textStr, new Set(v.series[0].points.map(p => Math.round(p.marker ? 0 : p.dlBox ? 0 : (p.graphic && p.graphic.attr('width')) || 0))).size, v.subtitle.textStr]; })(),
  tarta: (() => { const v = ${V(1)}; return [v.series[0].options.innerSize || v.options.plotOptions.pie.innerSize, v.series[0].points[0].dataLabel && v.series[0].points[0].dataLabel.textStr]; })(),
  ind: (() => { const v = ${V(2)}; return [v.yAxis[0].min, v.yAxis[0].max]; })()})`));
await foto('param-1.png');
// 2: tarta sin etiquetas y anillo; cajas sin punto; radar sin media; burbujas con su número desde la ventana
await pon(0, {tipo: 'caja', cajaAhora: 'no'});
await pon(1, {histo: true, tipo: 'tarta', etiquetas: 'no'});
await pon(2, {tipo: 'radar', radarMedia: 'no'});
await espera(2500);
console.log('2:', await ev(`JSON.stringify({caja: ${V(0)}.series.map(s => s.type).join(), tarta: [${V(1)}.options.plotOptions.pie.innerSize, ${V(1)}.series[0].points.filter(p => p.dataLabel && p.dataLabel.visibility !== 'hidden' && p.dataLabel.opacity !== 0).length], radar: ${V(2)}.series.map(s => s.name).join()})`));
await foto('param-2.png');
// 3: banda de 5 puntos con media de 30, en la primera
await pon(0, {media: 30, banda: true, bandaN: 5});
await pon(1, {histo: true}); await pon(2, {});
await espera(2500);
console.log('3:', await ev(`(() => { const c = nlwGraficas.grafica(${plot(0)}); return [c.container.querySelectorAll('.nlw-banda').length, c.container.querySelectorAll('.nlw-media').length]; })()`));
await foto('param-3.png');
// el panel: con burbujas en la primera, los selectores de lápices; cambiar el eje horizontal desde el panel
await pon(0, {tipo: 'burbujas'}); await espera(500);
await ev(`document.querySelector('.nlw-boton').click()`); await espera(300);
await ev(`nlwEditor.elegir(${plot(0)})`); await espera(500);
console.log('panel:', await ev(`JSON.stringify(['burbN', 'ejeX', 'ejeY', 'tam'].map(k => { const e = document.querySelector('.nlw-panel [data-graf=' + k + ']'); return e ? (e.options ? [...e.options].map(o => o.value).join('|') : 'num:' + e.placeholder) : null; }))`));
await ev(`(() => { const e = document.querySelector('.nlw-panel [data-graf=ejeX]'); e.value = 'azules'; e.dispatchEvent(new Event('change', {bubbles: true})); })()`); await espera(800);
console.log('tras elegir:', await ev(`JSON.stringify([nlwEditor.ajustes(${plot(0)}).graf, ${V(0)}.xAxis[0].axisTitle.textStr, !!document.querySelector('.nlw-panel [data-graf=ejeX]')])`));
await ev(`(() => { const s = document.querySelector('.nlw-panel [data-graf=ejeX]'); s.scrollIntoView({block: 'center'}); })()`); await espera(300);
await foto('param-panel.png');
// «Todas las gráficas» con burbujas: el número sí, los lápices no
console.log('todas:', await ev(`(() => { const h = nlwGraficas.seccionPagina(); nlwEditor.cambiarEstilo('grafs', {tipo: 'burbujas'}); const h2 = nlwGraficas.seccionPagina(); nlwEditor.cambiarEstilo('grafs', ''); return [h2.includes('data-grafp="burbN"'), h2.includes('data-grafp="ejeX"')]; })()`));
console.log('errores:', errores);
await cerrar(0);
