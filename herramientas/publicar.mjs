// Publicar un modelo sin tocar el panel: lo abre en abrir.html (Chrome sin ventana), le pone un tema incluido, el
// título y el subtítulo de la cabecera y las opciones de «Publicar», y escribe la página publicada (nlwAbrir.pagina()).
// Así se rehace la página cuando cambia el modelo (p. ej., las del libro: node herramientas/publicar.mjs
// estilizados/abrir.html modelos/libro-fuego.nlogox publicados/libro-fuego.html --tema Códice --titulo …).
// Uso: node herramientas/publicar.mjs <abrir.html> <modelo.nlogox> <salida.html> [--tema <nombre>] [--titulo <t>]
//        [--subtitulo <t>] [--sin-ticks] [--incrustada] [--consola] [--sin-info] [--codigo lectura|oculto] [--nlogox <salida.nlogox>]
//        [--captura <f.png>]
// --nlogox guarda además el modelo con su nota @interfaz (lo que lleva la página). --captura abre la página publicada y
// la captura (así se MIRA antes de darla por buena).
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve, basename } from 'node:path';

const args = process.argv.slice(2);
const op = {}, pos = [];
for (let i = 0; i < args.length; i++) {
  if (!args[i].startsWith('--')) { pos.push(args[i]); continue; }
  const k = args[i].slice(2);
  op[k] = ['incrustada', 'consola', 'sin-info', 'sin-ticks'].includes(k) ? true : args[++i];
}
const [pagina, nlogox, salida] = pos;
if (!salida) { console.log('Uso: node herramientas/publicar.mjs <abrir.html> <modelo.nlogox> <salida.html> [--tema …] [--titulo …] …'); process.exit(1); }

const navegador = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const perfil = join(process.env.TEMP, 'nlw-publicar-' + process.pid + '-' + Date.now().toString(36));
const chrome = spawn(navegador, ['--headless=new', '--remote-debugging-port=0', '--allow-file-access-from-files',
  '--window-size=1400,1000', '--user-data-dir=' + perfil, 'about:blank']);
const espera = ms => new Promise(r => setTimeout(r, ms));
const cerrar = async c => {
  const fin = new Promise(r => chrome.once('exit', r));
  try { chrome.kill(); } catch { }
  await Promise.race([fin, espera(3000)]); await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
  process.exit(c);
};
let tabs = null, PUERTO = 0;
for (let i = 0; i < 120 && !tabs; i++) { await espera(250); try { PUERTO = PUERTO || +readFileSync(join(perfil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tabs = await (await fetch(`http://127.0.0.1:${PUERTO}/json`)).json(); } catch { } }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pend = {}; let fallos = 0;
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(m.params.type)) {
    const t = m.params.args.map(a => a.value ?? a.description ?? '').join(' ');
    if (!/accessibility/.test(t)) console.log('consola ' + m.params.type + ': ' + t.slice(0, 300));
  }
  if (m.method === 'Runtime.exceptionThrown') { fallos++; console.log('excepción: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); }
  if (pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; }
};
const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description ?? r.exceptionDetails?.text; };
const listo = async () => {
  await espera(800);
  for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget') && document.readyState === 'complete'`)) break; }
  await espera(3500);
};
const ir = f => cmd('Page.navigate', { url: pathToFileURL(resolve(f)).href });

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await ir(pagina); await listo();
await ev(`nlwAbrir.abrirFichero(new File([${JSON.stringify(readFileSync(nlogox, 'utf8'))}], ${JSON.stringify(basename(nlogox))})); 1`);
await listo();

const ajustes = { tema: op.tema || null, titulo: op.titulo || null, subtitulo: op.subtitulo || null, sinTicks: !!op['sin-ticks'],
  publicar: { incrustada: !!op.incrustada, consola: !!op.consola, info: !op['sin-info'], codigo: op.codigo || 'lectura' } };
const r = await ev(`(async () => {
  const a = ${JSON.stringify(ajustes)}, s = ms => new Promise(r => setTimeout(r, ms));
  if (a.tema) {
    const t = nlwTemas.incluidos.find(t => t.nombre === a.tema);
    if (!t) return 'no hay un tema «' + a.tema + '»; los incluidos: ' + nlwTemas.incluidos.map(t => t.nombre).join(', ');
    nlwEditor.ponerEstilo(t.estilo, t.logo);
  }
  const c = nlwContenedores.config(), cab = Object.assign({}, c.cabecera || {});
  if (a.titulo) cab.titulo = a.titulo;
  if (a.subtitulo) cab.subtitulo = a.subtitulo;
  if (a.sinTicks) cab.ticks = false;
  if (Object.keys(cab).length) c.cabecera = cab;
  const p = {};   // solo lo que difiere de lo de siempre (abrir.js: PUB_DEFECTO)
  if (a.publicar.incrustada) p.incrustada = true;
  if (a.publicar.consola) p.consola = true;
  if (!a.publicar.info) p.info = false;
  if (a.publicar.codigo !== 'lectura') p.codigo = a.publicar.codigo;
  if (Object.keys(p).length) c.publicar = p; else delete c.publicar;
  nlwContenedores.guardar();
  await s(800);
  return 'ok';
})()`);
if (r !== 'ok') { console.log('FALLO: ' + r); await cerrar(1); }
const html = await ev(`nlwAbrir.pagina()`);
if (typeof html !== 'string' || html.length < 1e6) { console.log('FALLO al exportar: ' + String(html).slice(0, 300)); await cerrar(1); }
writeFileSync(salida, html);
console.log(salida + ': ' + (html.length / 1e6).toFixed(2) + ' MB; nota: ' + await ev(`nlwContenedores.nota()`));
if (op.nlogox) { writeFileSync(op.nlogox, await ev(`nlwEditor.nlogox()`)); console.log('modelo: ' + op.nlogox); }

if (op.captura) {
  await ir(salida); await listo();
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(op.captura, Buffer.from(shot.data, 'base64')); console.log('captura: ' + op.captura);
}
await cerrar(fallos ? 1 : 0);
