// Abre una página de NetLogo Web en Chrome sin ventana, ejecuta (si se pide) un código JS y guarda una captura.
// Uso: [SOLO_VENTANA=1] node capturar.mjs <pagina.html> <salida.png> [codigo JS a evaluar tras cargar] [ancho alto] [codigo tras recargar]
// Con el último, recarga la página en el MISMO perfil (localStorage incluido), lo evalúa y captura después.
// Imprime en la consola los avisos y errores de la página y el resultado del código.
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const [pagina, salida, codigo = '', ancho = '1400', alto = '1000', codigo2 = ''] = process.argv.slice(2);
const navegador = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let PUERTO = 0;   // lo elige Chrome (uno libre) y lo escribe en DevToolsActivePort de su perfil: así no chocan dos a la vez
// un perfil nuevo en cada ejecución (con el pid solo, uno que no se pudo borrar pasaba su localStorage a otra)
const perfil = join(process.env.TEMP || '/tmp', 'nlw-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn(navegador, ['--headless=new', `--remote-debugging-port=0`, '--allow-file-access-from-files',
  `--window-size=${ancho},${alto}`, '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
// cerrar Chrome, esperar a que suelte el perfil y borrarlo (con reintentos)
const cerrar = async c => {
  const fin = new Promise(r => chrome.once('exit', r));
  try { chrome.kill(); } catch { }
  await Promise.race([fin, espera(3000)]);
  await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.error('no se pudo borrar el perfil ' + perfil); }
  process.exit(c);
};
let tabs = null;
for (let i = 0; i < 120 && !tabs; i++) { await espera(250); try { PUERTO = PUERTO || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json(); } catch { } }
if (!tabs) { console.error('Chrome no responde'); await cerrar(1); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(m.params.type))
    console.log('consola ' + m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 300));
  if (m.method === 'Runtime.exceptionThrown') console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: +ancho, height: +alto, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
for (let i = 0; i < 120; i++) { await espera(500); const r = await cmd('Runtime.evaluate', { expression: `!!document.querySelector('.netlogo-widget')`, returnByValue: true }); if (r.result.value) break; }
await espera(3000);
if (codigo) {
  const r = await cmd('Runtime.evaluate', { expression: codigo, returnByValue: true, awaitPromise: true });
  console.log('resultado:', JSON.stringify(r.result.value ?? r.exceptionDetails?.text ?? null));
  await espera(1500);
}
if (codigo2) {
  await cmd('Page.reload', {});
  await espera(1000);
  for (let i = 0; i < 120; i++) { await espera(500); const r = await cmd('Runtime.evaluate', { expression: `!!document.querySelector('.netlogo-widget')`, returnByValue: true }); if (r.result.value) break; }
  await espera(3000);
  const r = await cmd('Runtime.evaluate', { expression: codigo2, returnByValue: true, awaitPromise: true });
  console.log('tras recargar:', JSON.stringify(r.result.value ?? r.exceptionDetails?.text ?? null));
  await espera(1500);
}
const alto2 = (await cmd('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })).result.value;
// SOLO_VENTANA=1: solo lo que se ve en la ventana, tal como está (sirve para ver la página desplazada)
const shot = process.env.SOLO_VENTANA
  ? await cmd('Page.captureScreenshot', { format: 'png' })
  : await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: +ancho, height: Math.min(alto2, 3000), scale: 1 } });
writeFileSync(salida, Buffer.from(shot.data, 'base64'));
console.log('captura:', salida);
await cerrar(0);
