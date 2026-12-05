// Pasa todas las pruebas (o las que se nombren) y dice cuáles hay que mirar.
// Uso, desde cualquier carpeta:
//   node herramientas/pruebas/todas.mjs                 todas
//   node herramientas/pruebas/todas.mjs graficas temas  solo esas (por nombre; ver PRUEBAS)
//   node herramientas/pruebas/todas.mjs --rehacer       antes, rehace las páginas con editor (herramientas/rehacer.mjs)
//   node herramientas/pruebas/todas.mjs --lista         los nombres
// Las salidas y capturas van a una carpeta nueva en %TEMP% (nlw-pruebas-<fecha>): se dice cuál al acabar.
//
// Cada prueba abre Chrome sin ventana (como mucho 3 a la vez). Se marca «MIRAR» si: sale con error o se pasa de tiempo,
// la página lanza una excepción o un error en la consola, una prueba .mjs dice «errores: N» con N > 0, o una prueba de
// en-pagina/ devuelve {error: …}. Que no se marque no quiere decir que los valores sean los buenos: las pruebas imprimen
// lo que miden (posiciones, opciones, recuentos), y eso hay que leerlo; para lo visual, MIRAR las capturas.
// La conversión de .nlogo de «abrir» usa un modelo del libro, solo para leerlo; si no está, se salta ese paso.
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
process.chdir(RAIZ);
const EN = 'herramientas/pruebas/en-pagina/';
const NLOGO_LIBRO = 'C:/Users/fsancho/Proyectos/NetLogo/_antiguos/modelos/Conjuntos_de_Agentes.nlogo';

// [nombre, qué prueba, página, {js, ancho, alto, js2, ventana} | {mjs, args}]
const cap = (pagina, js, ancho, alto, js2, extra) => ({ tipo: 'cap', pagina, js, ancho, alto, js2, ...extra });
const mjs = (f, ...args) => ({ tipo: 'mjs', f, args });
const PRUEBAS = {
  desp: ['desplegables: plegar, subir lo de debajo, modo edición', cap('estilizados/fuego-desplegables.html', 'desp.js', 1400, 1000)],
  cols: ['columnas: colocar, apilar en ventana estrecha', cap('estilizados/fuego-columnas.html', 'cols.js', 1250, 900)],
  barras: ['barras horizontal y lateral, fijas al desplazar', cap('estilizados/fuego-barras.html', 'barras.js', 1150, 800)],
  cab: ['cabecera: título, subtítulo, logotipo, velocidad', cap('estilizados/fuego-barras.html', 'cab.js', 1150, 400)],
  fija: ['cabecera y barra fijas con la página desplazada', cap('estilizados/fuego-barras.html', 'fija.js', 1400, 700, '', { ventana: true })],
  ajustes: ['ajustes de un control (acento, fondo, letra, marco)', cap('estilizados/fuego-barras.html', 'ajustes.js', 1400, 1000)],
  nuevos: ['controles nuevos: crear, editar, guardar, recargar', cap('estilizados/fuego-nuevos.html', 'nuevos-1.js', 1400, 1000, 'nuevos-2.js')],
  paneles: ['cajones de abajo (consola, código, información)', cap('estilizados/fuego-barras.html', 'paneles.js', 1400, 900)],
  info: ['Información editable', cap('estilizados/fuego-barras.html', 'info.js', 1400, 900)],
  imagen: ['imágenes en la Información (pegar, guardar, recargar)', cap('estilizados/fuego-barras.html', 'imagen-1.js', 1400, 900, 'imagen-2.js')],
  barramd: ['barra de Markdown del editor de la Información', cap('estilizados/fuego-barras.html', 'barramd.js', 1400, 900)],
  panel: ['panel de personalizar: secciones plegables, recargar', cap('estilizados/fuego-barras.html', 'panel-1.js', 1400, 900, 'panel-2.js')],
  solo: ['panel en una página sin contenedores', cap('estilizados/fuego-completo-editor.html', 'solo.js', 1400, 900)],
  temas: ['temas: aplicar, guardar uno propio, borrar', cap('estilizados/fuego-barras.html', 'temas-1.js', 1400, 900, 'temas-2.js')],
  pro: ['fuego-pro carga sin errores', cap('estilizados/fuego-pro.html', '', 1400, 900)],
  vida: ['vida-pro carga sin errores', cap('estilizados/vida-pro.html', '', 1400, 900)],
  abrir: ['página para abrir modelos', mjs('abrir.mjs', 'estilizados/abrir.html', '$SALIDA', 'modelos/fuego.nlogox', NLOGO_LIBRO)],
  publicar: ['Publicar: la página exportada, sola e incrustada', mjs('publicar.mjs', 'estilizados/abrir.html', '$SALIDA', 'modelos/graficas.nlogox')],
  graficas: ['gráficas enriquecidas: opciones, capa, zoom, descargas', mjs('graficas.mjs', 'estilizados/graficas.html', '$SALIDA')],
  'graficas-demo': ['el modelo graficas con su nota @interfaz', mjs('graficas-demo.mjs', 'estilizados/graficas.html', '$SALIDA')],
  'grafs-temas': ['opciones de todas las gráficas en los temas', mjs('grafs-temas.mjs', 'estilizados/graficas.html', '$SALIDA')],
  notas: ['serie acumulada y anotaciones', mjs('notas.mjs', 'estilizados/graficas.html', '$SALIDA')],
  zoom: ['botón de quitar el zoom', mjs('zoom.mjs', 'estilizados/graficas.html', '$SALIDA')],
  vistas: ['filas y vistas de resumen', mjs('vistas.mjs', 'estilizados/graficas.html', '$SALIDA')],
  dif: ['serie de diferencias', mjs('dif.mjs', 'estilizados/graficas.html', '$SALIDA')],
  parametros: ['opciones de las vistas y de la banda', mjs('parametros.mjs', 'estilizados/graficas.html', '$SALIDA')],
  bigotes: ['cajas con bigotes 1,5 × RIC y atípicos', mjs('bigotes.mjs', 'estilizados/graficas.html', '$SALIDA')],
  tabla: ['la salida como tabla (foto, orden, registro, CSV, tope)', mjs('tabla.mjs', 'estilizados/tabla.html', '$SALIDA')],
  mundo: ['el mundo oculto y el dibujo en pausa', mjs('mundo.mjs', 'estilizados/fuego-barras.html', '$SALIDA')]
};

