// Prueba de la salida como tabla (ajuste «tabla» de editor.js) con estilizados/tabla.html (modelo de ovejas):
// la foto (clear-output en cada tick), ordenar con un clic, el registro (filas añadidas sin rehacer la tabla), el
// CSV, el tope de filas, el texto que no es tabla, con y sin Markdown, y quitar el ajuste.
// Uso: node herramientas/pruebas/tabla.mjs <pagina> <carpeta-capturas>
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const [pagina, carpeta] = process.argv.slice(2);
mkdirSync(carpeta, { recursive: true });
const perfil = join(process.env.TEMP, 'nlw-tabla-' + process.pid + '-' + Date.now().toString(36));
const descargas = join(process.env.TEMP, 'nlw-tabla-desc-' + process.pid);
mkdirSync(descargas, { recursive: true });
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
const foto = async n => { const s = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(carpeta, n), Buffer.from(s.data, 'base64')); console.log('captura: ' + n); };
const fin = async c => {
  const f = new Promise(r => chrome.once('exit', r)); try { chrome.kill(); } catch { }
  await Promise.race([f, espera(3000)]); await espera(300);
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { }
  try { rmSync(descargas, { recursive: true, force: true }); } catch { }
  process.exit(c);
};
let fallos = 0;
const mira = (nombre, bien, dato) => { console.log((bien ? 'bien  ' : 'MAL   ') + nombre + (dato !== undefined ? ': ' + (typeof dato === 'string' ? dato : JSON.stringify(dato)) : '')); if (!bien) fallos++; };

await cmd('Runtime.enable'); await cmd('Page.enable');
await cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: descargas });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await cmd('Page.navigate', { url: pathToFileURL(resolve(pagina)).href });
for (let i = 0; i < 120; i++) { await espera(500); if (await ev(`!!document.querySelector('.netlogo-widget') && document.readyState === 'complete'`)) break; }
await espera(3000);

// lo que se ve en la salida
const estado = () => ev(`(() => {
  const o = document.querySelector('.netlogo-output-widget'), d = o && o.querySelector('.nlw-md'), t = d && d.querySelector('table.nlw-tabla');
  const pre = o && o.querySelector('.netlogo-output-area');
  return { div: !!d, preOculto: pre && getComputedStyle(pre).visibility === 'hidden', tablas: d ? d.querySelectorAll('table.nlw-tabla').length : 0,
    cab: t ? [...t.tHead.rows[0].cells].map(c => c.textContent.replace(/[▲▼]/g, '') + (c.classList.contains('n') ? '#' : '')) : null,
    filas: t ? t.tBodies[0].rows.length : 0, primera: t && t.tBodies[0].rows[0] ? [...t.tBodies[0].rows[0].cells].map(c => c.textContent) : null,
    texto: d ? [...d.querySelectorAll('.nlw-tx, p, h1, h2, h3')].map(x => x.tagName + ':' + x.textContent).join(' / ') : null,
    nota: d && d.querySelector('.nlw-tabla-nota') ? d.querySelector('.nlw-tabla-nota').textContent : '',
    barra: !!(o && o.querySelector(':scope > .nlw-tbar')) };
})()`);
const col = j => ev(`[...document.querySelector('.nlw-md table.nlw-tabla').tBodies[0].rows].map(r => r.cells[${j}].textContent)`);

// 1. la foto: prepara y unos pasos
await ev(`session.run('observer', 'random-seed 7 prepara repeat 5 [ paso ]'), 1`); await espera(900);
let e = await estado();
mira('1 la salida va como tabla (el texto de NetLogo, oculto)', e.div && e.preOculto && e.tablas === 1 && e.barra, e);
mira('1 títulos y columnas numéricas (#)', JSON.stringify(e.cab) === JSON.stringify(['oveja#', 'energía#', 'edad#', 'x#', 'y#']), e.cab);
mira('1 20 filas y el texto de encima', e.filas === 20 && /^DIV:Tick 5: \d+ ovejas/.test(e.texto), e.filas + ' · ' + e.texto);
const enModelo = await ev(`world.turtles().toArray().map(t => t.getVariable('energia')).sort((a, b) => b - a)[0]`);
mira('1 la primera fila es la de más energía', Math.abs(+e.primera[1] - enModelo) < 0.06, e.primera[1] + ' / ' + enModelo);

