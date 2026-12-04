// Revisa la guía (guia/guia.md.html) en Chrome sin ventana: espera a Markdeep, dice qué imágenes no cargan y qué
// enlaces internos (#…) no llevan a nada, y la captura en trozos de la ventana (para MIRARLA).
// Uso: node herramientas/guia-revisar.mjs <carpeta-capturas> [ancho alto] [guía] (por defecto, guia/guia.md.html)
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const [carpeta, ancho = '1100', alto = '1400', fichero = 'guia/guia.md.html'] = process.argv.slice(2);
mkdirSync(carpeta, { recursive: true });
const perfil = join(process.env.TEMP, 'nlw-guia-rev-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0',
  '--allow-file-access-from-files', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
let puerto = 0, tabs = null;
for (let i = 0; i < 120 && !tabs; i++) { await espera(250); try { puerto = puerto || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${puerto}/json`)).json(); } catch { } }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 200)); if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } };
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = await cmd('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.text; };
await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: +ancho, height: +alto, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve(fichero)).href });
for (let i = 0; i < 60; i++) { await espera(250); if (await ev('!!window.alreadyProcessedMarkdeep && document.readyState === "complete"')) break; }
await espera(1500);
console.log(JSON.stringify(await ev(`(() => {
  const imgs = [...document.images], malas = imgs.filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute('src'));
  const ids = new Set([...document.querySelectorAll('[id], a[name]')].map(e => e.id || e.name));
  const rotos = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(h => h && !ids.has(h) && !ids.has(decodeURIComponent(h)));
  const sinResolver = (document.body.innerText.match(/\\[[A-ZÁÉÍÓÚ¿][^\\]\\n]{2,40}\\](?!\\()/g) || []);
  return {imagenes: imgs.length, malas, rotos: [...new Set(rotos)], corchetes: sinResolver, alto: document.scrollingElement.scrollHeight};
})()`), null, 1));
const total = await ev('document.scrollingElement.scrollHeight');
let n = 0;
for (let y = 0; y < total; y += +alto - 60, n++) {
  await ev(`document.scrollingElement.scrollTop = ${y}, 1`); await espera(250);
  const s = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(carpeta, 'guia-' + String(n).padStart(2, '0') + '.png'), Buffer.from(s.data, 'base64'));
}
console.log('capturas: ' + n);
const fin = new Promise(r => chrome.once('exit', r)); chrome.kill(); await Promise.race([fin, espera(3000)]); await espera(300);
try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
process.exit(0);
