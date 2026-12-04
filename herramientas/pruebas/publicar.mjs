// Prueba de «Publicar»: abrir un modelo en abrir.html, poner opciones, exportar la página, abrirla sola y en un iframe.
// Uso: node herramientas/pruebas/publicar.mjs <abrir.html> <carpeta-capturas> <modelo.nlogox>
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve, basename } from 'node:path';

const [pagina, carpeta, nlogox] = process.argv.slice(2);
const navegador = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let PUERTO = 0;   // lo elige Chrome (uno libre) y lo escribe en DevToolsActivePort de su perfil: así no chocan dos a la vez
const perfil = join(process.env.TEMP, 'nlw-pub-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn(navegador, ['--headless=new', `--remote-debugging-port=0`, '--allow-file-access-from-files',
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
let id = 0; const pend = {};
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(m.params.type)) {
    const t = m.params.args.map(a => a.value ?? a.description ?? '').join(' ');
    if (!/accessibility/.test(t)) console.log('consola ' + m.params.type + ': ' + t.slice(0, 300));
  }
  if (m.method === 'Runtime.exceptionThrown') console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description ?? r.exceptionDetails?.text; };
const listo = async (sel = '.netlogo-widget') => {
  await espera(800);
  for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('${sel}') && document.readyState === 'complete'`)) break; }
  await espera(3500);
};
const foto = async (n) => {
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(carpeta, n), Buffer.from(shot.data, 'base64')); console.log('captura: ' + n);
};
const ir = async (f) => { await cmd('Page.navigate', { url: pathToFileURL(resolve(f)).href }); };

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await ir(pagina); await listo();
await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(readFileSync(nlogox, 'utf8'))}], ${JSON.stringify(basename(nlogox))})); 1`);
await listo();

// 1: la sección del panel, con las opciones cambiadas desde sus botones
console.log('1 panel:', await ev(`(async () => { const s = ms => new Promise(r => setTimeout(r, ms));
  document.querySelector('.nlw-boton').click(); await s(400);
  const cab = document.querySelector('.nlw-sec-cab[data-sec=publicar]'); if (!cab) return 'sin sección';
  if (cab.parentNode.classList.contains('nlw-plegada')) cab.click();
  document.querySelector('.nlw-sec-cab[data-sec=disposicion]').click();
  const b = sel => document.querySelector('.nlw-panel ' + sel);
  b('[data-accion=pub-consola]').click(); await s(150);
  b('[data-accion=pub-incrustada]').click(); await s(150);
  b('.nlw-plegable:has([data-sec=publicar]) details').open = true; await s(100);
  b('.nlw-sec-cab[data-sec=publicar]').scrollIntoView();
  return JSON.stringify(nlwContenedores.config().publicar) + ' | nota: ' + (nlwContenedores.nota() || '').includes('"publicar"'); })()`));
await foto('pub-1-panel.png');

