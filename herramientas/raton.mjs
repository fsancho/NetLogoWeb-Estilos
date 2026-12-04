// node herramientas/raton.mjs <pagina> <prefijo png> <selector1> [selector2 ...]: clic real (CDP) en el centro de cada selector, captura tras cada uno
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
const [pagina, pref, ...sels] = process.argv.slice(2);
let PUERTO = 0;   // lo elige Chrome (uno libre) y lo escribe en DevToolsActivePort de su perfil: así no chocan dos a la vez
const perfil = join(process.env.TEMP, 'nlw-r-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=0`, '--allow-file-access-from-files', '--window-size=1400,900', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
let tabs = null;
for (let i = 0; i < 120 && !tabs; i++) { await espera(250); try { PUERTO = PUERTO || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json(); } catch { } }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } };
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result.value;
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget')`)) break; }
await espera(2500);
const estado = `JSON.stringify({clases:[...document.documentElement.classList].filter(c=>c.startsWith('nlw-cajon')).join(' '),
  casillas:['console-toggle','code-tab-toggle','info-toggle'].map(i=>{const c=document.getElementById(i);return c?+c.checked:'-'}).join(''),
  scroll:document.scrollingElement.scrollTop})`;
let n = 0;
for (const s of sels) {
  const r = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)return null;const b=e.getBoundingClientRect();const x=b.x+b.width/2,y=b.y+b.height/2;const t=document.elementFromPoint(x,y);return {x,y,encima:t&&(t.tagName+'.'+t.className)}})()`);
  console.log(s, JSON.stringify(r));
  if (r) {
    await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x - 3, y: r.y - 2 }); await espera(120);
    await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y }); await espera(80);
    await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 }); await espera(130);
    await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await espera(900);
  }
  console.log('  ->', await ev(estado));
  const img = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${pref}-${++n}.png`, Buffer.from(img.data, 'base64'));
}
try { chrome.kill(); } catch { }
await espera(1500); try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
process.exit(0);
