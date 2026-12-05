// Prepara un .nlogox para probar en NetLogo 7 DE ESCRITORIO lo que no tienen los modelos de modelos/: controles creados
// desde la página (salen de session.getNlogo() de NetLogo Web) y una imagen propia en la Información (data: como
// referencia de Markdown). Lo hace como un usuario: abre el modelo en abrir.html, crea un deslizador y un botón con los
// diálogos de NetLogo Web, sube una imagen con la barra de la Información y toma el .nlogox que se guardaría. Después lo
// vuelve a abrir en la página y dice si todo sigue ahí.
// Uso: node herramientas/escritorio.mjs [abrir.html] [modelo] [salida] [carpeta-capturas]
//   por defecto: estilizados/abrir.html modelos/fuego.nlogox modelos/fuego-escritorio.nlogox (sin capturas)
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve, basename } from 'node:path';

const [pagina = 'estilizados/abrir.html', modelo = 'modelos/fuego.nlogox', salida = 'modelos/fuego-escritorio.nlogox', carpeta] = process.argv.slice(2);
if (carpeta) mkdirSync(carpeta, { recursive: true });
const perfil = join(process.env.TEMP, 'nlw-escr-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0',
  '--allow-file-access-from-files', '--window-size=1400,1000', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
let puerto = 0, tabs = null;
for (let i = 0; i < 120 && !tabs; i++) { await espera(250); try { puerto = puerto || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${puerto}/json`)).json(); } catch { } }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description ?? r.exceptionDetails?.text; };
const listo = async () => {
  await espera(800);
  for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget') && document.readyState === 'complete'`)) break; }
  await espera(3500);
};
const foto = async n => { if (!carpeta) return; const s = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(carpeta, n), Buffer.from(s.data, 'base64')); console.log('captura: ' + n); };
const abrir = async (texto, nombre) => { await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(texto)}], ${JSON.stringify(nombre)})); 1`); await listo(); };
const fin = async c => {
  const f = new Promise(r => chrome.once('exit', r)); try { chrome.kill(); } catch { }
  await Promise.race([f, espera(3000)]); await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
  process.exit(c);
};

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
await listo();
const nombre = basename(salida);
await abrir(readFileSync(modelo, 'utf8').replace(/\r\n/g, '\n'), nombre);

// 1. dos controles nuevos con los diálogos de NetLogo Web: un deslizador «viento» y un botón «chispas» que lo usa
console.log('1 controles:', JSON.stringify(await ev(`(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const wc = session.widgetController;
  const form = () => [...document.querySelectorAll('.widget-edit-form')].find(f => f.offsetParent);
  const poner = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  const aceptar = () => form().querySelector('input[type=submit]').click();
  document.querySelector('.nlw-boton').click(); await s(400);
  const pest = [...document.querySelectorAll('.nlw-pest')]; if (pest[1]) { pest[1].click(); await s(300); }
  document.querySelector('[data-accion=nuevo][data-tipo=slider]').click(); await s(600);
  poner(form().querySelector('input[name=variable]'), 'viento');
  aceptar(); await s(1200);
  document.querySelector('[data-accion=nuevo][data-tipo=button]').click(); await s(600);
  form().querySelector('.CodeMirror').CodeMirror.setValue('ask n-of (min list viento count patches) patches [ set pcolor red ]');
  poner([...form().querySelectorAll('input[type=text]')].find(i => !i.closest('.CodeMirror')), 'chispas');
  aceptar(); await s(1200);
  document.querySelector('.nlw-boton').click(); await s(300);
  return wc.widgets().filter(w => w.variable === 'viento' || w.display === 'chispas').map(w => w.type + ':' + (w.variable || w.display) + '@' + w.x + ',' + w.y);
} catch (e) { return 'ERROR ' + e.message; } })()`)));

// 2. la Información: un texto y una imagen subida con la barra de Markdown (el diálogo de ficheros, sustituido)
console.log('2 información:', JSON.stringify(await ev(`(async () => { try {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const c = document.createElement('canvas'); c.width = 480; c.height = 200;
  const g = c.getContext('2d');
  const d = g.createLinearGradient(0, 0, 0, 200); d.addColorStop(0, '#fb923c'); d.addColorStop(.6, '#fde68a'); d.addColorStop(.61, '#166534'); d.addColorStop(1, '#052e16');
  g.fillStyle = d; g.fillRect(0, 0, 480, 200); g.fillStyle = '#fef3c7'; g.beginPath(); g.arc(340, 60, 34, 0, 7); g.fill();
  g.fillStyle = '#b91c1c'; for (let i = 0; i < 40; i++) g.fillRect(40 + i * 10, 150 - (i % 5) * 8, 8, 30);
  const foto = await new Promise(ok => c.toBlob(b => ok(new File([b], 'Incendio.png', { type: 'image/png' })), 'image/png'));
  document.querySelector('[data-cajon=info]').click(); await s(500);
  document.querySelector('.nlw-boton').click(); await s(400);
  document.querySelector('.nlw-cajon-editar').click(); await s(500);
  const cm = document.querySelector('.nlw-info-editor .CodeMirror').CodeMirror;
  cm.setValue(cm.getValue().replace(/\\s*$/, '') + '\\n\\n## Prueba para NetLogo de escritorio\\n\\nDebajo debe ir una imagen (un paisaje con fuego). En NetLogo Web se ve; en NetLogo de escritorio, ¿también?\\n\\n\\n\\nY este párrafo, detrás de la imagen.\\n');
  const n = cm.lineCount(); cm.setCursor(CodeMirror.Pos(n - 4, 0));
  const antes = nlwEditor.elegirFichero; nlwEditor.elegirFichero = (t, hecho) => hecho(foto);
  document.querySelector('.nlw-md-barra [data-md=subir]').click(); await s(1500);
  nlwEditor.elegirFichero = antes;
  document.querySelector('.nlw-cajon-editar').click(); await s(800);
  document.querySelector('.nlw-boton').click(); await s(300);
  const info = session.widgetController.ractive.get('info');
  return { imagenes: [...document.querySelectorAll('.netlogo-info img')].map(i => i.alt + ':' + i.naturalWidth + 'x' + i.naturalHeight),
    referencia: (info.match(/^\\[img-\\d+\\]: data:image\\/[a-z]+;base64,/m) || [''])[0], kb: Math.round(info.length / 1024) };
} catch (e) { return 'ERROR ' + e.message; } })()`)));
await foto('escritorio-1-pagina.png');

// 3. el .nlogox que se guardaría
const x = await ev('nlwNuevos.rehacer(), nlwEditor.nlogox()');
if (typeof x !== 'string' || !x.startsWith('<?xml')) { console.log('NO hay .nlogox: ' + String(x).slice(0, 300)); await fin(1); }
writeFileSync(salida, x);   // tal cual lo descargaría la página
console.log('3 guardado: ' + salida + ' (' + Math.round(x.length / 1024) + ' KB) · xml bien: ' +
  await ev(`!new DOMParser().parseFromString(nlwEditor.nlogox(), 'application/xml').querySelector('parsererror')`));

// 4. vuelta: abrirlo otra vez en la página
await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(readFileSync(salida, 'utf8'))}], 'vuelta-' + ${JSON.stringify(nombre)})); 1`);
await espera(800);   // «Hay cambios sin guardar»: abrir sin guardar (lo guardado ya está en el fichero)
console.log('   pregunta: ' + await ev(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Abrir sin guardar'); if (b) b.click(); return !!b; })()`));
await listo();
console.log('4 reabierto:', JSON.stringify(await ev(`(async () => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  if (!document.documentElement.classList.contains('nlw-cajon-info')) { document.querySelector('[data-cajon=info]').click(); await s(800); }
  return { fichero: document.getElementById('nlogo-code').dataset.filename, controles: session.widgetController.widgets().filter(w => w.variable === 'viento' || w.display === 'chispas').length,
    imagenes: [...document.querySelectorAll('.netlogo-info img')].map(i => i.alt + ':' + i.naturalWidth),
    error: !!document.querySelector('.alert-dialog:not([style*="none"]) .alert-text') && document.querySelector('.alert-dialog .alert-text').textContent };
})()`)));
await foto('escritorio-2-reabierto.png');
await fin(0);