// 2: la página exportada
const html = await ev(`nlwAbrir.pagina()`);
if (typeof html !== 'string' || html.length < 1e6) { console.log('2 exportar: FALLO', String(html).slice(0, 300)); await cerrar(1); }
const salida = join(carpeta, 'publicada.html');
writeFileSync(salida, html);
console.log('2 exportada:', (html.length / 1e6).toFixed(2), 'MB; abrir.js:', html.includes('data-estilo="abrir.js"'), '; nuevos.js:', html.includes('data-estilo="nuevos.js"'),
  '; publicado:', (html.match(/data-estilo="publicado/g) || []).length, '; empieza:', html.slice(0, 40));

// 3: abrirla sola
await ir(salida); await listo();
const comoSe = () => ev(`({clases: [...document.documentElement.classList].filter(c => /publicado|incrustada|solo/.test(c)).join(' '),
  boton: !!document.querySelector('.nlw-boton'), panel: !!document.querySelector('.nlw-panel'), portada: !!document.querySelector('.nlw-portada'),
  cajones: [...document.querySelectorAll('.nlw-cab-cajones [data-cajon]')].map(b => b.dataset.cajon).join(','),
  marcos: document.querySelectorAll('.nlw-cont').length, titulo: document.title,
  claves: Object.keys(localStorage).join(', ')})`);
console.log('3 sola:', JSON.stringify(await comoSe()));
await foto('pub-2-sola.png');
// el código: solo lectura
console.log('  código:', await ev(`(async () => { const s = ms => new Promise(r => setTimeout(r, ms));
  document.querySelector('.nlw-cab-cajones [data-cajon=codigo]').click(); await s(1200);
  const e = document.querySelector('.netlogo-code-container .CodeMirror'); if (!e) return 'sin editor';
  const cm = e.CodeMirror, antes = cm.getValue().length;
  cm.focus(); document.execCommand('insertText', false, 'xxx'); cm.replaceSelection && null;
  const vis = [...document.querySelectorAll('.netlogo-code-container button, .netlogo-code-container label, .netlogo-code-container select')]
    .filter(x => x.offsetWidth).map(x => x.tagName + ':' + (x.textContent.trim() || x.className).slice(0, 30));
  return 'readOnly=' + cm.getOption('readOnly') + ' cambia=' + (cm.getValue().length !== antes) + ' visibles=' + vis.join('|'); })()`));
await foto('pub-3-codigo.png');
// Alt+1 (consola) no debe abrir nada; un intento de guardar algo en localStorage y recargar: manda el modelo
console.log('  alt1:', await ev(`(async () => { document.dispatchEvent(new KeyboardEvent('keydown', {code: 'Digit1', key: '1', altKey: true, bubbles: true}));
  await new Promise(r => setTimeout(r, 300)); return document.documentElement.classList.contains('nlw-cajon-consola'); })()`));
await ev(`(() => { const c = nlwContenedores.config(); c.contenedores = []; nlwContenedores.guardar(); return 1; })()`);
await cmd('Page.reload', {}); await listo();
console.log('4 recargada:', JSON.stringify(await comoSe()));

// 5: dentro de un iframe
const anfitrion = join(carpeta, 'anfitrion.html');
writeFileSync(anfitrion, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font:16px system-ui;margin:0;background:#fff7ed;padding:24px 60px}
h1{color:#9a3412}</style></head><body><h1>Una página cualquiera</h1><p>Un párrafo antes del modelo.</p>
<iframe src="publicada.html" style="width:100%;height:600px;border:0" title="Modelo de NetLogo"></iframe>
<script>addEventListener("message", function (e) { if (!e.data || e.data.nlw !== "alto") return;
document.querySelectorAll("iframe").forEach(function (f) { if (f.contentWindow === e.source) f.style.height = e.data.alto + "px"; }); });</script>
<p>Un párrafo después del modelo.</p></body></html>`);
await ir(anfitrion);
await espera(12000);
console.log('5 iframe:', await ev(`(() => { const f = document.querySelector('iframe'); return 'alto=' + f.style.height + ' fondo=' + getComputedStyle(f.contentDocument.body).backgroundColor; })()`));
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1400, deviceScaleFactor: 1, mobile: false });
await espera(800);
await foto('pub-4-iframe.png');

// 6: un iframe bajo y SIN el aviso del alto (se desplaza por dentro): la cabecera y las barras no se fijan
const anfitrion2 = join(carpeta, 'anfitrion2.html');
writeFileSync(anfitrion2, `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:24px;background:#fff7ed;font:16px system-ui">
<p>Un iframe de 500 px sin ajustar su alto.</p><iframe src="publicada.html" style="width:100%;height:500px;border:1px solid #fdba74"></iframe></body></html>`);
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 800, deviceScaleFactor: 1, mobile: false });
await ir(anfitrion2);
await espera(12000);
console.log('6 iframe bajo:', await ev(`(async () => { const d = document.querySelector('iframe').contentDocument, w = document.querySelector('iframe').contentWindow;
  (d.scrollingElement || d.body).scrollTop = 300; w.dispatchEvent(new Event('scroll')); d.dispatchEvent(new Event('scroll')); await new Promise(r => setTimeout(r, 600));
  const cab = d.querySelector('.nlw-cabecera'), barra = d.querySelector('.nlw-bh');
  return 'sinFijar=' + w.nlwSinFijar + ' claseFija=' + d.documentElement.classList.contains('nlw-cab-fija') +
    ' cabTop=' + Math.round(cab.getBoundingClientRect().top) + ' barraTop=' + (barra ? Math.round(barra.getBoundingClientRect().top) : '-'); })()`));
await foto('pub-5-iframe-bajo.png');
await cerrar(0);