// 2. ordenar: un clic en «edad» (de menor a mayor), otro (de mayor a menor), otro (como venía)
const th = j => ev(`document.querySelectorAll('.nlw-md table.nlw-tabla th')[${j}].click(), 1`);
await th(2); await espera(200);
let edades = (await col(2)).map(Number);
mira('2 edad, de menor a mayor', edades.every((v, i) => i === 0 || edades[i - 1] <= v), edades.join(' '));
mira('2 la flecha, en el título', (await ev(`document.querySelectorAll('.nlw-md table.nlw-tabla th')[2].textContent`)).includes('▲'));
await th(2); await espera(200);
edades = (await col(2)).map(Number);
mira('2 edad, de mayor a menor', edades.every((v, i) => i === 0 || edades[i - 1] >= v), edades.join(' '));
await ev(`document.querySelector('.nlw-md').scrollTop = 0, 1`);
await foto('tabla-1-foto-ordenada.png');
await ev(`document.querySelector('.nlw-md').scrollTop = 120, 1`);
await foto('tabla-1b-desplazada.png');
// sigue ordenada cuando el modelo vuelve a escribir la tabla
await ev(`session.run('observer', 'repeat 2 [ paso ]'), 1`); await espera(700);
edades = (await col(2)).map(Number);
mira('2 sigue ordenada tras dos ticks más', edades.every((v, i) => i === 0 || edades[i - 1] >= v), edades.join(' '));
await th(2); await espera(200);
const energias = (await col(1)).map(Number);
mira('2 tercer clic: como venía (energía de mayor a menor)', energias.every((v, i) => i === 0 || energias[i - 1] >= v), energias.join(' '));

// 3. el registro: una fila por tick, añadida sin rehacer la tabla
await ev(`session.run('observer', 'set vista "registro por tick" random-seed 7 prepara'), 1`); await espera(700);
await ev(`document.querySelector('.nlw-md table.nlw-tabla').dataset.marca = 'la-misma', 1`);
await ev(`session.run('observer', 'repeat 30 [ paso ]'), 1`); await espera(900);
e = await estado();
const misma = await ev(`document.querySelector('.nlw-md table.nlw-tabla').dataset.marca === 'la-misma'`);
mira('3 registro: 31 filas (tick 0 a 30), sin texto', e.filas === 31 && !e.texto && e.cab.length === 5, e.filas + ' · ' + JSON.stringify(e.cab));
mira('3 las filas nuevas, añadidas a la MISMA tabla (no se rehízo)', misma === true, misma);
// sigue el final si estaba abajo
const abajo = await ev(`(() => { const d = document.querySelector('.nlw-md'); return d.scrollHeight - d.scrollTop - d.clientHeight; })()`);
mira('3 sigue el final', abajo < 8, abajo);
await foto('tabla-2-registro.png');

// 4. el CSV: todas las filas, con su cabecera
await ev(`document.querySelector('.nlw-tbar button').click(), 1`); await espera(1500);
const fich = readdirSync(descargas).filter(f => f.endsWith('.csv'));
const csv = fich.length ? readFileSync(join(descargas, fich[0]), 'utf8') : '';
const lineas = csv.replace(/^\ufeff/, '').trim().split('\n');
mira('4 CSV descargado (' + (fich[0] || '-') + ')', fich[0] === 'tabla-tabla.csv' || /\.csv$/.test(fich[0] || ''), fich);
mira('4 CSV: cabecera y 31 filas', lineas[0] === 'tick,ovejas,hierba,energía media,edad media' && lineas.length === 32, lineas.slice(0, 3).join(' | ') + ' … (' + lineas.length + ')');

