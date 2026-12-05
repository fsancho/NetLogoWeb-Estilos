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
  barra: !!document.querySelector('.netlogo-output-widget .nlw-tbar'), clase: d.classList.contains('nlw-md-t') } : null; })()`);
mira('7 solo Markdown: título, sin tabla interactiva ni botón', soloMd && soloMd.h2 === 'Resumen' && soloMd.tablas === 0 && !soloMd.barra && !soloMd.clase, soloMd);
await ev(`(() => { const w = session.widgetController.widgets().find(x => x.type === 'output'); nlwEditor.ponerAjuste(w, 'md', null); nlwEditor.ponerAjuste(w, 'tabla', true); return 1; })()`); await espera(500);
mira('7 y vuelve a ponerse', (await estado()).tablas === 2);

// 8. la tabla de agentes: una nota (textBox:#0 en la nota @interfaz) con todas las ovejas
const nota8 = `session.widgetController.widgets().find(x => x.type === 'textBox')`;
const ag = () => ev(`(() => {
  const w = ${nota8}, el = document.getElementById('netlogo-textBox-' + w.id), d = el && el.querySelector('.nlw-md');
  const t = d && d.querySelector('table.nlw-tabla'), err = d && d.querySelector('.nlw-ag-error');
  return { div: !!d, n: d && d.querySelector('.nlw-ag-n') ? d.querySelector('.nlw-ag-n').textContent : null, aviso: err ? err.textContent : null,
    cab: t ? [...t.tHead.rows[0].cells].map(c => c.textContent.replace(/[▲▼]/g, '')) : null, filas: t ? t.tBodies[0].rows.length : 0,
    col0: t ? [...t.tBodies[0].rows].slice(0, 6).map(r => r.cells[0].textContent) : null,
    muestras: d ? d.querySelectorAll('.nlw-ag-color').length : 0, textoNota: el && getComputedStyle(el).color };
})()`);
await ev(`session.run('observer', 'set vista "las ovejas, ahora" random-seed 11 prepara repeat 4 [ paso ]'), 1`); await espera(1300);
let g = await ag();
const ovejas = await ev(`world.turtles().size()`);
mira('8 la nota es una tabla de agentes (su texto, transparente)', g.div && g.filas === ovejas && g.n === ovejas + ' agentes' && /rgba\(0, 0, 0, 0\)|transparent/.test(g.textoNota), g);
mira('8 columnas con su título', JSON.stringify(g.cab) === JSON.stringify(['oveja', 'energía', 'edad', 'vecinas', 'sobre hierba']), g.cab);
mira('8 en orden de who (sort), sin bailar', g.col0.every((v, i) => i === 0 || +g.col0[i - 1] < +v), g.col0.join(' '));
// sigue al modelo: un tick más y cambia el número
await ev(`session.run('observer', 'repeat 3 [ paso ]'), 1`); await espera(1300);
g = await ag();
const ovejas2 = await ev(`world.turtles().size()`);
mira('8 se actualiza sola (' + ovejas + ' → ' + ovejas2 + ' ovejas)', g.filas === ovejas2, g.n);
// ordenar por energía, de mayor a menor (dos clics), y sigue ordenada al actualizarse
const thAg = j => ev(`document.querySelectorAll('#netlogo-textBox-' + ${nota8}.id + ' .nlw-md th')[${j}].click(), 1`);
await thAg(1); await thAg(1); await espera(200);
await ev(`session.run('observer', 'paso'), 1`); await espera(1300);
const en = await ev(`[...document.querySelectorAll('#netlogo-textBox-' + ${nota8}.id + ' .nlw-md tbody tr')].map(r => +r.cells[1].textContent)`);
mira('8 ordenada por energía (de mayor a menor) tras actualizarse', en.length > 5 && en.every((v, i) => i === 0 || en[i - 1] >= v), en.slice(0, 12).join(' '));
await foto('tabla-3-agentes.png');
// otro conjunto y una columna de color: patches, con muestra de su color
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'patches with [pxcor = 0]', cols: 'pycor\\ncolor: pcolor', dec: 0 }); return 1; })()`); await espera(1200);
g = await ag();
mira('8 patches con su color: 41 filas y 41 muestras, sin el orden de antes (sort: de arriba abajo)', g.filas === 41 && g.muestras === 41 && g.n === '41 agentes' && g.col0[0] === '20' && g.col0[1] === '19', g);
// errores: un nombre que no existe (dice qué columna) y unos agentes que no son agentes
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'turtles', cols: 'who\\nmal: energiaa' }); return 1; })()`); await espera(1200);
g = await ag();
mira('8 error de una columna, dicho (con su línea), y la tabla sigue con las demás', /Columna «mal» \(línea 2\)/.test(g.aviso || '') && /ENERGIAA/i.test(g.aviso || '') && JSON.stringify(g.cab) === '["who"]' && g.filas > 0, g);
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'count turtles', cols: 'who' }); return 1; })()`); await espera(1200);
g = await ag();
mira('8 «agentes» que no lo son: lo dice, sin diálogo', /^Agentes:/.test(g.aviso || '') && !(await ev(`!!document.querySelector('.alert-dialog') && getComputedStyle(document.querySelector('.alert-dialog')).display !== 'none'`)), g.aviso);
// el panel: elegir la nota y cambiar los agentes desde su campo
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'turtles', cols: 'who\\nedad: edad', dec: 1 }); return 1; })()`); await espera(600);
const panel = await ev(`(async () => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  document.querySelector('.nlw-boton').click(); await s(300);
  nlwEditor.elegir(${nota8}); await s(300);
  const sec = [...document.querySelectorAll('.nlw-sec-cab')].find(b => /Control elegido/.test(b.textContent));
  if (sec && sec.getAttribute('aria-expanded') === 'false') { sec.click(); await s(200); }
  const de = document.querySelector('.nlw-ag [data-ag=de]'), cols = document.querySelector('.nlw-ag [data-ag=cols]');
  const antes = { de: de && de.value, cols: cols && cols.value };
  if (de) { de.value = 'turtles with [edad > 6]'; de.dispatchEvent(new Event('change', { bubbles: true })); }
  await s(700);
  return antes;
})()`);
mira('8 el panel muestra la configuración', panel.de === 'turtles' && panel.cols === 'who\nedad: edad', panel);
g = await ag();
const mayores = await ev(`world.turtles().toArray().filter(t => t.getVariable('edad') > 6).length`);
mira('8 cambiar los agentes en el panel cambia la tabla', g.filas === mayores, g.filas + ' / ' + mayores);
await foto('tabla-4-agentes-panel.png');
await ev(`document.querySelector('.nlw-cab [data-accion=cerrar], .nlw-cerrar') ? document.querySelector('.nlw-cab [data-accion=cerrar], .nlw-cerrar').click() : document.querySelector('.nlw-boton').click(), 1`); await espera(400);

// 9. mirar la tabla NO cambia el modelo: la misma semilla, paso a paso (dejando que la tabla se calcule entre paso y
// paso), da lo mismo con la tabla que sin ella. Sin rng.withAux, «of» gastaría números al azar del modelo.
const corrida = async () => {
  await ev(`session.run('observer', 'random-seed 99 prepara'), 1`); await espera(600);
  for (let i = 0; i < 12; i++) { await ev(`session.run('observer', 'paso'), 1`); await espera(560); }
  return ev(`(() => { const ts = world.turtles().toArray(); return ts.length + ' ovejas · energía ' + ts.reduce((s, t) => s + t.getVariable('energia'), 0).toFixed(1) + ' · hierba ' + world.patches().toArray().filter(p => p.getVariable('pcolor') === 55).length; })()`);
};
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'turtles', cols: 'who\\nenergía: energia\\nal azar: random 100' }); return 1; })()`); await espera(500);
const conTabla = await corrida();
const vecesCalculada = await ev(`document.querySelector('#netlogo-textBox-' + ${nota8}.id + ' .nlw-ag-n') ? 1 : 0`);
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', null); return 1; })()`); await espera(500);
const sinTabla = await corrida();
mira('9 con la tabla (y una columna con random) el modelo da lo mismo que sin ella', conTabla === sinTabla && vecesCalculada === 1, conTabla + ' | ' + sinTabla);
g = await ag();
mira('9 sin el ajuste, la nota vuelve a ser texto', !g.div && !/rgba\(0, 0, 0, 0\)/.test(g.textoNota), g);