const args = process.argv.slice(2);
if (args.includes('--lista')) {
  for (const [n, [d]] of Object.entries(PRUEBAS)) console.log(n.padEnd(14) + d);
  process.exit(0);
}
const pedidas = args.filter(a => !a.startsWith('--'));
const malas = pedidas.filter(n => !PRUEBAS[n]);
if (malas.length) { console.error('No hay prueba: ' + malas.join(', ') + ' (ver --lista)'); process.exit(2); }
const nombres = pedidas.length ? pedidas : Object.keys(PRUEBAS);

if (args.includes('--rehacer')) {
  const paginas = readdirSync('estilizados').filter(f => f.endsWith('.html')).map(f => 'estilizados/' + f)
    .filter(p => readFileSync(p, 'utf8').includes('data-estilo="editor.js"'));
  console.log('rehaciendo ' + paginas.length + ' páginas…');
  for (const p of paginas) execFileSync('node', ['herramientas/rehacer.mjs', p], { stdio: 'ignore' });
}

const fecha = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const SALIDA = join(tmpdir(), 'nlw-pruebas-' + fecha);
mkdirSync(SALIDA, { recursive: true });
const TIEMPO = 300000;

function orden(n) {
  const p = PRUEBAS[n][1];
  if (p.tipo === 'mjs') {
    const dir = join(SALIDA, n); mkdirSync(dir, { recursive: true });
    return ['node', ['herramientas/pruebas/' + p.f, ...p.args.map(a => a === '$SALIDA' ? dir : a)], {}];
  }
  const leer = f => f ? readFileSync(EN + f, 'utf8') : '';
  return ['node', ['herramientas/capturar.mjs', p.pagina, join(SALIDA, n + '.png'), leer(p.js), String(p.ancho), String(p.alto), leer(p.js2)],
          p.ventana ? { SOLO_VENTANA: '1' } : {}];
}
function juzgar(n, texto, codigo, tarde) {
  const motivos = [];
  if (tarde) motivos.push('se pasó de tiempo');
  else if (codigo !== 0) motivos.push('salió con código ' + codigo);
  const lineas = texto.split('\n');
  const exc = lineas.filter(l => l.startsWith('excepción:'));
  if (exc.length) motivos.push(exc.length + ' excepción(es): ' + exc[0].slice(11, 120));
  const errc = lineas.filter(l => l.startsWith('consola error:'));
  if (errc.length) motivos.push(errc.length + ' error(es) en la consola: ' + errc[0].slice(15, 120));
  const e = /errores: (\d+)/.exec(texto);
  if (e && +e[1] > 0) motivos.push('errores: ' + e[1]);
  if (/"error":/.test(texto)) motivos.push('la prueba devolvió {error}: ' + (/"error":"([^"]{0,120})/.exec(texto) || [, ''])[1]);
  if (/NetLogo Notification|ReferenceError|TypeError/.test(texto) && !exc.length) motivos.push('aviso de NetLogo o error de JS en la salida');
  return motivos;
}
function pasar(n) {
  return new Promise(hecho => {
    const [cmd, a, env] = orden(n), t0 = Date.now();
    const h = spawn(cmd, a, { env: { ...process.env, ...env } });
    let texto = '', tarde = false;
    h.stdout.on('data', d => texto += d); h.stderr.on('data', d => texto += d);
    // al cortarla, también su Chrome (h.kill() solo mataría node y dejaría Chrome abierto con su perfil)
    const reloj = setTimeout(() => {
      tarde = true;
      try { if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(h.pid), '/T', '/F'], { stdio: 'ignore' }); else h.kill(); } catch { h.kill(); }
    }, TIEMPO);
    h.on('close', codigo => {
      clearTimeout(reloj);
      writeFileSync(join(SALIDA, n + '.txt'), texto);
      const motivos = juzgar(n, texto, codigo, tarde), s = Math.round((Date.now() - t0) / 1000);
      console.log((motivos.length ? 'MIRAR ' : 'bien  ') + n.padEnd(14) + String(s).padStart(4) + ' s' + (motivos.length ? '  ' + motivos.join('; ') : ''));
      hecho({ n, motivos });
    });
  });
}

console.log('pruebas: ' + nombres.length + ' · salida: ' + SALIDA);
const cola = nombres.slice(), resultados = [];
await Promise.all([0, 1, 2].map(async () => { while (cola.length) resultados.push(await pasar(cola.shift())); }));
const mal = resultados.filter(r => r.motivos.length);
console.log('\n' + (mal.length ? mal.length + ' de ' + resultados.length + ' para MIRAR: ' + mal.map(r => r.n).join(', ')
  : 'las ' + resultados.length + ' sin errores') + '\nsalidas y capturas: ' + SALIDA);
process.exit(mal.length ? 1 : 0);
