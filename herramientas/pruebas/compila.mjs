// abrir.html + un modelo: ¿compila? Uso: node herramientas/pruebas/compila.mjs <abrir.html> <modelo>
import { spawn } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve, basename } from 'node:path';
const [pagina, nlogox] = process.argv.slice(2);
let PUERTO = 0;   // lo elige Chrome (uno libre) y lo escribe en DevToolsActivePort de su perfil: así no chocan dos a la vez
const perfil = join(process.env.TEMP, 'nlw-err-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=0`, '--allow-file-access-from-files', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
let tabs = null;
for (let i = 0; i < 120 && !tabs; i++) { await espera(250); try { PUERTO = PUERTO || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json(); } catch { } }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 1500));
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description; };
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
await espera(9000);
console.log('vacía:', await ev(`document.title`));
await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(readFileSync(nlogox, 'utf8'))}], ${JSON.stringify(basename(nlogox))})); 1`);
await espera(12000);
console.log('abierto:', await ev(`JSON.stringify({t: document.title, spinner: getComputedStyle(document.getElementById('loading-overlay')).display, w: session.widgetController.widgets().length, igual: document.getElementById('nlogo-code').textContent === ${JSON.stringify(readFileSync(nlogox, 'utf8'))}})`));
chrome.kill(); await espera(1500);
try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
process.exit(0);