// 10. señalar en el mundo el agente de una fila: un aro que lo sigue; se quita con otro clic, con Esc, si muere o si
// cambia la tabla. Una parcela, con un marco cuadrado.
const sel = `document.querySelector('#netlogo-textBox-' + ${nota8}.id + ' .nlw-md')`;
const foco = () => ev(`(() => {
  const d = ${sel}, f = document.querySelector('.nlw-foco'), s = d && d.querySelectorAll('tr.nlw-ag-sel');
  const cv = document.querySelector('.netlogo-canvas').getBoundingClientRect(), tp = world.topology;
  const r = f && f.getBoundingClientRect(), quien = s && s.length === 1 ? s[0].cells[0].textContent : null;
  let esperado = null;
  if (quien != null && d.querySelector('th').textContent.startsWith('who')) {
    const t = world.turtleManager.getTurtle(+quien);
    if (t) esperado = [cv.left + (t.xcor - tp.minPxcor + 0.5) * cv.width / tp.width, cv.top + (tp.maxPycor + 0.5 - t.ycor) * cv.height / tp.height];
  }
  return { aro: !!f, parcela: !!f && f.classList.contains('nlw-foco-p'), filas: s ? s.length : 0, quien,
    centro: r ? [r.left + r.width / 2, r.top + r.height / 2] : null, esperado, lado: r ? Math.round(r.width) : 0 };
})()`);
const cerca = f => f.centro && f.esperado && Math.hypot(f.centro[0] - f.esperado[0], f.centro[1] - f.esperado[1]) < 2.5;
const fila = i => ev(`${sel}.querySelectorAll('tbody tr')[${i}].click(), 1`);
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'turtles', cols: 'who\\nenergía: energia' }); return 1; })()`);
await ev(`session.run('observer', 'random-seed 7 prepara repeat 3 [ paso ]'), 1`); await espera(1300);
await fila(3); await espera(250);
let f = await foco();
mira('10 un clic en una fila: se marca y sale un aro sobre esa oveja', f.aro && !f.parcela && f.filas === 1 && f.quien === '3' && cerca(f), f);
await ev(`session.run('observer', 'repeat 3 [ paso ]'), 1`); await espera(1300);
f = await foco();
mira('10 el modelo avanza: el aro la sigue y la fila sigue marcada', f.aro && f.quien === '3' && cerca(f), f);
await foto('tabla-5-senalar.png');
await fila(await ev(`[...${sel}.querySelectorAll('tbody tr')].findIndex(r => r.classList.contains('nlw-ag-sel'))`)); await espera(250);
f = await foco();
mira('10 otro clic en la misma fila: se quita', !f.aro && f.filas === 0, f);
await fila(5); await espera(250);
await ev(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), 1`); await espera(250);
f = await foco();
mira('10 Esc lo quita', !f.aro && f.filas === 0, f);
await fila(5); await espera(250);
const quien5 = (await foco()).quien;
await ev(`session.run('observer', 'ask turtle ${quien5} [ die ]'), 1`); await espera(1300);
f = await foco();
mira('10 la oveja muere: se quita (oveja ' + quien5 + ')', !f.aro && f.filas === 0, f);
// una parcela: un marco cuadrado en su sitio
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'patches with [pxcor = 3]', cols: 'pycor\\ncolor: pcolor' }); return 1; })()`); await espera(1200);
await fila(0); await espera(250);
const parcela = await ev(`(() => { const f = document.querySelector('.nlw-foco'), r = f && f.getBoundingClientRect(), cv = document.querySelector('.netlogo-canvas').getBoundingClientRect(), tp = world.topology;
  return r ? { centro: [r.left + r.width / 2, r.top + r.height / 2], esperado: [cv.left + (3 - tp.minPxcor + 0.5) * cv.width / tp.width, cv.top + (tp.maxPycor + 0.5 - 20) * cv.height / tp.height], p: f.classList.contains('nlw-foco-p') } : null; })()`);
mira('10 una parcela (pycor 20): marco cuadrado en su sitio', parcela && parcela.p && cerca(parcela), parcela);
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'patches with [pxcor = 4]', cols: 'pycor' }); return 1; })()`); await espera(1200);
f = await foco();
mira('10 otra configuración: se quita', !f.aro && f.filas === 0, f);

