// Prepara el PAQUETE para quien solo quiere usarlo: la página para abrir modelos, la guía y cuatro modelos de ejemplo,
// en dist/NetLogoWeb-Estilos-<versión>/ y en un .zip al lado. Uso, desde cualquier carpeta:
//   node herramientas/paquete.mjs [versión]        (por defecto, v0.1)
// abrir.html se genera de nuevo desde exportados/, estilo/ y modelos/vacio.nlogox (no se toma de estilizados/). De la
// guía van solo las imágenes que usa. dist/ no va en git: se sube como «Release» de GitHub.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, copyFileSync, readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(RAIZ);
const version = process.argv[2] || 'v0.1';
const nombre = 'NetLogoWeb-Estilos-' + version;
const DIST = join(RAIZ, 'dist'), DEST = join(DIST, nombre), ZIP = join(DIST, nombre + '.zip');
const EJEMPLOS = ['fuego', 'fuego-barras', 'fuego-aspectos', 'graficas', 'tabla'];

rmSync(DEST, { recursive: true, force: true }); rmSync(ZIP, { force: true });
mkdirSync(join(DEST, 'guia', 'img'), { recursive: true }); mkdirSync(join(DEST, 'ejemplos'), { recursive: true });

// 1. la página para abrir modelos (la misma orden que en el README)
const css = ['pro.css', 'familias.css'], js = ['tema-pro.js', 'highcharts-more.js', 'graficas.js', 'graficas-mas.js', 'mundo.js', 'editor.js',
  'temas.js', 'contenedores.js', 'aspectos.js', 'cabecera.js', 'paneles.js'];
const args = ['herramientas/estilizar.mjs', 'exportados/rumor.html', join(DEST, 'abrir.html'), '--modelo', 'modelos/vacio.nlogox',
  '--pre', 'estilo/abrir.js', '--pre', 'estilo/publicado.js', '--pre', 'estilo/nuevos.js',
  ...css.flatMap(f => ['--css', 'estilo/' + f]), ...js.flatMap(f => ['--js', 'estilo/' + f]), '--sin-fuentes'];
console.log(execFileSync('node', args, { encoding: 'utf8' }).trim());

// 2. la guía, con solo las imágenes que usa
const guia = readFileSync('guia/guia.md.html', 'utf8');
if (/\.\.\//.test(guia.replace(/<!--[\s\S]*?-->/g, ''))) { console.error('La guía enlaza algo fuera de su carpeta (../): no iría en el paquete.'); process.exit(1); }
writeFileSync(join(DEST, 'guia', 'guia.md.html'), guia);
copyFileSync('guia/markdeep.min.js', join(DEST, 'guia', 'markdeep.min.js'));
const imgs = [...new Set([...guia.matchAll(/img\/([\w.-]+\.(?:png|jpe?g|webp|svg))/g)].map(m => m[1]))];
const faltan = imgs.filter(f => !existsSync('guia/img/' + f));
if (faltan.length) { console.error('Faltan imágenes de la guía: ' + faltan.join(', ')); process.exit(1); }
imgs.forEach(f => copyFileSync('guia/img/' + f, join(DEST, 'guia', 'img', f)));

// 3. los ejemplos
EJEMPLOS.forEach(m => copyFileSync('modelos/' + m + '.nlogox', join(DEST, 'ejemplos', m + '.nlogox')));

// 3b. la licencia y los avisos de terceros
copyFileSync('LICENSE', join(DEST, 'LICENSE.txt')); copyFileSync('AVISOS.md', join(DEST, 'AVISOS.txt'));

// 4. el LÉEME (con saltos de línea de Windows, para el Bloc de notas)
const leeme = `NetLogo Web con estilo (${version})
=================================

Personaliza el aspecto de un modelo de NetLogo 7 en el navegador, guárdalo y publícalo
como una página web. No hace falta instalar nada ni conexión a Internet.

Para empezar
------------
1. Abre abrir.html con doble clic (Chrome, Edge o Firefox).
2. Arrastra a la ventana un modelo (.nlogox de NetLogo 7 o .nlogo de NetLogo 6.4),
   o pulsa «Abrir un modelo…». Para probar, usa uno de la carpeta «ejemplos».
3. «Personalizar» (abajo a la derecha) abre el panel para cambiar el aspecto y la
   disposición. «Guardar» (en la cabecera) graba el modelo con todo lo cambiado.

La guía completa: guia/guia.md.html (ábrela también con doble clic).

Qué hay
-------
abrir.html     La página para abrir, personalizar, guardar y publicar modelos.
guia/          La guía de uso, con ejemplos e imágenes.
LICENSE.txt    La licencia: GPL 3.0 o posterior.
AVISOS.txt     Los componentes de terceros que lleva dentro y sus licencias.
ejemplos/      Cinco modelos:
                 fuego.nlogox           el modelo del fuego, sin personalizar;
                 fuego-barras.nlogox    con barra de herramientas y barra lateral fijas;
                 fuego-aspectos.nlogox  con pestañas y controles con otro aspecto;
                 graficas.nlogox        con gráficas enriquecidas y anotaciones;
                 tabla.nlogox           con la salida como tabla (se ordena y se descarga).

El modelo no sale de tu ordenador: se abre en la propia página. Lo personalizado se
guarda dentro del .nlogox (en una nota «@interfaz»), así que NetLogo de escritorio
lo abre igual.

Licencia
--------
NetLogo Web con estilo es software libre (GPL 3.0 o posterior; ver LICENSE.txt).
Lleva dentro NetLogo Web (GPL) y otros componentes libres, y Highcharts, que es
gratuito solo para uso no comercial (personal, enseñanza, sin ánimo de lucro).
Detalles en AVISOS.txt.
`;
writeFileSync(join(DEST, 'LEEME.txt'), '\ufeff' + leeme.replace(/\n/g, '\r\n'));

// 5. el .zip (el tar de Windows, bsdtar, sabe hacer zip)
const tarWin = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
execFileSync(existsSync(tarWin) ? tarWin : 'tar', ['-a', '-c', '-f', ZIP, nombre], { cwd: DIST });

const tam = p => statSync(p).isDirectory() ? readdirSync(p).reduce((s, f) => s + tam(join(p, f)), 0) : statSync(p).size;
const mb = b => (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
console.log(`paquete: ${DEST}\n  abrir.html ${mb(tam(join(DEST, 'abrir.html')))} · guía ${mb(tam(join(DEST, 'guia')))} (${imgs.length} imágenes) · ` +
  `${EJEMPLOS.length} ejemplos\nzip: ${ZIP} (${mb(statSync(ZIP).size)})`);