// 5. el tope: 1200 filas escritas de golpe → se ven 1000 y una nota
await ev(`session.run('observer', 'clear-output output-print "| n | cuadrado |" let i 0 repeat 1200 [ output-print (word "| " i " | " (i * i) " |") set i i + 1 ]'), 1`); await espera(1500);
e = await estado();
mira('5 se ven 1000 filas, las últimas', e.filas === 1000 && e.primera[0] === '200', e.filas + ' · primera: ' + JSON.stringify(e.primera));
mira('5 la nota', /1000 de 1200/.test(e.nota), e.nota);
// y si se añaden más, se van quitando las primeras
await ev(`session.run('observer', 'repeat 5 [ output-print "| 9999 | 1 |" ]'), 1`); await espera(700);
e = await estado();
mira('5 cinco más: siguen 1000 y la nota cuenta 1205', e.filas === 1000 && e.primera[0] === '205' && /1205/.test(e.nota), e.filas + ' · ' + e.primera[0] + ' · ' + e.nota);

// 6. texto y dos tablas; con Markdown, el texto pasa por Markdown
await ev(`session.run('observer', 'clear-output output-print "## Resumen" output-print "Dos tablas:" output-print "| a | b |" output-print "|---|---|" output-print "| 1 | x |" output-print "" output-print "| c |" output-print "| z |"'), 1`); await espera(700);
e = await estado();
mira('6 dos tablas y el texto, sin Markdown', e.tablas === 2 && e.texto === 'DIV:## Resumen\nDos tablas:', e);
const w = await ev(`(() => { const w = session.widgetController.widgets().find(x => x.type === 'output'); nlwEditor.ponerAjuste(w, 'md', true); return 1; })()`); await espera(700);
e = await estado();
mira('6 con Markdown: título de verdad, y la separadora no es fila', e.tablas === 2 && /H2:Resumen/.test(e.texto) && e.filas === 1, e.texto + ' · filas ' + e.filas);

// 7. sin el ajuste: vuelve el texto de NetLogo
await ev(`(() => { const w = session.widgetController.widgets().find(x => x.type === 'output'); nlwEditor.ponerAjuste(w, 'md', null); nlwEditor.ponerAjuste(w, 'tabla', null); return 1; })()`); await espera(700);
e = await estado();
mira('7 sin «Tabla»: el texto de NetLogo, sin div ni botón', !e.div && !e.preOculto && !e.barra, e);
const nota = await ev(`nlwEditor.nlogox().includes('"output:#0":{"tabla":true}')`);
mira('7 la nota ya no lo lleva', nota === false, nota);
// solo Markdown (como antes de la tabla): el título, en Markdown; las líneas | quedan como texto, sin tabla ni botón
await ev(`(() => { const w = session.widgetController.widgets().find(x => x.type === 'output'); nlwEditor.ponerAjuste(w, 'md', true); return 1; })()`); await espera(700);
const soloMd = await ev(`(() => { const d = document.querySelector('.nlw-md'); return d ? { h2: d.querySelector('h2') && d.querySelector('h2').textContent, tablas: d.querySelectorAll('table.nlw-tabla').length,
  barra: !!document.querySelector('.nlw-tbar'), clase: d.classList.contains('nlw-md-t') } : null; })()`);
mira('7 solo Markdown: título, sin tabla interactiva ni botón', soloMd && soloMd.h2 === 'Resumen' && soloMd.tablas === 0 && !soloMd.barra && !soloMd.clase, soloMd);
await ev(`(() => { const w = session.widgetController.widgets().find(x => x.type === 'output'); nlwEditor.ponerAjuste(w, 'md', null); nlwEditor.ponerAjuste(w, 'tabla', true); return 1; })()`); await espera(500);
mira('7 y vuelve a ponerse', (await estado()).tablas === 2);

console.log(fallos ? 'MIRAR: ' + fallos + ' fallos' : 'todo bien');
await fin(fallos ? 1 : 0);