// 11. el panel de las columnas: las variables de esos agentes, para añadirlas o quitarlas con un clic, y los errores
// en su línea (al escribir, sin volver a pintar el panel)
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'turtles', cols: 'oveja: who\\nenergia', dec: 1 }); return 1; })()`);
await ev(`session.run('observer', 'random-seed 3 prepara'), 1`); await espera(900);
await ev(`(async () => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  document.querySelector('.nlw-boton').click(); await s(300);
  nlwEditor.elegir(${nota8}); await s(300);
  const sec = [...document.querySelectorAll('.nlw-sec-cab')].find(b => /Control elegido/.test(b.textContent));
  if (sec && sec.getAttribute('aria-expanded') === 'false') { sec.click(); await s(200); }
  return 1;
})()`);
const pan = () => ev(`(() => {
  const c = document.querySelector('.nlw-ag'), ta = c.querySelector('textarea[data-ag=cols]'), d = ${sel};
  const t = d && d.querySelector('table.nlw-tabla'), av = d && d.querySelector('.nlw-ag-avisos');
  return { cols: ta.value, grupos: [...c.querySelectorAll('.nlw-ag-grupo')].map(g => g.querySelector('.nlw-ag-gt').textContent + ': ' +
      [...g.querySelectorAll('.nlw-ag-var:not(.nlw-ag-todas)')].map(b => b.textContent + (b.classList.contains('si') ? '*' : '')).join(' ')),
    malas: [...c.querySelectorAll('.nlw-ag-fondo .mal')].map(x => x.textContent), errCols: c.querySelector('.nlw-ag-mal-cols').textContent,
    errDe: c.querySelector('.nlw-ag-mal-de').textContent, deMal: c.querySelector('input[data-ag=de]').classList.contains('nlw-campo-mal'),
    cab: t ? [...t.tHead.rows[0].cells].map(x => x.textContent.replace(/[▲▼]/g, '')) : null,
    celdas: t ? [...t.tBodies[0].rows].slice(0, 3).map(r => [...r.cells].map(x => x.textContent).join(' ')) : null,
    avisos: av ? av.textContent : '', foco: document.activeElement === ta };
})()`);
const chip = v => ev(`[...document.querySelectorAll('.nlw-ag .nlw-ag-var')].find(b => b.textContent === ${JSON.stringify(v)}).click(), 1`);
const escribir = (k, v) => ev(`(() => { const x = document.querySelector('.nlw-ag [data-ag=${k}]'); x.focus(); x.value = ${JSON.stringify(v)}; x.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
let p = await pan();
mira('11 variables de las ovejas: propias, de NetLogo y de su parcela (las que ya son columna, marcadas)',
  /^Propias: energia\* edad$/.test(p.grupos[0] || '') && /^De NetLogo: who\* color heading xcor ycor/.test(p.grupos[1] || '') && /^De su parcela: pxcor pycor pcolor plabel$/.test(p.grupos[2] || ''), p.grupos);
await chip('edad'); await espera(500);
p = await pan();
mira('11 un clic en «edad»: se añade la línea y la columna', p.cols === 'oveja: who\nenergia\nedad' && JSON.stringify(p.cab) === '["oveja","energia","edad"]', p.cols + ' · ' + p.cab);
await chip('energia'); await espera(500);
p = await pan();
mira('11 otro clic en «energia» (ya era columna): se quita', p.cols === 'oveja: who\nedad' && JSON.stringify(p.cab) === '["oveja","edad"]' && /energia(?!\*)/.test(p.grupos[0]), p.cols + ' · ' + p.grupos[0]);
await ev(`document.querySelector('.nlw-ag .nlw-ag-todas').click(), 1`); await espera(500);
p = await pan();
mira('11 «todas» las propias: añade las que faltan', p.cols === 'oveja: who\nedad\nenergia', p.cols);
// una columna mala, escrita: su línea en rojo, el error con su línea, y la tabla sigue con las otras
await escribir('cols', 'oveja: who\nedad\nmal: energiaa\nenergia');
await espera(150);
const antes = await pan();
await espera(700);
p = await pan();
mira('11 al escribir no se aplica al momento (se espera a que deje de escribir)', JSON.stringify(antes.cab) === '["oveja","edad","energia"]', antes.cab);
mira('11 una columna que no compila: su línea, marcada; el error, con su línea; el foco sigue en el texto', JSON.stringify(p.malas) === '["mal: energiaa"]' && /^Línea 3 · Nothing named ENERGIAA/.test(p.errCols) && p.foco, p);
mira('11 la tabla sigue con las demás y avisa de la mala', JSON.stringify(p.cab) === '["oveja","edad","energia"]' && /Columna «mal» \(línea 3\)/.test(p.avisos), p.cab + ' · ' + p.avisos);
await foto('tabla-6-columnas.png');
// una que falla al calcularse (división por cero): «—» en su columna y el aviso
await escribir('cols', 'oveja: who\ncero: 1 / (edad - edad)\nenergia');
await espera(900);
p = await pan();
mira('11 una columna que falla al calcularse: «—» en ella, las demás bien, y su línea marcada', JSON.stringify(p.cab) === '["oveja","cero","energia"]' && p.celdas[0].split(' ')[1] === '—' && /al calcularla/.test(p.avisos) && JSON.stringify(p.malas) === '["cero: 1 / (edad - edad)"]' && /^Línea 2 · al calcularla/.test(p.errCols), p);
// unos «agentes» que no lo son: el campo, en rojo, y sin variables
await escribir('de', 'count turtles'); await espera(900);
p = await pan();
mira('11 «Agentes» mal: el campo en rojo, su error debajo y sin variables', p.deMal && !!p.errDe && p.grupos.length === 0, p);
await escribir('de', 'patches'); await espera(900);
p = await pan();
mira('11 parcelas: sus variables', p.grupos.length === 1 && /^De NetLogo: pxcor pycor pcolor plabel plabel-color$/.test(p.grupos[0]) && !p.deMal, p.grupos);
await ev(`document.querySelector('.nlw-cab [data-accion=cerrar], .nlw-cerrar') ? document.querySelector('.nlw-cab [data-accion=cerrar], .nlw-cerrar').click() : document.querySelector('.nlw-boton').click(), 1`); await espera(400);

// 12. formato por columna, detrás de «|»: barra, calor, % y decimales; uno que no existe, error en su línea
await ev(`(() => { const w = ${nota8}; nlwEditor.ponerAjuste(w, 'agentes', { de: 'turtles', cols: 'oveja: who\\nenergía: energia | barra\\nedad: edad | calor 0 dec\\nparte: energia / 20 | % 1 dec\\ncadena: (word "a | b")\\nmal: energia | brillo', dec: 2 }); return 1; })()`);
await ev(`session.run('observer', 'random-seed 5 prepara repeat 6 [ paso ]'), 1`); await espera(1300);
const fmt = await ev(`(() => {
  const d = ${sel}, t = d.querySelector('table.nlw-tabla'), filas = [...t.tBodies[0].rows];
  const en = filas.map(r => +r.cells[1].textContent), barras = filas.map(r => r.cells[1].querySelector('.nlw-ag-barra'));
  const iMax = en.indexOf(Math.max(...en)), iMin = en.indexOf(Math.min(...en));
  const ancho = i => barras[i] ? barras[i].getBoundingClientRect().width : -1, celda = i => filas[i] ? filas[i].cells[1].getBoundingClientRect().width : -1;
  const fondo = filas.map(r => r.cells[2].style.background);
  const ed = filas.map(r => +r.cells[2].textContent), jMax = ed.indexOf(Math.max(...ed)), jMin = ed.indexOf(Math.min(...ed));
  const pct = (s) => +(/(\\d+)%/.exec(s) || [0, -1])[1];
  return { cab: [...t.tHead.rows[0].cells].map(c => c.textContent.replace(/[▲▼]/g, '')),
    barras: barras.filter(Boolean).length, filas: filas.length, ceros: en.filter(v => v === 0).length,
    proporcion: +(ancho(iMax) / (celda(iMax) - 6)).toFixed(2), menor: +(ancho(iMin) / (celda(iMin) - 6)).toFixed(2), esperadoMenor: +(Math.min(...en) / Math.max(...en)).toFixed(2),
    textoEncima: getComputedStyle(filas[iMax].cells[1].querySelector('.nlw-ag-v')).position,
    calor: [pct(fondo[jMax]), pct(fondo[jMin])], calorTodas: fondo.every(Boolean),
    parte: filas.slice(0, 3).map(r => r.cells[3].textContent), energias: en.slice(0, 3),
    cadena: filas[0].cells[4].textContent, edad: filas[0].cells[2].textContent,
    avisos: (d.querySelector('.nlw-ag-avisos') || {}).textContent || '' };
})()`);
mira('12 las columnas con formato: sin el formato en el título; la de formato desconocido, fuera', JSON.stringify(fmt.cab) === '["oveja","energía","edad","parte","cadena"]', fmt.cab);
mira('12 barra: una por fila (sin el 0), la mayor llena y la menor en proporción (desde 0)', fmt.barras === fmt.filas - fmt.ceros && Math.abs(fmt.proporcion - 1) < 0.03 && Math.abs(fmt.menor - fmt.esperadoMenor) < 0.04 && fmt.textoEncima === 'relative', fmt);
mira('12 calor: fondo en todas, más intenso en la mayor (44 %) que en la menor (4 %); 0 decimales', fmt.calorTodas && fmt.calor[0] === 44 && fmt.calor[1] === 4 && /^\d+$/.test(fmt.edad), fmt.calor + ' · ' + fmt.edad);
mira('12 %: de 0-1 a %, con 1 decimal', fmt.parte.every((x, i) => x === String(+(fmt.energias[i] * 5).toFixed(1)) + ' %'), fmt.parte + ' / ' + fmt.energias);
mira('12 «|» dentro de una cadena de NetLogo no es formato', fmt.cadena === 'a | b', fmt.cadena);
mira('12 formato desconocido: dicho, con su línea', /Columna «mal» \(línea 6\): formato desconocido «brillo»/.test(fmt.avisos), fmt.avisos);
// ordenar por la de %: numérica
await ev(`${sel}.querySelectorAll('th')[3].click(), 1`); await espera(200);
const ord = await ev(`[...${sel}.querySelectorAll('tbody tr')].map(r => parseFloat(r.cells[3].textContent))`);
mira('12 la de % se ordena como número', ord.every((v, i) => i === 0 || ord[i - 1] <= v) && ord[0] < ord[ord.length - 1], ord.slice(0, 8).join(' '));
await ev(`${sel}.querySelectorAll('th')[3].click(), ${sel}.querySelectorAll('th')[3].click(), 1`);
await ev(`${sel}.scrollTop = 0, 1`);
await foto('tabla-7-formatos.png');

console.log(fallos ? 'MIRAR: ' + fallos + ' fallos' : 'todo bien');
await fin(fallos ? 1 : 0);
