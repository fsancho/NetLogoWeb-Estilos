// Prueba de la página para abrir modelos: portada, abrir un .nlogox, cambios sin guardar, recargar, guardar como (descarga),
// abrir un .nlogo (conversión). Uso: node herramientas/pruebas/abrir.mjs <pagina> <carpeta-capturas> <modelo.nlogox> [modelo.nlogo]
// Sin .nlogo (o si no existe), el paso 6 abre modelos/vacio.nlogox y no se prueba la conversión.
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve, basename } from 'node:path';

const [pagina, carpeta, nlogox, nlogo] = process.argv.slice(2);
const navegador = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let PUERTO = 0;   // lo elige Chrome (uno libre) y lo escribe en DevToolsActivePort de su perfil: así no chocan dos a la vez
const perfil = join(process.env.TEMP, 'nlw-abrir-' + process.pid + '-' + Date.now().toString(36));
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
let id = 0; const pend = {};
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(m.params.type)) {
    const t = m.params.args.map(a => a.value ?? a.description ?? '').join(' ');
    if (!/accessibility/.test(t)) console.log('consola ' + m.params.type + ': ' + t.slice(0, 300));
  }
  if (m.method === 'Runtime.exceptionThrown') console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (m.method === 'Page.javascriptDialogOpening') { console.log('DIÁLOGO: ' + m.params.type + ' ' + m.params.message); cmd('Page.handleJavaScriptDialog', { accept: true }); }
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description ?? r.exceptionDetails?.text; };
const listo = async () => {
  await espera(800);
  for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget') && document.readyState === 'complete'`)) break; }
  await espera(3500);
};
const foto = async (n) => {
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(carpeta, n), Buffer.from(shot.data, 'base64')); console.log('captura: ' + n);
};
const estado = () => ev(`({clases: [...document.documentElement.classList].filter(c => /nlw-(sin|con|conv)/.test(c)).join(' '),
  titulo: document.title, fichero: document.getElementById('nlogo-code').dataset.filename, clave: window.nlwClaveModelo,
  botones: [...document.querySelectorAll('.nlw-cab-archivo button')].map(b => b.textContent + (b.classList.contains('nlw-sin-guardar') ? '•' : '')).join(','),
  cajones: !!document.querySelector('.nlw-cab-cajones'), activo: window.nlwAbrir && nlwAbrir.activo(),
  controles: session.widgetController.widgets().length, reserva: getComputedStyle(document.documentElement).getPropertyValue('--nlw-cab-reserva')})`);

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: descargas });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
await listo();
console.log('1 portada:', JSON.stringify(await estado()));
await foto('abrir-1-portada.png');

// 2: abrir un .nlogox (como si se hubiera elegido el fichero)
const textoX = readFileSync(nlogox, 'utf8');
await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(textoX)}], ${JSON.stringify(basename(nlogox))})); 1`);
await listo();
console.log('2 abierto:', JSON.stringify(await estado()));
console.log('  cambios:', await ev('nlwAbrir.cambios()'));
await foto('abrir-2-abierto.png');

// 3: un cambio (mover un control) → punto
console.log('3 mover:', await ev(`(async () => { const w = session.widgetController.widgets().find(x => x.type === 'slider');
  w.x += 30; session.widgetController.ractive.update(); nlwEditor.guardarPos ? nlwEditor.guardarPos(w) : null;
  return Object.keys(nlwEditor).join(','); })()`));
console.log('   cambios:', await ev('nlwAbrir.cambios()'), JSON.stringify(await estado()));

// 4: recargar: sigue el mismo modelo y la misma sesión
await cmd('Page.reload', {}); await listo();
console.log('4 recargado:', JSON.stringify(await estado()), 'cambios:', await ev('nlwAbrir.cambios()'));

// 5: guardar como (sin showSaveFilePicker: el diálogo propio y una descarga)
await ev(`delete window.showSaveFilePicker; window.showSaveFilePicker = undefined; 1`);
await ev(`(() => { document.querySelector('.nlw-cab-archivo [data-arch=guardar]').click(); return 1; })()`);
await espera(300);
await foto('abrir-3-guardar.png');
console.log('5 diálogo:', await ev(`(() => { const i = document.querySelector('.nlw-arch-dialogo input'); if (!i) return 'sin diálogo';
  i.value = 'mi-fuego'; document.querySelector('.nlw-arch-principal').click(); return 'ok'; })()`));
await espera(1500);
console.log('   descargas:', readdirSync(descargas).join(','), JSON.stringify(await estado()), 'cambios:', await ev('nlwAbrir.cambios()'));
const desc = readdirSync(descargas).find(f => f.endsWith('.nlogox'));
if (desc) { const t = readFileSync(join(descargas, desc), 'utf8'); console.log('   guardado:', t.length, 'bytes; @interfaz:', t.includes('@interfaz'), '; empieza:', t.slice(0, 60).replace(/\n/g, ' ')); }

// 6: abrir otro con cambios → pregunta (hacemos un cambio antes)
await ev(`(() => { const w = session.widgetController.widgets().find(x => x.type === 'slider'); w.x += 20; session.widgetController.ractive.update(); nlwEditor.guardarPos && nlwEditor.guardarPos(w); return 1; })()`);
await espera(300);
const conv = !!(nlogo && existsSync(nlogo)), otro = conv ? nlogo : 'modelos/vacio.nlogox';
if (!conv) { console.log('(sin .nlogo: no se prueba la conversión)'); }
const textoN = readFileSync(otro, 'utf8');
await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(textoN)}], ${JSON.stringify(basename(otro))})); 1`);
await espera(600);
console.log('6 pregunta:', await ev(`[...document.querySelectorAll('.nlw-arch-dialogo h2, .nlw-arch-botones button')].map(x => x.textContent).join(' | ')`));
await foto('abrir-4-pregunta.png');
await ev(`document.querySelector('.nlw-arch-peligro').click(); 1`);
// conversión: recarga, convierte, recarga
await listo(); if (conv) { await listo(); }
console.log(conv ? '7 .nlogo:' : '7 otro:', JSON.stringify(await estado()), 'cambios:', await ev('nlwAbrir.cambios()'));
console.log('   localStorage:', await ev(`Object.keys(localStorage).join(', ')`));
await foto('abrir-5-nlogo.png');

// 8: arrastrar (la capa)
await ev(`(() => { const dt = new DataTransfer(); dt.items.add(new File(['x'], 'otro.nlogox'));
  document.body.dispatchEvent(new DragEvent('dragenter', {bubbles: true, dataTransfer: dt})); return 1; })()`);
await espera(200);
await foto('abrir-6-arrastrar.png');
console.log('8 arrastrando:', await ev(`getComputedStyle(document.querySelector('.nlw-soltar')).display`));
await cerrar(0);
